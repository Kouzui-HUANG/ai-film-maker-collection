// YUV → RGB 與影片色彩標記（純函式，Node 也能跑）
//
// 這裡做的事和剪輯軟體解碼時一樣：依矩陣與範圍把 Y'CbCr code value 換成 R'G'B' code value，
// 不做原色或轉移函數的換算（色彩管理），因為 LUT 是套在剪輯軟體裡看到的 code value 上。
//
// 輸出解析度是色度平面的解析度（4:2:0 就是長寬各一半）：亮度取 2×2 平均、色度直接用，
// 不必猜剪輯軟體用哪種色度上採樣。這個轉換在截斷之前是線性的，所以「先平均 YUV 再轉」
// 等於「先轉再平均 RGB」，只有色彩邊緣會差一點，對整體統計沒有影響。

/** @typedef {'bt709' | 'bt601' | 'bt2020' | 'smpte240m' | 'rgb'} Matrix */

/** Kr、Kb（H.273 / ITU-R BT.601、709、2020、SMPTE 240M） */
export const MATRIX_K = {
  bt709: [0.2126, 0.0722],
  bt601: [0.299, 0.114],
  bt2020: [0.2627, 0.0593],
  smpte240m: [0.212, 0.087],
};

// H.273 代碼 → 名稱（只列可能遇到的）
const H273_MATRIX = { 0: 'rgb', 1: 'bt709', 5: 'bt601', 6: 'bt601', 7: 'smpte240m', 9: 'bt2020', 10: 'bt2020' };
const H273_TRANSFER = {
  1: 'bt709', 4: 'gamma22', 5: 'gamma28', 6: 'bt601', 7: 'smpte240m', 8: 'linear',
  13: 'srgb', 14: 'bt709', 15: 'bt709', 16: 'pq', 18: 'hlg',
};
const H273_PRIMARIES = { 1: 'bt709', 5: 'bt470bg', 6: 'smpte170m', 7: 'smpte240m', 9: 'bt2020', 11: 'p3-dci', 12: 'p3-d65' };

// WebCodecs VideoColorSpace 字串 → 名稱
const WC_MATRIX = { rgb: 'rgb', bt709: 'bt709', bt470bg: 'bt601', smpte170m: 'bt601', 'bt2020-ncl': 'bt2020' };
const WC_TRANSFER = { bt709: 'bt709', smpte170m: 'bt601', 'iec61966-2-1': 'srgb', linear: 'linear', pq: 'pq', hlg: 'hlg' };
const WC_PRIMARIES = { bt709: 'bt709', bt470bg: 'bt470bg', smpte170m: 'smpte170m', bt2020: 'bt2020', smpte432: 'p3-d65' };

/**
 * @typedef {object} ColorTags  影片自己標的色彩資訊；沒標的欄位是 null
 * @property {Matrix | null} matrix
 * @property {boolean | null} fullRange
 * @property {string | null} transfer
 * @property {string | null} primaries
 */

/** H.273 代碼轉成 ColorTags；2（未標示）與不認得的代碼都當 null */
export function tagsFromH273(primaries, transfer, matrix, fullRange) {
  return {
    matrix: H273_MATRIX[matrix] ?? null,
    fullRange: fullRange == null ? null : !!fullRange,
    transfer: H273_TRANSFER[transfer] ?? null,
    primaries: H273_PRIMARIES[primaries] ?? null,
  };
}

/** WebCodecs 的 VideoColorSpace 轉成 ColorTags */
export function tagsFromVideoColorSpace(cs) {
  if (!cs) return { matrix: null, fullRange: null, transfer: null, primaries: null };
  return {
    matrix: (cs.matrix && WC_MATRIX[cs.matrix]) ?? null,
    fullRange: cs.fullRange ?? null,
    transfer: (cs.transfer && WC_TRANSFER[cs.transfer]) ?? null,
    primaries: (cs.primaries && WC_PRIMARIES[cs.primaries]) ?? null,
  };
}

/** 依序取第一個有值的欄位（例如先看位元流、再看封裝） */
export function mergeTags(...list) {
  const out = { matrix: null, fullRange: null, transfer: null, primaries: null };
  for (const t of list) {
    if (!t) continue;
    for (const k of Object.keys(out)) if (out[k] == null && t[k] != null) out[k] = t[k];
  }
  return out;
}

/**
 * 沒標示時的預設：不論尺寸都用 BT.709，範圍用 limited。
 * 這是照 CapCut／剪映的做法（P3 在剪映专业版 11.8.0 實測：沒標示的 480p 與 720p 片段都當 BT.709 解，有標示的照標示）。
 * 多數播放器的慣例是 SD 用 BT.601，但這個工具算出的 LUT 主要在 CapCut 裡用，所以跟 CapCut 一致。
 * 注意：Seedance、MiniMax 等服務的輸出實際上是用 BT.601 編碼、但沒有標示（P1 量到的），
 * 所以解出來和「原本的顏色」有些微差異；這裡要對齊的是剪輯軟體看到的顏色，不是原色。
 * @param {ColorTags} tags
 */
export function resolveColor(tags) {
  const matrix = tags.matrix ?? 'bt709';
  const fullRange = tags.fullRange ?? false;
  return {
    matrix,
    fullRange,
    matrixTagged: tags.matrix != null,
    rangeTagged: tags.fullRange != null,
    transfer: tags.transfer,
    primaries: tags.primaries,
    hdr: tags.transfer === 'pq' || tags.transfer === 'hlg',
  };
}

// ---------- H.264 SPS：讀 VUI 裡的色彩資訊 ----------

/** 去掉 emulation prevention byte（00 00 03） */
function unescapeRbsp(nal) {
  const out = new Uint8Array(nal.length);
  let n = 0;
  let zeros = 0;
  for (let i = 0; i < nal.length; i++) {
    const b = nal[i];
    if (zeros >= 2 && b === 3) { zeros = 0; continue; }
    out[n++] = b;
    zeros = b === 0 ? zeros + 1 : 0;
  }
  return out.subarray(0, n);
}

class BitReader {
  constructor(buf) { this.buf = buf; this.pos = 0; }
  bit() {
    const byte = this.buf[this.pos >> 3];
    if (byte === undefined) throw new Error('SPS 讀到結尾');
    const b = (byte >> (7 - (this.pos & 7))) & 1;
    this.pos++;
    return b;
  }
  bits(n) { let v = 0; for (let i = 0; i < n; i++) v = v * 2 + this.bit(); return v; }
  ue() {
    let z = 0;
    while (this.bit() === 0) { z++; if (z > 31) throw new Error('SPS exp-Golomb 太長'); }
    return z === 0 ? 0 : (2 ** z - 1) + this.bits(z);
  }
  se() { const k = this.ue(); return k & 1 ? (k + 1) / 2 : -k / 2; }
}

function skipScalingList(r, size) {
  let last = 8;
  let next = 8;
  for (let j = 0; j < size; j++) {
    if (next !== 0) next = (last + r.se() + 256) % 256;
    last = next === 0 ? last : next;
  }
}

/**
 * 解析 H.264 SPS（含 NAL header 的那個位元組），回傳位元深度、色度格式與 VUI 的色彩資訊。
 * 失敗時回傳 null，呼叫端改用其他來源。
 * @param {Uint8Array} nal
 */
export function parseAvcSps(nal) {
  try {
    const r = new BitReader(unescapeRbsp(nal));
    const nalType = r.bits(8) & 0x1f;
    if (nalType !== 7) return null;
    const profile = r.bits(8);
    r.bits(16); // constraint flags、level
    r.ue(); // sps id
    let chromaFormat = 1;
    let bitDepth = 8;
    if ([100, 110, 122, 244, 44, 83, 86, 118, 128, 138, 139, 134, 135].includes(profile)) {
      chromaFormat = r.ue();
      if (chromaFormat === 3) r.bit();
      bitDepth = r.ue() + 8;
      r.ue(); // chroma bit depth
      r.bit(); // qpprime
      if (r.bit()) {
        const n = chromaFormat !== 3 ? 8 : 12;
        for (let i = 0; i < n; i++) if (r.bit()) skipScalingList(r, i < 6 ? 16 : 64);
      }
    }
    r.ue(); // log2_max_frame_num
    const pocType = r.ue();
    if (pocType === 0) r.ue();
    else if (pocType === 1) {
      r.bit(); r.se(); r.se();
      const n = r.ue();
      for (let i = 0; i < n; i++) r.se();
    }
    r.ue(); // max_num_ref_frames
    r.bit(); // gaps
    r.ue(); r.ue(); // 寬高（以巨集區塊計）
    if (!r.bit()) r.bit(); // frame_mbs_only → mb_adaptive
    r.bit(); // direct_8x8
    if (r.bit()) { r.ue(); r.ue(); r.ue(); r.ue(); } // cropping
    const tags = { matrix: null, fullRange: null, transfer: null, primaries: null };
    if (r.bit()) { // vui
      if (r.bit()) { if (r.bits(8) === 255) r.bits(32); } // aspect ratio
      if (r.bit()) r.bit(); // overscan
      if (r.bit()) { // video_signal_type
        r.bits(3);
        const full = r.bit();
        tags.fullRange = !!full;
        if (r.bit()) {
          const p = r.bits(8); const t = r.bits(8); const m = r.bits(8);
          Object.assign(tags, tagsFromH273(p, t, m, full));
        }
      }
    }
    return { profile, chromaFormat, bitDepth, tags };
  } catch {
    return null;
  }
}

// ---------- 轉換 ----------

/**
 * @typedef {object} Planes  VideoFrame.copyTo 取出的資料，stride 與 offset 以「樣本」計
 * @property {string} format  'I420' | 'I420A' | 'I422' | 'I444' | 'NV12' | 'I420P10' …… | 'RGBA' | 'RGBX' | 'BGRA' | 'BGRX'
 * @property {number} width
 * @property {number} height
 * @property {Uint8Array | Uint16Array} data
 * @property {{ offset: number, stride: number }[]} layout
 */

/** 格式 → 色度取樣比例、位元深度、是否 RGB */
export function formatInfo(format) {
  const m = /^(I420|I422|I444)(A)?(?:P(10|12))?(A)?$/.exec(format);
  if (m) {
    const kind = m[1];
    return { yuv: true, nv12: false, sx: kind === 'I444' ? 1 : 2, sy: kind === 'I420' ? 2 : 1, bitDepth: m[3] ? +m[3] : 8 };
  }
  if (format === 'NV12') return { yuv: true, nv12: true, sx: 2, sy: 2, bitDepth: 8 };
  if (/^(RGBA|RGBX|BGRA|BGRX)$/.test(format)) return { yuv: false, bgr: format[0] === 'B', bitDepth: 8 };
  return null;
}

/** 依長邊上限決定縮小的區塊大小（以亮度像素計），至少是色度取樣比例 */
export function blockSize(width, height, base, maxSide) {
  let f = 1;
  while (Math.max(Math.ceil(width / (base * f)), Math.ceil(height / (base * f))) > maxSide) f++;
  return base * f;
}

/**
 * 把一個平面依 B×B（以亮度像素計）的區塊加總到輸出網格。
 * px：這個平面的樣本在亮度座標裡的寬高（色度平面是 sx、sy）；step：交錯排列時的樣本間距（NV12 是 2）。
 */
function accumulate(sum, cnt, outW, data, offset, stride, pw, ph, px, py, B, step, lut) {
  for (let y = 0; y < ph; y++) {
    const oy = Math.floor((y * py) / B);
    const rowOut = oy * outW;
    let i = offset + y * stride;
    for (let x = 0; x < pw; x++, i += step) {
      const o = rowOut + Math.floor((x * px) / B);
      sum[o] += lut ? lut[data[i]] : data[i];
      cnt[o]++;
    }
  }
}

/**
 * Safari 的 VideoDecoder 會把 limited range（16～235／240）擴成 full range 再交出來（P1 量到的，
 * 公式就是 round((Y−16)·255/219)、round((C−128)·255/224+128)）。這個擴張是一對一的，
 * 用反函數就能逐位元還原原本的 code value；超出範圍、已被截掉的樣本（通常不到 0.2%）還原不了。
 */
export function unexpandLuts(bitDepth) {
  const max = 2 ** bitDepth - 1;
  const s = 2 ** (bitDepth - 8);
  const mid = 2 ** (bitDepth - 1);
  const y = new Uint16Array(max + 1);
  const c = new Uint16Array(max + 1);
  for (let v = 0; v <= max; v++) {
    y[v] = Math.round((v * 219 * s) / max + 16 * s);
    c[v] = Math.round(((v - mid) * 224 * s) / max + 128 * s);
  }
  return { y, c };
}

/**
 * YUV／RGB 平面 → RGBA（Uint8ClampedArray），解析度不超過 maxSide。
 * @param {Planes} src
 * @param {{ matrix: Matrix, fullRange: boolean, maxSide?: number, unexpand?: boolean }} color
 *   unexpand：資料被解碼器從 limited 擴成 full range（Safari），先還原再當 limited 轉換
 */
export function planesToRgba(src, color) {
  const fi = formatInfo(src.format);
  if (!fi) throw new Error(`不支援的像素格式：${src.format}`);
  const { width: W, height: H, data, layout } = src;
  const maxSide = color.maxSide ?? 960;

  if (!fi.yuv) {
    const B = blockSize(W, H, 1, maxSide);
    const outW = Math.ceil(W / B);
    const outH = Math.ceil(H / B);
    const n = outW * outH;
    const out = new Uint8ClampedArray(n * 4);
    const ch = fi.bgr ? [2, 1, 0] : [0, 1, 2];
    for (let c = 0; c < 3; c++) {
      const sum = new Float64Array(n);
      const cnt = new Uint32Array(n);
      accumulate(sum, cnt, outW, data, layout[0].offset + ch[c], layout[0].stride, W, H, 1, 1, B, 4);
      for (let k = 0; k < n; k++) out[k * 4 + c] = sum[k] / cnt[k];
    }
    for (let k = 0; k < n; k++) out[k * 4 + 3] = 255;
    return { width: outW, height: outH, data: out };
  }

  const B = blockSize(W, H, Math.max(fi.sx, fi.sy), maxSide);
  const outW = Math.ceil(W / B);
  const outH = Math.ceil(H / B);
  const n = outW * outH;
  const cw = Math.ceil(W / fi.sx);
  const chh = Math.ceil(H / fi.sy);
  const sY = new Float64Array(n); const nY = new Uint32Array(n);
  const sU = new Float64Array(n); const nU = new Uint32Array(n);
  const sV = new Float64Array(n); const nV = new Uint32Array(n);
  const un = color.unexpand && !color.fullRange ? unexpandLuts(fi.bitDepth) : null;
  accumulate(sY, nY, outW, data, layout[0].offset, layout[0].stride, W, H, 1, 1, B, 1, un?.y);
  if (fi.nv12) {
    accumulate(sU, nU, outW, data, layout[1].offset, layout[1].stride, cw, chh, fi.sx, fi.sy, B, 2, un?.c);
    accumulate(sV, nV, outW, data, layout[1].offset + 1, layout[1].stride, cw, chh, fi.sx, fi.sy, B, 2, un?.c);
  } else {
    accumulate(sU, nU, outW, data, layout[1].offset, layout[1].stride, cw, chh, fi.sx, fi.sy, B, 1, un?.c);
    accumulate(sV, nV, outW, data, layout[2].offset, layout[2].stride, cw, chh, fi.sx, fi.sy, B, 1, un?.c);
  }

  const out = new Uint8ClampedArray(n * 4);
  const scale = 2 ** (fi.bitDepth - 8);
  let yOff, yDiv, cOff, cDiv;
  if (color.fullRange) {
    const max = 2 ** fi.bitDepth - 1;
    yOff = 0; yDiv = max; cOff = 2 ** (fi.bitDepth - 1); cDiv = max;
  } else {
    yOff = 16 * scale; yDiv = 219 * scale; cOff = 128 * scale; cDiv = 224 * scale;
  }
  if (color.matrix === 'rgb') {
    // GBR：Y 平面是 G、U 是 B、V 是 R
    for (let k = 0; k < n; k++) {
      out[k * 4] = ((sV[k] / nV[k] - yOff) / yDiv) * 255;
      out[k * 4 + 1] = ((sY[k] / nY[k] - yOff) / yDiv) * 255;
      out[k * 4 + 2] = ((sU[k] / nU[k] - yOff) / yDiv) * 255;
      out[k * 4 + 3] = 255;
    }
    return { width: outW, height: outH, data: out };
  }
  const [kr, kb] = MATRIX_K[color.matrix] ?? MATRIX_K.bt709;
  const kg = 1 - kr - kb;
  const rV = 2 * (1 - kr);
  const bU = 2 * (1 - kb);
  const gU = (2 * kb * (1 - kb)) / kg;
  const gV = (2 * kr * (1 - kr)) / kg;
  for (let k = 0; k < n; k++) {
    const Y = (sY[k] / nY[k] - yOff) / yDiv;
    const U = (sU[k] / nU[k] - cOff) / cDiv;
    const V = (sV[k] / nV[k] - cOff) / cDiv;
    out[k * 4] = (Y + rV * V) * 255;
    out[k * 4 + 1] = (Y - gU * U - gV * V) * 255;
    out[k * 4 + 2] = (Y + bU * U) * 255;
    out[k * 4 + 3] = 255;
  }
  return { width: outW, height: outH, data: out };
}
