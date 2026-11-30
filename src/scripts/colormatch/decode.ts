// 圖片與影片讀檔（瀏覽器）
//
// 影片：mp4box.js 只讀到 moov 為止，取得每一格在檔案裡的位置；要哪幾格，就從前一個關鍵影格
// 開始餵給 WebCodecs 的 VideoDecoder，用 VideoFrame.copyTo 拿原始 YUV，自己依矩陣與範圍轉 RGB
// （yuv.js）。這樣讀到的是剪輯軟體裡看到的 code value，不經過瀏覽器的色彩管理。
// 拿不到 YUV 時（沒有 WebCodecs、不是 MP4／MOV、解碼器不支援）退回 <video> 加 canvas，
// 這時顏色由瀏覽器決定，可能和剪輯軟體不同，info.warnings 會寫明。
//
// 圖片：createImageBitmap 關掉色彩轉換，取原始 code value，不套內嵌的 ICC。
//
// 這個檔案不做任何網路請求；檔案只在記憶體裡讀。

import { mergeTags, parseAvcSps, planesToRgba, resolveColor, tagsFromH273 } from './yuv.js';

export interface Picture {
  width: number;
  height: number;
  /** RGBA，長邊不超過 maxSide */
  data: Uint8ClampedArray;
  /** 這一格的時間（秒，從 0 起算） */
  time: number;
}

export interface SourceInfo {
  kind: 'image' | 'video';
  name: string;
  /** 原始尺寸 */
  width: number;
  height: number;
  duration: number;
  fps: number | null;
  frameCount: number | null;
  codec: string | null;
  /** 'webcodecs'：自己轉 YUV；'video-element'：瀏覽器轉的；'image'：圖片 */
  path: 'webcodecs' | 'video-element' | 'image';
  color: ReturnType<typeof resolveColor> | null;
  warnings: string[];
}

export interface RawFrame {
  format: string;
  width: number;
  height: number;
  data: Uint8Array | Uint16Array;
  layout: { offset: number; stride: number }[];
  time: number;
  /** 依顯示順序的格數 */
  index: number;
  colorSpace: VideoColorSpaceInit | null;
}

export interface Source {
  info: SourceInfo;
  /** 取這幾個時間點（秒）最接近的格 */
  grab(times: number[], opts?: { maxSide?: number }): Promise<Picture[]>;
  close(): void;
}

export class DecodeError extends Error {}

const VIDEO_EXT = /\.(mp4|m4v|mov|webm|mkv)$/i;
const IMAGE_EXT = /\.(png|jpe?g|webp|avif|gif|bmp)$/i;
const MAX_FILE = 4 * 1024 ** 3;

/** 平均取 n 個時間點（避開第一格與最後一格的淡入淡出） */
export function sampleTimes(duration: number, n: number): number[] {
  if (!(duration > 0)) return [0];
  return Array.from({ length: n }, (_, k) => (duration * (k + 0.5)) / n);
}

/** prefer: 'element' 直接走退路（測試用） */
export async function openSource(file: File, opts: { prefer?: 'element' } = {}): Promise<Source> {
  if (file.size > MAX_FILE) throw new DecodeError('檔案超過 4 GB，請先剪出要用的片段');
  const isVideo = file.type.startsWith('video/') || VIDEO_EXT.test(file.name);
  const isImage = file.type.startsWith('image/') || IMAGE_EXT.test(file.name);
  if (isImage && !isVideo) return openImage(file);
  if (!isVideo) throw new DecodeError('不認得這個檔案格式，請用 MP4／MOV 影片或 PNG／JPEG／WebP 圖片');

  const reasons: string[] = [];
  if (opts.prefer === 'element') {
    reasons.push('指定走退路');
  } else if (typeof VideoDecoder === 'undefined') {
    reasons.push('這個瀏覽器沒有 WebCodecs');
  } else {
    try {
      const src = await WebCodecsSource.open(file);
      // 先解一格，確認 copyTo 拿得到 YUV
      await src.grabRaw([0]);
      return src;
    } catch (e) {
      if (e instanceof DecodeError && /HDR/.test(e.message)) throw e;
      reasons.push(e instanceof Error ? e.message : String(e));
    }
  }
  return ElementSource.open(file, reasons);
}

// ---------- 圖片 ----------

async function openImage(file: File): Promise<Source> {
  // Safari 不理會 colorSpaceConversion: 'none'，仍會套內嵌的 ICC（P1 量到內嵌 P3 的 PNG 差到 16），
  // 所以 PNG、JPEG 先自己拿掉色彩描述檔，各瀏覽器讀到的就都是原始數值
  const stripped = stripColorProfile(new Uint8Array(await file.arrayBuffer()));
  const blob = stripped.removed.length ? new Blob([stripped.bytes], { type: file.type }) : file;
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  } catch {
    throw new DecodeError('這張圖片讀不出來，請改用 PNG、JPEG 或 WebP');
  }
  const warnings: string[] = [];
  if (stripped.removed.includes('icc')) warnings.push('圖片內嵌了色彩描述檔（ICC），工具照原始數值計算，沒有套用它');
  const info: SourceInfo = {
    kind: 'image', name: file.name, width: bmp.width, height: bmp.height, duration: 0,
    fps: null, frameCount: 1, codec: null, path: 'image', color: null, warnings,
  };
  const cache = new Map<number, Picture>();
  return {
    info,
    async grab(_times, opts = {}) {
      const maxSide = opts.maxSide ?? 960;
      let pic = cache.get(maxSide);
      if (!pic) {
        const s = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
        const w = Math.max(1, Math.round(bmp.width * s));
        const h = Math.max(1, Math.round(bmp.height * s));
        const small = s < 1
          ? await createImageBitmap(bmp, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high', colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
          : bmp;
        const data = readBitmap(small, w, h);
        if (small !== bmp) small.close();
        pic = { width: w, height: h, data, time: 0 };
        cache.set(maxSide, pic);
      }
      return [pic];
    },
    close() { bmp.close(); cache.clear(); },
  };
}

const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
// 會讓瀏覽器做色彩轉換的 PNG 區塊：iCCP（ICC）、sRGB、gAMA、cHRM、cICP
const PNG_COLOR_CHUNKS = new Set(['iCCP', 'sRGB', 'gAMA', 'cHRM', 'cICP']);

/** 拿掉 PNG 的色彩區塊與 JPEG 的 ICC_PROFILE（APP2）；其他格式原樣回傳 */
export function stripColorProfile(bytes: Uint8Array): { bytes: Uint8Array; removed: string[] } {
  const removed: string[] = [];
  if (PNG_SIG.every((b, i) => bytes[i] === b)) {
    const keep: Uint8Array[] = [bytes.subarray(0, 8)];
    let p = 8;
    while (p + 12 <= bytes.length) {
      const len = ((bytes[p] << 24) | (bytes[p + 1] << 16) | (bytes[p + 2] << 8) | bytes[p + 3]) >>> 0;
      const type = String.fromCharCode(bytes[p + 4], bytes[p + 5], bytes[p + 6], bytes[p + 7]);
      const end = p + 12 + len;
      if (end > bytes.length) { keep.push(bytes.subarray(p)); p = bytes.length; break; }
      if (PNG_COLOR_CHUNKS.has(type)) removed.push(type === 'iCCP' ? 'icc' : type);
      else keep.push(bytes.subarray(p, end));
      p = end;
    }
    if (p < bytes.length) keep.push(bytes.subarray(p));
    return removed.length ? { bytes: concat(keep), removed } : { bytes, removed };
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    const keep: Uint8Array[] = [bytes.subarray(0, 2)];
    let p = 2;
    while (p + 4 <= bytes.length && bytes[p] === 0xff) {
      const marker = bytes[p + 1];
      if (marker === 0xda || marker === 0xd9) break; // 影像資料開始，後面原樣保留
      const len = (bytes[p + 2] << 8) | bytes[p + 3];
      const end = p + 2 + len;
      const isIcc = marker === 0xe2 && String.fromCharCode(...bytes.subarray(p + 4, p + 15)) === 'ICC_PROFILE';
      if (isIcc) { if (!removed.includes('icc')) removed.push('icc'); } else keep.push(bytes.subarray(p, end));
      p = end;
    }
    keep.push(bytes.subarray(p));
    return removed.length ? { bytes: concat(keep), removed } : { bytes, removed };
  }
  return { bytes, removed };
}

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, a) => n + a.length, 0));
  let o = 0;
  for (const a of parts) { out.set(a, o); o += a.length; }
  return out;
}

function readBitmap(src: CanvasImageSource, w: number, h: number): Uint8ClampedArray {
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext('2d', { willReadFrequently: true, colorSpace: 'srgb' });
  if (!ctx) throw new DecodeError('瀏覽器無法建立畫布');
  ctx.drawImage(src, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h, { colorSpace: 'srgb' }).data;
  // 透明的地方當成不透明（只取顏色），避免半透明像素被當成暗部
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  return data;
}

// ---------- 影片：WebCodecs ----------

interface SampleRef {
  offset: number;
  size: number;
  cts: number;
  dts: number;
  isSync: boolean;
  /** 解碼順序 */
  dec: number;
}

class WebCodecsSource implements Source {
  info: SourceInfo;
  private file: File;
  private config: VideoDecoderConfig;
  private timescale: number;
  /** 解碼順序 */
  private samples: SampleRef[];
  /** 顯示順序 */
  private display: SampleRef[];
  private t0: number;

  private constructor(file: File, info: SourceInfo, config: VideoDecoderConfig, timescale: number, samples: SampleRef[]) {
    this.file = file;
    this.info = info;
    this.config = config;
    this.timescale = timescale;
    this.samples = samples;
    this.display = [...samples].sort((a, b) => a.cts - b.cts);
    this.t0 = this.display[0].cts;
  }

  static async open(file: File): Promise<WebCodecsSource> {
    const MP4Box = await import('mp4box');
    MP4Box.Log.setLogLevel(MP4Box.Log.error);
    const mp4 = MP4Box.createFile();
    let movie: any = null;
    let error: string | null = null;
    mp4.onReady = (m: any) => { movie = m; };
    mp4.onError = (_mod: string, msg: string) => { error = msg; };

    // 一段一段讀，讀到 moov 就停；mdat 會被跳過，不必整支載進記憶體
    const CHUNK = 4 * 1024 * 1024;
    let pos = 0;
    while (!movie && !error && pos < file.size) {
      const buf = await file.slice(pos, Math.min(file.size, pos + CHUNK)).arrayBuffer();
      const next = mp4.appendBuffer(MP4Box.MP4BoxBuffer.fromArrayBuffer(buf, pos), pos + buf.byteLength >= file.size);
      pos = Math.max(typeof next === 'number' ? next : 0, pos + buf.byteLength);
    }
    if (!movie) mp4.flush();
    if (error) throw new DecodeError(`讀不懂這個影片的封裝：${error}`);
    if (!movie) throw new DecodeError('不是 MP4／MOV，或檔案不完整');
    if (movie.isFragmented) throw new DecodeError('分段式 MP4 目前不支援');
    const track = movie.videoTracks?.[0];
    if (!track) throw new DecodeError('這個檔案裡沒有影像軌');

    const trak: any = mp4.getTrackById(track.id);
    const entry: any = trak.mdia.minf.stbl.stsd.entries[0];
    const configBox = entry.avcC ?? entry.hvcC ?? entry.vpcC ?? entry.av1C;
    if (!configBox) throw new DecodeError(`不支援的影像編碼：${track.codec}`);
    const ds = new MP4Box.DataStream(undefined, 0, MP4Box.Endianness.BIG_ENDIAN);
    configBox.write(ds);
    const description = new Uint8Array(ds.buffer, 8); // 去掉 box 標頭

    const width: number = track.video?.width ?? entry.width;
    const height: number = track.video?.height ?? entry.height;

    // 色彩標記：位元流（H.264 SPS 的 VUI）優先，其次封裝的 colr（nclx）。
    // 不參考解碼器回報的 VideoFrame.colorSpace：沒標時 Chrome 會自己填預設值，Safari 一律回報 709，分不出有沒有標。
    // HEVC 目前只看 colr，沒有就用預設。
    let spsInfo: ReturnType<typeof parseAvcSps> = null;
    if (entry.avcC?.SPS?.[0]?.data) spsInfo = parseAvcSps(entry.avcC.SPS[0].data);
    const colr = (entry.colrs ?? entry.boxes ?? []).find((b: any) => b.type === 'colr' && (b.colour_type === 'nclx' || b.colour_type === 'nclc'));
    const colrTags = colr ? tagsFromH273(colr.colour_primaries, colr.transfer_characteristics, colr.matrix_coefficients, colr.colour_type === 'nclx' ? colr.full_range_flag : null) : null;
    const tags = mergeTags(spsInfo?.tags, colrTags);

    const config: VideoDecoderConfig = {
      codec: track.codec,
      codedWidth: width,
      codedHeight: height,
      description,
      optimizeForLatency: false,
    };
    const support = await VideoDecoder.isConfigSupported(config).catch(() => ({ supported: false }));
    if (!support.supported) throw new DecodeError(`這個瀏覽器解不了 ${track.codec}`);

    const raw: any[] = trak.samples;
    if (!raw?.length) throw new DecodeError('影像軌是空的');
    const samples: SampleRef[] = raw.map((s, i) => ({
      offset: s.offset, size: s.size, cts: s.cts, dts: s.dts, isSync: !!s.is_sync, dec: i,
    }));
    if (!samples[0].isSync) samples[0].isSync = true;
    const timescale: number = track.timescale;
    const duration = raw.reduce((a, s) => a + s.duration, 0) / timescale;

    const color = resolveColor(tags);
    if (color.hdr) throw new DecodeError('這是 HDR 影片（PQ／HLG），目前只支援一般的 SDR 影片');
    const warnings: string[] = [];
    if (spsInfo && spsInfo.bitDepth > 8) warnings.push(`${spsInfo.bitDepth}-bit 影片`);
    if (color.primaries && color.primaries !== 'bt709' && color.primaries !== 'bt470bg' && color.primaries !== 'smpte170m') {
      warnings.push(`這支影片的原色標示是 ${color.primaries}，剪輯軟體可能會另外轉換，結果僅供參考`);
    }

    const info: SourceInfo = {
      kind: 'video', name: file.name, width, height, duration,
      fps: duration > 0 ? samples.length / duration : null,
      frameCount: samples.length, codec: track.codec, path: 'webcodecs', color, warnings,
    };
    return new WebCodecsSource(file, info, config, timescale, samples);
  }

  /** 時間（秒）→ 顯示順序最接近的一格 */
  private nearest(t: number): number {
    const target = this.t0 + t * this.timescale;
    let lo = 0;
    let hi = this.display.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.display[mid].cts < target) lo = mid + 1; else hi = mid;
    }
    if (lo > 0 && Math.abs(this.display[lo - 1].cts - target) <= Math.abs(this.display[lo].cts - target)) lo--;
    return lo;
  }

  private tsOf(s: SampleRef): number {
    return Math.round(((s.cts - this.t0) * 1e6) / this.timescale);
  }

  /** 取原始平面（測試時直接和 PyAV 比對用） */
  async grabRaw(times: number[]): Promise<RawFrame[]> {
    const want = new Map<number, number>(); // timestamp → 顯示順序
    for (const t of times) {
      const k = this.nearest(t);
      want.set(this.tsOf(this.display[k]), k);
    }
    // 依解碼順序找出每一格所屬的關鍵影格，同一段只解一次
    const targets = [...want.values()].map((k) => this.display[k].dec);
    const groups = new Map<number, number>(); // 關鍵影格（解碼順序）→ 要解到哪一格
    for (const d of targets) {
      let g = d;
      while (g > 0 && !this.samples[g].isSync) g--;
      groups.set(g, Math.max(groups.get(g) ?? -1, d));
    }

    const got = new Map<number, RawFrame>();
    const pending: Promise<void>[] = [];
    let failure: unknown = null;
    const decoder = new VideoDecoder({
      output: (frame) => {
        const k = want.get(frame.timestamp);
        if (k === undefined || got.has(k)) { frame.close(); return; }
        pending.push(copyFrame(frame, k, frame.timestamp / 1e6)
          .then((r) => { got.set(k, r); })
          .catch((e) => { failure = e; })
          .finally(() => frame.close()));
      },
      error: (e) => { failure = e; },
    });
    // 看門狗：解碼器一直沒交出畫面時（例如 Safari 分頁在背景）就放棄，不要無限期卡住
    const toFeed = [...groups.entries()].reduce((n, [a, b]) => n + b - a + 1, 0);
    const watchdog = setTimeout(() => {
      failure = new DecodeError('解碼逾時（分頁在背景時可能發生），請回到這個分頁再試一次');
      if (decoder.state !== 'closed') decoder.close();
    }, 20000 + 100 * toFeed);
    try {
      decoder.configure(this.config);
      for (const [start, end] of [...groups.entries()].sort((a, b) => a[0] - b[0])) {
        // 一次讀出這一段的位元組，再逐格切
        const seg = this.samples.slice(start, end + 1);
        const lo = seg.reduce((m, s) => Math.min(m, s.offset), Infinity);
        const hi = seg.reduce((m, s) => Math.max(m, s.offset + s.size), 0);
        const bytes = new Uint8Array(await this.file.slice(lo, hi).arrayBuffer());
        for (const s of seg) {
          if (failure) throw failure;
          while (decoder.decodeQueueSize > 8) await nextDequeue(decoder);
          decoder.decode(new EncodedVideoChunk({
            type: s === seg[0] ? 'key' : 'delta',
            timestamp: this.tsOf(s),
            data: bytes.subarray(s.offset - lo, s.offset - lo + s.size),
          }));
        }
        await decoder.flush();
      }
      await Promise.all(pending);
      if (failure) throw failure;
    } catch (e) {
      const err = failure ?? e;
      if (err instanceof DecodeError) throw err;
      throw new DecodeError(`影片解碼失敗：${err instanceof Error ? err.message : String(err)}`);
    } finally {
      clearTimeout(watchdog);
      if (decoder.state !== 'closed') decoder.close();
    }

    const out = [...want.values()].map((k) => got.get(k));
    if (out.some((r) => !r)) throw new DecodeError('有幾格解不出來');
    return out as RawFrame[];
  }

  async grab(times: number[], opts: { maxSide?: number } = {}): Promise<Picture[]> {
    const raw = await this.grabRaw(times);
    const c = this.info.color!;
    return raw.map((r) => {
      // 解碼器回報的矩陣不可信（Chrome 沒標時自己填 709，Safari 一律回報 709），矩陣只看片段自己的標記。
      // 範圍要看解碼器：Safari 會把 limited 擴成 full 再交出來，這時先還原。
      const unexpand = !c.fullRange && r.colorSpace?.fullRange === true;
      const pic = planesToRgba(r, { matrix: c.matrix, fullRange: c.fullRange, unexpand, maxSide: opts.maxSide ?? 960 });
      return { ...pic, time: r.time };
    });
  }

  close() {}
}

function nextDequeue(decoder: VideoDecoder): Promise<void> {
  return new Promise((resolve) => {
    const done = () => { decoder.removeEventListener('dequeue', done); resolve(); };
    decoder.addEventListener('dequeue', done);
    setTimeout(done, 50); // 舊版瀏覽器沒有 dequeue 事件
  });
}

async function copyFrame(frame: VideoFrame, index: number, time: number): Promise<RawFrame> {
  const format = frame.format;
  if (!format) throw new DecodeError('解碼器沒有交出 YUV（硬體解碼格式）');
  const rect = frame.visibleRect!;
  const bytes = new Uint8Array(frame.allocationSize());
  const layout = await frame.copyTo(bytes);
  const wide = /P1[02]/.test(format);
  const data = wide ? new Uint16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength >> 1) : bytes;
  const k = wide ? 2 : 1;
  return {
    format,
    width: rect.width,
    height: rect.height,
    data,
    layout: layout.map((p) => ({ offset: p.offset / k, stride: p.stride / k })),
    time,
    index,
    colorSpace: frame.colorSpace?.toJSON?.() ?? null,
  };
}

// ---------- 影片：退路（<video> 加 canvas） ----------

class ElementSource implements Source {
  info: SourceInfo;
  private video: HTMLVideoElement;
  private url: string;

  private constructor(video: HTMLVideoElement, url: string, info: SourceInfo) {
    this.video = video;
    this.url = url;
    this.info = info;
  }

  static async open(file: File, reasons: string[]): Promise<ElementSource> {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.src = url;
    try {
      await new Promise<void>((resolve, reject) => {
        // 分頁在背景時瀏覽器可能不載入影片，逾時就放棄，避免一直卡住
        const timer = setTimeout(() => reject(new DecodeError('影片載入逾時（分頁在背景時可能發生），請回到這個分頁再試一次')), 20000);
        video.addEventListener('loadeddata', () => { clearTimeout(timer); resolve(); }, { once: true });
        video.addEventListener('error', () => { clearTimeout(timer); reject(new DecodeError('這個瀏覽器播不了這支影片，請改用 H.264 的 MP4')); }, { once: true });
      });
    } catch (e) {
      URL.revokeObjectURL(url);
      throw e;
    }
    const info: SourceInfo = {
      kind: 'video', name: file.name, width: video.videoWidth, height: video.videoHeight,
      duration: Number.isFinite(video.duration) ? video.duration : 0,
      fps: null, frameCount: null, codec: null, path: 'video-element', color: null,
      warnings: ['這個瀏覽器讀到的顏色可能和剪輯軟體不同（改由瀏覽器轉換顏色）', ...reasons],
    };
    return new ElementSource(video, url, info);
  }

  async grab(times: number[], opts: { maxSide?: number } = {}): Promise<Picture[]> {
    const v = this.video;
    const s = Math.min(1, (opts.maxSide ?? 960) / Math.max(v.videoWidth, v.videoHeight));
    const w = Math.max(1, Math.round(v.videoWidth * s));
    const h = Math.max(1, Math.round(v.videoHeight * s));
    const out: Picture[] = [];
    for (const t of times) {
      await seek(v, Math.min(t, Math.max(0, this.info.duration - 0.001)));
      out.push({ width: w, height: h, data: readBitmap(v, w, h), time: v.currentTime });
    }
    return out;
  }

  close() {
    this.video.removeAttribute('src');
    this.video.load();
    URL.revokeObjectURL(this.url);
  }
}

function seek(v: HTMLVideoElement, t: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new DecodeError('影片定位逾時（分頁在背景時可能發生），請回到這個分頁再試一次')), 10000);
    const done = () => {
      clearTimeout(timer);
      // 等畫面真的換成這一格（支援的瀏覽器才有 requestVideoFrameCallback）
      if ('requestVideoFrameCallback' in v) {
        let settled = false;
        const finish = () => { if (!settled) { settled = true; resolve(); } };
        (v as any).requestVideoFrameCallback(finish);
        setTimeout(finish, 200);
      } else resolve();
    };
    if (Math.abs(v.currentTime - t) < 1e-4 && v.readyState >= 2) { clearTimeout(timer); resolve(); return; }
    v.addEventListener('seeked', done, { once: true });
    v.currentTime = t;
  });
}
