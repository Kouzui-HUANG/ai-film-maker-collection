/**
 * frame.worker.js — 「下載套用好的影片」的執行緒池成員：一格 YUV ＋ LUT → BT.709 I420
 *
 * 由 export.ts 建立數個（依 CPU 核心數），各自處理不同的格，結果依格號回傳、由 export.ts 排回顯示順序。
 * 這個檔案和 frame-lut.js 都不碰網路。
 *
 * 收：{ type: 'lut', buffer, N }  LUT（Float32Array 的 ArrayBuffer），處理任何一格之前先送一次
 *     { type: 'frame', id, format, width, height, layout, buffer, wide, color }
 *       buffer：VideoFrame.copyTo 的位元組；wide：10／12-bit（Uint16）；color：{ matrix, fullRange, unexpand }
 * 回：{ id, ok: true, width, height, buffer, ms }（buffer 是 I420，已轉移）或 { id, ok: false, error }
 */
import { lutFrame } from './frame-lut.js';

let lut = null;
let N = 0;

self.onmessage = (e) => {
  const m = e.data || {};
  if (m.type === 'lut') {
    lut = new Float32Array(m.buffer);
    N = m.N;
    return;
  }
  if (m.type !== 'frame') return;
  try {
    if (!lut) throw new Error('還沒收到 LUT');
    const t0 = performance.now();
    const data = m.wide ? new Uint16Array(m.buffer) : new Uint8Array(m.buffer);
    const out = lutFrame({ format: m.format, width: m.width, height: m.height, data, layout: m.layout }, m.color, lut, N);
    const ms = performance.now() - t0;
    self.postMessage({ id: m.id, ok: true, width: out.width, height: out.height, buffer: out.data.buffer, ms }, [out.data.buffer]);
  } catch (err) {
    self.postMessage({ id: m.id, ok: false, error: (err && err.message) || String(err) });
  }
};
