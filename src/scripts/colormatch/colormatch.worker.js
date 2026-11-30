/**
 * colormatch.worker.js — 在 Web Worker 裡跑 matcher.js，分析與烘焙 LUT 時畫面不會卡住
 *
 * 頁面載入時就建立（離線也能用：worker 的程式碼在放素材之前就已經下載好），整個分頁只用這一個。
 * 這個檔案和 matcher.js、color-core.js 都不碰網路：沒有 fetch、XHR、WebSocket，也不 importScripts 外部網址。
 *
 * 收：{ id, type: 'source', side, frames: [{ width, height, buffer }], current: { width, height, buffer } }
 *       換一邊的素材（side 是 'ref' 或 'tgt'；buffer 是 RGBA 的 ArrayBuffer）
 *     { id, type: 'current', side, width, height, buffer }  只換目前這一格（拉時間軸）
 *     { id, type: 'clear', side }
 *     { id, type: 'box', side, boxId, box }        畫了一個框：用目前這一格取樣並快取（之後換格不影響）
 *     { id, type: 'unbox', side, boxId }
 *     { id, type: 'match', mode, pairs, strength, thumbs }  算參數、烘焙 LUT、套到預覽
 *     { id, type: 'apply', lut, N, width, height, buffer }  把指定的 LUT 套在一張 RGBA 上（下載套用好的圖片）
 * 回：{ id, ok: true, ms?, result? } 或 { id, ok: false, error }
 *     result：matcher.match() 的結果；lut、預覽與縮圖的像素以 ArrayBuffer 轉移
 */
import { createMatcher, lutChecksum } from './matcher.js';
import { applyLutToPixels } from './color-core.js';

const matcher = createMatcher();
const frameOf = (f) => ({ width: f.width, height: f.height, data: new Uint8ClampedArray(f.buffer) });

self.onmessage = (e) => {
  const msg = e.data || {};
  const { id, type } = msg;
  try {
    if (type === 'source') {
      matcher.setSource(msg.side, msg.frames.map(frameOf), msg.current ? frameOf(msg.current) : null);
      self.postMessage({ id, ok: true });
      return;
    }
    if (type === 'current') {
      matcher.setCurrent(msg.side, frameOf(msg));
      self.postMessage({ id, ok: true });
      return;
    }
    if (type === 'box') {
      matcher.addBox(msg.side, msg.boxId, msg.box);
      self.postMessage({ id, ok: true });
      return;
    }
    if (type === 'unbox') {
      matcher.removeBox(msg.side, msg.boxId);
      self.postMessage({ id, ok: true });
      return;
    }
    if (type === 'clear') {
      matcher.clear(msg.side);
      self.postMessage({ id, ok: true });
      return;
    }
    if (type === 'apply') {
      const out = applyLutToPixels(new Uint8ClampedArray(msg.buffer), 4, new Float32Array(msg.lut), msg.N);
      self.postMessage({ id, ok: true, result: { width: msg.width, height: msg.height, buffer: out.buffer } }, [out.buffer]);
      return;
    }
    if (type === 'match') {
      const t0 = performance.now();
      const r = matcher.match({ mode: msg.mode, pairs: msg.pairs, strength: msg.strength, thumbs: msg.thumbs });
      const ms = Math.round(performance.now() - t0);
      const transfer = [r.lut.buffer, r.preview.data.buffer, ...r.thumbs.map((t) => t.data.buffer)];
      const result = {
        ...r,
        checksum: lutChecksum(r.lut),
        lut: r.lut.buffer,
        preview: { width: r.preview.width, height: r.preview.height, buffer: r.preview.data.buffer },
        thumbs: r.thumbs.map((t) => ({ width: t.width, height: t.height, buffer: t.data.buffer })),
      };
      self.postMessage({ id, ok: true, ms, result }, transfer);
      return;
    }
    throw new Error('不認得的指令：' + type);
  } catch (err) {
    const text = (err && err.message) || String(err);
    self.postMessage({
      id,
      ok: false,
      error: err instanceof RangeError || /allocation|memory/i.test(text) ? '素材太大，瀏覽器的記憶體不夠' : text,
    });
  }
};
