// 「下載套用好的影片」：整支影片逐格套 LUT，重新編碼成 H.264，聲音原封不動，封裝成 MP4
//
// 全程在瀏覽器裡：
//   Mediabunny 拆封裝（影像與聲音的封包、時間戳已照 edit list 換算成顯示時間）
//   → WebCodecs VideoDecoder → VideoFrame.copyTo 取原始 YUV
//   → 執行緒池（frame.worker.js）：依片段自己的矩陣與範圍轉 RGB、四面體查 LUT、轉成 BT.709 limited I420
//   → 依顯示順序 new VideoFrame(I420, colorSpace bt709) → WebCodecs VideoEncoder（H.264）
//   → Mediabunny 封裝：影像軌是編碼器的輸出，聲音軌直接搬原檔的封包（不重新編碼）
//   → Blob
// 色彩標記的判斷和 decode.ts 一致：H.264 SPS 的 VUI 優先，其次 MP4 的 colr，沒標示一律當 BT.709 limited（照 CapCut／剪映）。
//
// 這個檔案不做任何網路請求；檔案只在記憶體裡讀，輸出也只在記憶體裡產生。

import { mergeTags, parseAvcSps, resolveColor, tagsFromVideoColorSpace } from './yuv.js';
import { outputSize } from './frame-lut.js';
import { MAX_EXPORT_SECONDS, avcCodecString, pickBitrate } from './export-support.js';
import {
  BlobSource, EncodedAudioPacketSource, EncodedPacket, EncodedPacketSink, EncodedVideoPacketSource,
  Input, MP4, Mp4OutputFormat, Output, QTFF, StreamTarget,
} from 'mediabunny';

export interface ExportOptions {
  lut: Float32Array;
  N: number;
  /** 執行緒數，預設 min(4, 核心數 − 1) */
  workers?: number;
  /** 位元率（bps），預設依原檔與解析度計算（畫質優先） */
  bitrate?: number;
  bitrateMode?: VideoEncoderBitrateMode;
  /** bitrateMode 'quantizer' 時每格的 QP（0–51，越小畫質越好） */
  quantizer?: number;
  hardware?: HardwareAcceleration;
  /** 關鍵影格間隔（秒） */
  keyInterval?: number;
  /** 長度上限（秒） */
  maxDuration?: number;
  onProgress?: (p: { done: number; total: number }) => void;
  signal?: AbortSignal;
}

export interface ExportStats {
  frames: number;
  duration: number;
  fps: number;
  width: number;
  height: number;
  sourceCodec: string;
  sourceBitrate: number;
  color: { matrix: string; fullRange: boolean; matrixTagged: boolean };
  encoder: { codec: string; hardware: string; bitrate: number; bitrateMode: string };
  workers: number;
  outBytes: number;
  audioPackets: number;
  keyFrames: number;
  /** 編碼器交出的封包時間戳不是遞增的次數（有 B 幀時才會 > 0） */
  reordered: number;
  firstVideoTs: number | null;
  firstAudioTs: number | null;
  ms: { open: number; total: number; lutSum: number };
  debug: Record<string, unknown>;
}

export class ExportError extends Error {}

/** avcC → 第一個 SPS（NAL，含標頭） */
function spsFromAvcC(desc: ArrayBuffer | ArrayBufferView | undefined): Uint8Array | null {
  if (!desc) return null;
  const b = desc instanceof ArrayBuffer ? new Uint8Array(desc) : new Uint8Array(desc.buffer, desc.byteOffset, desc.byteLength);
  if (b.length < 8 || b[0] !== 1 || (b[5] & 0x1f) < 1) return null;
  const len = (b[6] << 8) | b[7];
  return b.subarray(8, 8 + len);
}

const BT709: VideoColorSpaceInit = { primaries: 'bt709', transfer: 'bt709', matrix: 'bt709', fullRange: false };

interface PoolResult { id: number; buffer: ArrayBuffer; width: number; height: number; ms: number }

type Pool = ReturnType<typeof createPool>;

function createPool(n: number) {
  const workers = Array.from({ length: n }, () => new Worker(new URL('./frame.worker.js', import.meta.url), { type: 'module' }));
  const waiting = new Map<number, { resolve: (r: PoolResult) => void; reject: (e: Error) => void }>();
  const busy = new Array(n).fill(0);
  let broken = false;
  for (const [i, w] of workers.entries()) {
    w.onmessage = (e) => {
      const m = e.data;
      busy[i]--;
      const p = waiting.get(m.id);
      waiting.delete(m.id);
      if (!p) return;
      if (m.ok) p.resolve(m); else p.reject(new ExportError(m.error));
    };
    w.onerror = (e) => {
      broken = true;
      for (const p of waiting.values()) p.reject(new ExportError(e.message || '背景執行緒出錯'));
      waiting.clear();
    };
  }
  return {
    n,
    get broken() { return broken; },
    /** 換這次要套的 LUT（worker 依序處理訊息，所以之後送的格都會用新的 LUT） */
    setLut(lut: Float32Array, N: number) {
      for (const w of workers) w.postMessage({ type: 'lut', buffer: lut.slice().buffer, N });
    },
    run(id: number, msg: Record<string, unknown>, transfer: Transferable[]): Promise<PoolResult> {
      let k = 0;
      for (let i = 1; i < n; i++) if (busy[i] < busy[k]) k = i;
      busy[k]++;
      return new Promise((resolve, reject) => {
        waiting.set(id, { resolve, reject });
        workers[k].postMessage({ ...msg, type: 'frame', id }, transfer);
      });
    },
    close() {
      broken = true;
      for (const w of workers) w.terminate();
      for (const p of waiting.values()) p.reject(new ExportError('已停止'));
      waiting.clear();
    },
  };
}

// 執行緒池在輸出成功後保留下來重用：第二次以後不必再載入 worker 程式（頁面載完、輸出過一次之後，斷網也能再輸出）。
// 取消或失敗時整個關掉，下次重建，避免舊的工作結果混進來。
let sharedPool: Pool | null = null;
function acquirePool(n: number): Pool {
  if (sharedPool && !sharedPool.broken && sharedPool.n === n) {
    const p = sharedPool;
    sharedPool = null;
    return p;
  }
  sharedPool?.close();
  sharedPool = null;
  return createPool(n);
}

export async function exportVideo(file: File, opts: ExportOptions): Promise<{ blob: Blob; stats: ExportStats }> {
  if (opts.signal?.aborted) throw new ExportError('已取消');
  const t0 = performance.now();
  const input = new Input({ formats: [MP4, QTFF], source: new BlobSource(file) });
  let vt, at, vcodec, dcfg;
  try {
    vt = await input.getPrimaryVideoTrack();
    at = await input.getPrimaryAudioTrack();
    vcodec = vt && await vt.getCodec();
    dcfg = vt && await vt.getDecoderConfig();
  } catch {
    throw new ExportError('讀不懂這個檔案：不是 MP4／MOV，或檔案不完整');
  }
  if (!vt) throw new ExportError('這個檔案裡沒有影像軌');
  if (!vcodec || !dcfg) throw new ExportError('不支援的影像編碼');
  const support = await VideoDecoder.isConfigSupported(dcfg).catch(() => ({ supported: false }));
  if (!support.supported) throw new ExportError(`這個瀏覽器解不了 ${dcfg.codec}`);

  // 色彩標記：H.264 的 SPS（自己解析）優先，缺的欄位用 Mediabunny 讀到的值補。
  // Mediabunny 的 colorSpace 是「colr 優先、SPS 補」，所以 H.264 的結果和 decode.ts（SPS 優先、colr 補）相同；
  // HEVC 的 decode.ts 只看 colr，這裡還會用到 HEVC SPS 的 VUI（只有 colr 沒標、SPS 有標時才會不同）。
  const sps = vcodec === 'avc' ? parseAvcSps(spsFromAvcC(dcfg.description as ArrayBuffer)) : null;
  const tags = mergeTags(sps?.tags, tagsFromVideoColorSpace(dcfg.colorSpace ?? null));
  const color = resolveColor(tags);
  if (color.hdr) throw new ExportError('這是 HDR 影片（PQ／HLG），目前只支援一般的 SDR 影片');

  const pstats = await vt.computePacketStats();
  const duration = await vt.computeDuration();
  const maxDuration = opts.maxDuration ?? MAX_EXPORT_SECONDS;
  if (duration > maxDuration + 0.05) throw new ExportError(`片段長 ${duration.toFixed(1)} 秒，超過 ${maxDuration} 秒的上限`);
  const total = pstats.packetCount;
  const fps = pstats.averagePacketRate;
  const cw = await vt.getCodedWidth();
  const ch = await vt.getCodedHeight();
  const rotation = await vt.getRotation();
  const debug: Record<string, unknown> = { containerColorSpace: dcfg.colorSpace ?? null, coded: [cw, ch], rotation };

  // 編碼器設定：尺寸先用編碼尺寸估，第一格出來後以實際可見範圍為準
  const hwPref = opts.hardware ?? 'prefer-hardware';
  const keyEvery = (opts.keyInterval ?? 2) * 1e6;
  const nWorkers = Math.max(1, opts.workers ?? Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
  const pool = acquirePool(nWorkers);
  pool.setLut(opts.lut, opts.N);

  // 寫檔：fastStart 'in-memory'（moov 在前）時 Mediabunny 依序寫出，每一段直接存成 Blob 片段，
  // 最後組成一個 Blob（組合不會再複製），記憶體裡不會同時有「暫存＋整個 ArrayBuffer＋Blob」三份
  const parts: Blob[] = [];
  let written = 0;
  const writable = new WritableStream<{ type: 'write'; data: Uint8Array; position: number }>({
    write(chunk) {
      if (chunk.position !== written) throw new ExportError(`封裝順序異常（位置 ${chunk.position}，預期 ${written}）`);
      parts.push(new Blob([chunk.data as Uint8Array<ArrayBuffer>]));
      written += chunk.data.byteLength;
    },
  });
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new StreamTarget(writable, { chunked: true }) });
  const vSource = new EncodedVideoPacketSource('avc');
  output.addVideoTrack(vSource, rotation ? { rotation } : {});
  let aSource: EncodedAudioPacketSource | null = null;
  const acodec = at ? await at.getCodec() : null;
  if (at && acodec) {
    aSource = new EncodedAudioPacketSource(acodec);
    output.addAudioTrack(aSource);
  }
  await output.start();
  const tOpen = performance.now() - t0;

  let failure: unknown = null;
  const fail = (e: unknown) => { if (!failure) failure = e; };

  // 聲音：照解碼順序直接搬（和影像同時進行，避免封裝端互相等待）
  let audioPackets = 0;
  let firstAudioTs: number | null = null;
  const audioDone = (async () => {
    if (!at || !aSource) return;
    const acfg = await at.getDecoderConfig();
    const sink = new EncodedPacketSink(at);
    for await (const p of sink.packets()) {
      if (failure) return;
      if (firstAudioTs === null) firstAudioTs = p.timestamp;
      await aSource.add(p, audioPackets === 0 && acfg ? { decoderConfig: acfg } : undefined);
      audioPackets++;
    }
  })().catch(fail);

  // 影像：解碼 → 執行緒池 → 依顯示順序編碼
  let W = 0, H = 0;
  let encoder: VideoEncoder | null = null;
  let encCfg: VideoEncoderConfig | null = null;
  let encHw = '';
  let muxChain: Promise<void> = Promise.resolve();
  let lastTs = -Infinity;
  let reordered = 0;
  let keyFrames = 0;
  let encoded = 0;
  let firstVideoTs: number | null = null;
  let lutSum = 0;
  const bitrate = opts.bitrate ?? pickBitrate(cw, ch, pstats.averageBitrate);
  const bitrateMode = opts.bitrateMode ?? 'variable';

  async function makeEncoder(w: number, h: number) {
    const codec = avcCodecString(w, h, fps, bitrate);
    const base: VideoEncoderConfig = { codec, width: w, height: h, bitrate, bitrateMode, framerate: fps, avc: { format: 'avc' }, latencyMode: 'quality' };
    for (const hardwareAcceleration of [hwPref, 'prefer-software', 'no-preference'] as HardwareAcceleration[]) {
      const cfg = { ...base, hardwareAcceleration };
      const s = await VideoEncoder.isConfigSupported(cfg).catch(() => ({ supported: false }));
      if (s.supported) {
        encCfg = cfg;
        encHw = hardwareAcceleration;
        const enc = new VideoEncoder({
          output: (chunk, meta) => {
            if (chunk.timestamp < lastTs) reordered++;
            lastTs = chunk.timestamp;
            if (chunk.type === 'key') keyFrames++;
            const packet = EncodedPacket.fromEncodedChunk(chunk);
            muxChain = muxChain.then(() => vSource.add(packet, meta)).catch(fail);
          },
          error: fail,
        });
        enc.configure(cfg);
        return enc;
      }
    }
    throw new ExportError('這個瀏覽器不能編碼 H.264');
  }

  // 依顯示順序排隊等編碼
  const ready = new Map<number, { buf: ArrayBuffer; ts: number; dur: number | null }>();
  let nextEncode = 0;
  let lastKey = -Infinity;
  let inflight = 0;
  let wake: (() => void) | null = null;
  const wakeUp = () => { const w = wake; wake = null; w?.(); };
  const waitSignal = () => new Promise<void>((r) => { wake = r; setTimeout(r, 50); });
  const abort = () => { fail(new ExportError('已取消')); wakeUp(); };
  opts.signal?.addEventListener('abort', abort);

  async function drainEncodes() {
    while (ready.has(nextEncode) && !failure) {
      const r = ready.get(nextEncode)!;
      ready.delete(nextEncode);
      if (!encoder) encoder = await makeEncoder(W, H);
      while (encoder.encodeQueueSize > 4 && !failure) await waitSignal();
      const vf = new VideoFrame(new Uint8Array(r.buf), {
        format: 'I420', codedWidth: W, codedHeight: H, timestamp: r.ts,
        ...(r.dur ? { duration: r.dur } : {}), colorSpace: BT709,
      });
      const key = nextEncode === 0 || r.ts - lastKey >= keyEvery;
      if (key) lastKey = r.ts;
      encoder.encode(vf, bitrateMode === 'quantizer' ? { keyFrame: key, avc: { quantizer: opts.quantizer ?? 18 } } as VideoEncoderEncodeOptions : { keyFrame: key });
      vf.close();
      nextEncode++;
      encoded++;
      inflight--;
      opts.onProgress?.({ done: encoded, total });
      wakeUp();
    }
  }
  let drainChain: Promise<void> = Promise.resolve();
  const scheduleDrain = () => { drainChain = drainChain.then(drainEncodes).catch(fail); };

  let outIndex = 0;
  const pending: Promise<void>[] = [];
  const decoder = new VideoDecoder({
    output: (frame) => {
      const idx = outIndex++;
      inflight++;
      if (firstVideoTs === null) firstVideoTs = frame.timestamp / 1e6;
      const job = (async () => {
        try {
          const fmt = frame.format;
          if (!fmt) throw new ExportError('解碼器沒有交出 YUV（硬體解碼格式）');
          const rect = frame.visibleRect!;
          if (!W) { const s = outputSize(rect.width, rect.height); W = s.width; H = s.height; debug.decodedFormat = fmt; debug.visible = [rect.width, rect.height]; debug.decoderColorSpace = frame.colorSpace?.toJSON?.(); }
          const bytes = new Uint8Array(frame.allocationSize());
          const layout = await frame.copyTo(bytes);
          const wide = /P1[02]/.test(fmt);
          const k = wide ? 2 : 1;
          const unexpand = !color.fullRange && frame.colorSpace?.fullRange === true;
          const ts = frame.timestamp;
          const dur = frame.duration;
          frame.close();
          const res = await pool.run(idx, {
            format: fmt, width: rect.width, height: rect.height, wide,
            layout: layout.map((p) => ({ offset: p.offset / k, stride: p.stride / k })),
            buffer: bytes.buffer, color: { matrix: color.matrix, fullRange: color.fullRange, unexpand },
          }, [bytes.buffer]);
          lutSum += res.ms;
          ready.set(idx, { buf: res.buffer, ts, dur });
          scheduleDrain();
        } catch (e) {
          try { frame.close(); } catch { /* 已關閉 */ }
          fail(e);
        }
      })();
      pending.push(job);
    },
    error: fail,
  });

  // 看門狗：太久沒有進度就放棄（分頁在背景時瀏覽器可能讓解碼停住）
  let lastProgress = performance.now();
  let lastEncoded = 0;
  const watchdog = setInterval(() => {
    if (encoded !== lastEncoded) { lastEncoded = encoded; lastProgress = performance.now(); return; }
    if (performance.now() - lastProgress > 20000) fail(new ExportError('處理逾時（分頁在背景時可能發生），請讓這個分頁保持在前景再試一次'));
  }, 1000);

  const MAX_INFLIGHT = nWorkers * 2 + 2;
  let finished = false;
  try {
    decoder.configure({ ...dcfg, optimizeForLatency: false });
    const sink = new EncodedPacketSink(vt);
    for await (const p of sink.packets()) {
      while ((inflight >= MAX_INFLIGHT || decoder.decodeQueueSize > 4) && !failure) await waitSignal();
      if (failure) throw failure;
      decoder.decode(p.toEncodedVideoChunk());
    }
    await decoder.flush();
    await Promise.all(pending);
    await drainChain;
    if (failure) throw failure;
    if (encoded !== outIndex) throw new ExportError(`有 ${outIndex - encoded} 格沒有編碼`);
    await encoder!.flush();
    await muxChain;
    await audioDone;
    if (failure) throw failure;
    await output.finalize();
    finished = true;
  } catch (e) {
    const err = failure ?? e;
    await output.cancel().catch(() => {});
    if (err instanceof ExportError) throw err;
    const text = err instanceof Error ? err.message : String(err);
    if (err instanceof RangeError || /memory|allocation|quota/i.test(text)) {
      throw new ExportError('記憶體或磁碟空間不夠，請關掉其他分頁、清出一些空間再試，或改下載 LUT');
    }
    throw new ExportError(`輸出失敗：${text}`);
  } finally {
    clearInterval(watchdog);
    opts.signal?.removeEventListener('abort', abort);
    if (decoder.state !== 'closed') decoder.close();
    if (encoder && (encoder as VideoEncoder).state !== 'closed') (encoder as VideoEncoder).close();
    if (failure || !finished) pool.close();
    else sharedPool = pool;
  }

  const blob = new Blob(parts, { type: 'video/mp4' });
  const cfg = encCfg as VideoEncoderConfig | null;
  return {
    blob,
    stats: {
      frames: encoded, duration, fps, width: W, height: H,
      sourceCodec: dcfg.codec, sourceBitrate: pstats.averageBitrate,
      color: { matrix: color.matrix, fullRange: color.fullRange, matrixTagged: color.matrixTagged },
      encoder: { codec: cfg?.codec ?? '', hardware: encHw, bitrate, bitrateMode },
      workers: nWorkers, outBytes: blob.size, audioPackets, keyFrames, reordered,
      firstVideoTs, firstAudioTs,
      ms: { open: Math.round(tOpen), total: Math.round(performance.now() - t0), lutSum: Math.round(lutSum) },
      debug,
    },
  };
}
