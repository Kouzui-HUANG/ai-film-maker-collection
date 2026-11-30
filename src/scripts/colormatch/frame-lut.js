/**
 * frame-lut.js — 把 LUT 套在一整格影片上，輸出 BT.709 limited 的 I420（「下載套用好的影片」用）
 *
 * 純函式：沒有 DOM、沒有網路，Node 也能跑（checksum 對照用）。
 *
 * 每一格：來源 YUV（依片段自己的矩陣與範圍）→ R′G′B′ → 四面體查 LUT → R′G′B′ → BT.709 limited Y′CbCr。
 * 4:2:0 輸出以 2×2 為單位：四個亮度各自配上同一組來源色度轉 RGB、套 LUT、轉回；
 * Y 各自寫回，Cb／Cr 取四個的平均。不必猜色度上採樣的方式，平坦區域的結果和整格套 LUT 完全相同。
 * 查 LUT 用的是和網頁預覽相同的四面體內插（color-core.js 的 lutLookup），只是展開寫在迴圈裡比較快。
 *
 * 奇數寬高裁掉最後一列／一行（4:2:0 需要偶數）。
 */
import { MATRIX_K, formatInfo, unexpandLuts } from './yuv.js';

/** 輸出尺寸（偶數） */
export function outputSize(width, height) {
  return { width: width & ~1, height: height & ~1 };
}

/**
 * @typedef {import('./yuv.js').Planes} Planes
 * @param {Planes} src  VideoFrame.copyTo 取出的資料（stride、offset 以樣本計）
 * @param {{ matrix: string, fullRange: boolean, unexpand?: boolean }} color  來源的矩陣與範圍（resolveColor 的結果）
 * @param {Float32Array} lut  LUT（紅色變化最快，code value 0–1）
 * @param {number} N  LUT 每邊格數
 * @param {Uint8Array} [out]  重複使用的輸出緩衝區
 * @returns {{ width: number, height: number, data: Uint8Array }}  I420：Y 平面、Cb 平面、Cr 平面依序緊接，沒有 padding
 */
export function lutFrame(src, color, lut, N, out) {
  const fi = formatInfo(src.format);
  if (!fi) throw new Error(`不支援的像素格式：${src.format}`);
  const { width: W, height: H } = outputSize(src.width, src.height);
  const cw = W >> 1;
  const size = W * H + 2 * cw * (H >> 1);
  const dst = out && out.length >= size ? out : new Uint8Array(size);
  const oU = W * H;
  const oV = oU + cw * (H >> 1);

  // 來源 → R′G′B′ 0–1：v = (樣本 − off) / div
  const { data, layout } = src;
  const yuv = fi.yuv && color.matrix !== 'rgb';
  const depth = fi.bitDepth;
  const scale = 2 ** (depth - 8);
  let yOff, yDiv, cOff, cDiv;
  if (color.fullRange) {
    const max = 2 ** depth - 1;
    yOff = 0; yDiv = max; cOff = 2 ** (depth - 1); cDiv = max;
  } else {
    yOff = 16 * scale; yDiv = 219 * scale; cOff = 128 * scale; cDiv = 224 * scale;
  }
  const un = fi.yuv && color.unexpand && !color.fullRange ? unexpandLuts(depth) : null;
  const unY = un?.y;
  const unC = un?.c;
  const [kr, kb] = MATRIX_K[color.matrix] ?? MATRIX_K.bt709;
  const kg = 1 - kr - kb;
  const rV = 2 * (1 - kr);
  const bU = 2 * (1 - kb);
  const gU = (2 * kb * (1 - kb)) / kg;
  const gV = (2 * kr * (1 - kr)) / kg;

  // 輸出：BT.709 limited 8-bit
  const [or, ob] = MATRIX_K.bt709;
  const og = 1 - or - ob;
  const cbK = 1 / (2 * (1 - ob));
  const crK = 1 / (2 * (1 - or));

  // LUT
  const N1 = N - 1;
  const N2 = N * N;
  const sR = 3;
  const sG = N * 3;
  const sB = N2 * 3;
  const sRGB = sR + sG + sB;

  // 平面位置
  const yO = layout[0].offset;
  const yS = layout[0].stride;
  const nv12 = fi.nv12;
  const uO = fi.yuv ? layout[1].offset : 0;
  const uS = fi.yuv ? layout[1].stride : 0;
  const vO = fi.yuv ? (nv12 ? layout[1].offset + 1 : layout[2].offset) : 0;
  const vS = fi.yuv ? (nv12 ? layout[1].stride : layout[2].stride) : 0;
  const cStep = nv12 ? 2 : 1;
  const sx = fi.sx ?? 1;
  const sy = fi.sy ?? 1;
  const rgbOff = fi.yuv ? null : fi.bgr ? [2, 1, 0] : [0, 1, 2];

  let R = 0, G = 0, B = 0;
  for (let by = 0; by < H; by += 2) {
    for (let bx = 0; bx < W; bx += 2) {
      let su = 0;
      let sv = 0;
      for (let d = 0; d < 4; d++) {
        const x = bx + (d & 1);
        const y = by + (d >> 1);
        // ── 讀來源 ──
        if (yuv) {
          let Ys = data[yO + y * yS + x];
          const ci = Math.floor(x / sx) * cStep;
          const cy = Math.floor(y / sy);
          let Us = data[uO + cy * uS + ci];
          let Vs = data[vO + cy * vS + ci];
          if (unY) { Ys = unY[Ys]; Us = unC[Us]; Vs = unC[Vs]; }
          const Yn = (Ys - yOff) / yDiv;
          const Un = (Us - cOff) / cDiv;
          const Vn = (Vs - cOff) / cDiv;
          R = Yn + rV * Vn;
          G = Yn - gU * Un - gV * Vn;
          B = Yn + bU * Un;
        } else if (fi.yuv) {
          // matrix 'rgb'（GBR）：Y 平面是 G、U 是 B、V 是 R
          const ci = Math.floor(x / sx) * cStep;
          const cy = Math.floor(y / sy);
          G = (data[yO + y * yS + x] - yOff) / yDiv;
          B = (data[uO + cy * uS + ci] - yOff) / yDiv;
          R = (data[vO + cy * vS + ci] - yOff) / yDiv;
        } else {
          const p = yO + y * yS + x * 4;
          R = data[p + rgbOff[0]] / 255;
          G = data[p + rgbOff[1]] / 255;
          B = data[p + rgbOff[2]] / 255;
        }
        // ── 四面體查 LUT（同 color-core.js 的 lutLookup） ──
        const fr = (R < 0 ? 0 : R > 1 ? 1 : R) * N1;
        const fg = (G < 0 ? 0 : G > 1 ? 1 : G) * N1;
        const fb = (B < 0 ? 0 : B > 1 ? 1 : B) * N1;
        let i = fr | 0; if (i > N - 2) i = N - 2;
        let j = fg | 0; if (j > N - 2) j = N - 2;
        let k = fb | 0; if (k > N - 2) k = N - 2;
        const dr = fr - i;
        const dg = fg - j;
        const db = fb - k;
        const base = (i + j * N + k * N2) * 3;
        let w0, w1, w2, w3, c1, c2;
        if (dr > dg) {
          if (dg > db) { w0 = 1 - dr; w1 = dr - dg; w2 = dg - db; w3 = db; c1 = base + sR; c2 = base + sR + sG; }
          else if (dr > db) { w0 = 1 - dr; w1 = dr - db; w2 = db - dg; w3 = dg; c1 = base + sR; c2 = base + sR + sB; }
          else { w0 = 1 - db; w1 = db - dr; w2 = dr - dg; w3 = dg; c1 = base + sB; c2 = base + sR + sB; }
        } else if (db > dg) { w0 = 1 - db; w1 = db - dg; w2 = dg - dr; w3 = dr; c1 = base + sB; c2 = base + sG + sB; }
        else if (db > dr) { w0 = 1 - dg; w1 = dg - db; w2 = db - dr; w3 = dr; c1 = base + sG; c2 = base + sG + sB; }
        else { w0 = 1 - dg; w1 = dg - dr; w2 = dr - db; w3 = db; c1 = base + sG; c2 = base + sR + sG; }
        const c3 = base + sRGB;
        const r = w0 * lut[base] + w1 * lut[c1] + w2 * lut[c2] + w3 * lut[c3];
        const g = w0 * lut[base + 1] + w1 * lut[c1 + 1] + w2 * lut[c2 + 1] + w3 * lut[c3 + 1];
        const b = w0 * lut[base + 2] + w1 * lut[c1 + 2] + w2 * lut[c2 + 2] + w3 * lut[c3 + 2];
        // ── 轉成 BT.709 limited ──
        const Yl = or * r + og * g + ob * b;
        const yv = 16 + 219 * Yl + 0.5;
        dst[y * W + x] = yv < 0 ? 0 : yv > 255 ? 255 : yv;
        su += (b - Yl) * cbK;
        sv += (r - Yl) * crK;
      }
      const o = (by >> 1) * cw + (bx >> 1);
      const uv = 128 + 56 * su + 0.5; // 224 / 4
      const vv = 128 + 56 * sv + 0.5;
      dst[oU + o] = uv < 0 ? 0 : uv > 255 ? 255 : uv;
      dst[oV + o] = vv < 0 ? 0 : vv > 255 ? 255 : vv;
    }
  }
  return { width: W, height: H, data: dst };
}
