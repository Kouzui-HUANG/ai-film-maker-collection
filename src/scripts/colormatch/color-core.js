/**
 * color-core.js — AI 影片色彩對齊的演算法：比對兩段「內容不同」的畫面，算出讓「要對齊的」接近「參考」的顏色轉換，烘焙成 .cube LUT
 *
 * 純函式，沒有 DOM、沒有網路：瀏覽器的 Worker 與 Node 的測試共用同一份。
 * 本檔與同資料夾的其他檔案不得出現 fetch、XHR、sendBeacon 或外部網址（頁面承諾檔案不會上傳）。
 *
 * 色彩約定：輸入輸出都是剪輯軟體裡的 code value（0–1）。計算時把 code value 當成 sRGB 編碼轉到 Oklab，
 * 這只是內部的計算空間，正反轉換一致，所以 LUT 在任何 Rec.709 / sRGB 時間軸上的行為都相同。
 *
 * 兩種模式，產出同一種參數（明暗曲線、三段色偏、飽和比值），再由 makeTransform 套用、bakeLut 烘焙：
 *   框選（主要流程，matchBoxPairs）：使用者在兩邊框同一種東西，每一對取中位數，「這塊要變成那塊的樣子」；
 *     使用者自己確認了配對，所以不收斂、不設上限
 *   整張畫面（自動預覽，analyzeSamples＋matchAnalyses）：
 *     明暗：L 的分位數錨點一一對應，單調三次插值連成曲線，斜率限制在 0.5–2
 *     色偏：依 L 分暗部／中間調／亮部，每段只看彩度最低的 20% 像素（接近中性的表面）取 a、b 中位數，兩邊相減
 *     飽和：相對於各段中性點的彩度，取兩邊分位數比值的幾何平均
 *     內容不同的畫面，統計差異大多來自內容，所以三項都依區塊重抽量到的雜訊收斂，再各設上限（見 SHRINK_C）
 */

export const LUT_SIZE = 33;

const clamp = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);

/* ── 轉換：sRGB 編碼 ↔ 線性 ↔ Oklab ───────────────────────── */

export function srgbToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function linearToSrgb(l) {
  if (l <= 0) return 0;
  return l <= 0.0031308 ? 12.92 * l : 1.055 * Math.pow(l, 1 / 2.4) - 0.055;
}

/** 8-bit code value → 線性，查表 */
const LIN8 = new Float64Array(256);
for (let i = 0; i < 256; i++) LIN8[i] = srgbToLinear(i / 255);

/** 線性 RGB → Oklab，寫進 out[0..2] */
export function linearToOklab(r, g, b, out) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  out[0] = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  out[1] = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  out[2] = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
}

/** Oklab → 線性 RGB，寫進 out[0..2]（可能超出 0–1） */
export function oklabToLinear(L, a, b, out) {
  const l = L + 0.3963377774 * a + 0.2158037573 * b;
  const m = L - 0.1055613458 * a - 0.0638541728 * b;
  const s = L - 0.0894841775 * a - 1.291485548 * b;
  const l3 = l * l * l;
  const m3 = m * m * m;
  const s3 = s * s * s;
  out[0] = 4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
  out[1] = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
  out[2] = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3;
}

/* ── 取樣 ─────────────────────────────────────────────── */

/**
 * @typedef {{ x0: number, y0: number, x1: number, y1: number }} Box  框選範圍，座標是 0–1 的比例
 * @typedef {{ L: Float32Array, a: Float32Array, b: Float32Array, clip: Uint8Array, blk: Uint16Array, n: number }} Samples
 *   clip=1：有通道裁切（≥250）或接近全黑（全部 ≤5），這些像素的顏色不可靠，只算進明暗、不算進色偏與飽和
 *   blk：像素所在的區塊（每個取樣矩形切成 4×4 格；多格合併時每格各自編號）。估計可信度時以區塊為單位重抽
 */

const GRID = 4;

/** 上下左右的黑邊：整列（欄）都很暗且幾乎沒有變化。回傳要略過的列數（欄數），每邊最多 25% */
function letterbox(data, width, height, ch) {
  const dark = (i) => data[i] < 12 && data[i + 1] < 12 && data[i + 2] < 12;
  const rowDark = (y) => {
    let n = 0;
    for (let x = 0; x < width; x += 4) if (dark((y * width + x) * ch)) n++;
    return n >= Math.ceil(width / 4) * 0.98;
  };
  const colDark = (x, y0, y1) => {
    let n = 0;
    let t = 0;
    for (let y = y0; y < y1; y += 4, t++) if (dark((y * width + x) * ch)) n++;
    return t > 0 && n >= t * 0.98;
  };
  const maxY = Math.floor(height / 4);
  const maxX = Math.floor(width / 4);
  let top = 0;
  while (top < maxY && rowDark(top)) top++;
  let bottom = 0;
  while (bottom < maxY && rowDark(height - 1 - bottom)) bottom++;
  // 整張都是黑的就不算黑邊
  if (top >= maxY && bottom >= maxY) return { top: 0, bottom: 0, left: 0, right: 0 };
  let left = 0;
  while (left < maxX && colDark(left, top, height - bottom)) left++;
  let right = 0;
  while (right < maxX && colDark(width - 1 - right, top, height - bottom)) right++;
  return { top, bottom, left, right };
}

/**
 * 從像素陣列取樣成 Oklab。
 * @param {ArrayLike<number>} data  8-bit 像素，RGB 或 RGBA 交錯
 * @param {number} width
 * @param {number} height
 * @param {{ channels?: 3 | 4, boxes?: Box[], maxSamples?: number }} [opts]
 * @returns {Samples}
 */
export function samplePixels(data, width, height, opts = {}) {
  const ch = opts.channels ?? 4;
  const maxSamples = opts.maxSamples ?? 200000;
  const lb = letterbox(data, width, height, ch);
  const x0 = lb.left;
  const x1 = width - lb.right;
  const y0 = lb.top;
  const y1 = height - lb.bottom;

  /** @type {Array<[number, number, number, number]>} 要取樣的矩形（像素座標，含黑邊裁切） */
  let rects;
  if (opts.boxes && opts.boxes.length) {
    rects = opts.boxes
      .map((bx) => [
        Math.max(x0, Math.floor(Math.min(bx.x0, bx.x1) * width)),
        Math.max(y0, Math.floor(Math.min(bx.y0, bx.y1) * height)),
        Math.min(x1, Math.ceil(Math.max(bx.x0, bx.x1) * width)),
        Math.min(y1, Math.ceil(Math.max(bx.y0, bx.y1) * height)),
      ])
      .filter((r) => r[2] > r[0] && r[3] > r[1]);
  } else {
    rects = [[x0, y0, x1, y1]];
  }
  let area = 0;
  for (const r of rects) area += (r[2] - r[0]) * (r[3] - r[1]);
  const step = Math.max(1, Math.ceil(Math.sqrt(area / maxSamples)));

  const cap = Math.ceil(area / (step * step)) + rects.length * 4096;
  const L = new Float32Array(cap);
  const A = new Float32Array(cap);
  const B = new Float32Array(cap);
  const clip = new Uint8Array(cap);
  const blk = new Uint16Array(cap);
  const lab = [0, 0, 0];
  let n = 0;
  for (let ri = 0; ri < rects.length; ri++) {
    const [rx0, ry0, rx1, ry1] = rects[ri];
    for (let y = ry0; y < ry1; y += step) {
      const by = Math.min(GRID - 1, Math.floor(((y - ry0) * GRID) / (ry1 - ry0)));
      for (let x = rx0; x < rx1; x += step) {
        const bx = Math.min(GRID - 1, Math.floor(((x - rx0) * GRID) / (rx1 - rx0)));
        const i = (y * width + x) * ch;
        if (ch === 4 && data[i + 3] < 128) continue;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        linearToOklab(LIN8[r], LIN8[g], LIN8[b], lab);
        L[n] = lab[0];
        A[n] = lab[1];
        B[n] = lab[2];
        clip[n] = r >= 250 || g >= 250 || b >= 250 || (r <= 5 && g <= 5 && b <= 5) ? 1 : 0;
        blk[n] = ri * GRID * GRID + by * GRID + bx;
        n++;
      }
    }
  }
  return { L: L.subarray(0, n), a: A.subarray(0, n), b: B.subarray(0, n), clip: clip.subarray(0, n), blk: blk.subarray(0, n), n };
}

function emptySamples(n) {
  return { L: new Float32Array(n), a: new Float32Array(n), b: new Float32Array(n), clip: new Uint8Array(n), blk: new Uint16Array(n), n };
}

/** 多格（影片的整支取樣）合併成一份 */
export function mergeSamples(list) {
  let n = 0;
  for (const s of list) n += s.n;
  const out = emptySamples(n);
  let o = 0;
  let blkBase = 0;
  for (const s of list) {
    out.L.set(s.L, o);
    out.a.set(s.a, o);
    out.b.set(s.b, o);
    out.clip.set(s.clip, o);
    let maxBlk = -1;
    for (let i = 0; i < s.n; i++) {
      out.blk[o + i] = blkBase + s.blk[i];
      if (s.blk[i] > maxBlk) maxBlk = s.blk[i];
    }
    blkBase += maxBlk + 1;
    o += s.n;
  }
  return out;
}

/** 可重現的亂數（LCG），讓同樣的輸入每次算出同一個 LUT */
function lcg(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/* ── 統計 ─────────────────────────────────────────────── */

/** 排序後的分位數（p 為 0–100），線性內插 */
function quantile(sorted, p) {
  const n = sorted.length;
  if (!n) return NaN;
  const t = clamp(p / 100, 0, 1) * (n - 1);
  const i = Math.floor(t);
  const f = t - i;
  return i + 1 < n ? sorted[i] * (1 - f) + sorted[i + 1] * f : sorted[i];
}

function sortedCopy(arr) {
  const c = Float32Array.from(arr);
  c.sort();
  return c;
}

function median(arr) {
  return quantile(sortedCopy(arr), 50);
}

const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * 暗部／中間調／亮部的權重（加總為 1），依 Oklab L。
 * 中心約在 code value 0.2、0.5、0.8（L ≈ 0.32、0.60、0.84）。
 */
export function bandWeights(L, out) {
  const ws = 1 - smoothstep(0.32, 0.6, L);
  const wh = smoothstep(0.6, 0.86, L);
  out[0] = ws;
  out[1] = 1 - ws - wh;
  out[2] = wh;
}

export const TONE_PCTS = [1, 5, 25, 50, 75, 95, 99];
export const SLOPE_MIN = 0.5;
export const SLOPE_MAX = 2;
export const SAT_MIN = 0.6;
export const SAT_MAX = 1.6;
const NEUTRAL_FRACTION = 20; // 每段取彩度最低的 20%
const BAND_MIN_SHARE = 0.02; // 某段像素少於 2% 就不調
const CHROMA_FLOOR = 0.02; // 算飽和時，相對中性點的彩度低於此值視為中性、不計

/** 每段的中性點（a、b 中位數）；像素不夠時為 null */
function bandNeutrals(s) {
  const w = [0, 0, 0];
  const idx = [[], [], []];
  let usable = 0;
  for (let i = 0; i < s.n; i++) {
    if (s.clip[i]) continue;
    usable++;
    bandWeights(s.L[i], w);
    const k = w[0] >= 0.5 ? 0 : w[2] >= 0.5 ? 2 : 1;
    idx[k].push(i);
  }
  return idx.map((list) => {
    if (list.length < Math.max(200, usable * BAND_MIN_SHARE)) return null;
    const C = new Float32Array(list.length);
    for (let j = 0; j < list.length; j++) C[j] = Math.hypot(s.a[list[j]], s.b[list[j]]);
    const thr = quantile(sortedCopy(C), NEUTRAL_FRACTION);
    const as = [];
    const bs = [];
    for (let j = 0; j < list.length; j++) {
      if (C[j] <= thr) {
        as.push(s.a[list[j]]);
        bs.push(s.b[list[j]]);
      }
    }
    return [median(as), median(bs)];
  });
}

/** 缺的段用最近一段補（只用於當作彩度的基準點，不產生色偏） */
function fillNeutrals(n) {
  const out = n.slice();
  for (let k = 0; k < 3; k++) {
    if (out[k]) continue;
    out[k] = n[1] ?? n[k === 0 ? 2 : 0] ?? n[k === 0 ? 0 : 2] ?? [0, 0];
    if (!out[k]) out[k] = [0, 0];
  }
  return out;
}

/** 依權重混合三段的二維值 */
function mix3(w, v, out) {
  out[0] = w[0] * v[0][0] + w[1] * v[1][0] + w[2] * v[2][0];
  out[1] = w[0] * v[0][1] + w[1] * v[1][1] + w[2] * v[2][1];
}

/** 相對於自身中性點的彩度分位數 */
function chromaQuantiles(s, neutrals, pcts) {
  const w = [0, 0, 0];
  const n0 = [0, 0];
  const C = [];
  for (let i = 0; i < s.n; i++) {
    if (s.clip[i]) continue;
    bandWeights(s.L[i], w);
    mix3(w, neutrals, n0);
    const c = Math.hypot(s.a[i] - n0[0], s.b[i] - n0[1]);
    if (c > CHROMA_FLOOR) C.push(c);
  }
  if (C.length < 1000) return null;
  const sorted = sortedCopy(C);
  return pcts.map((p) => quantile(sorted, p));
}

/* ── 明暗曲線（單調三次插值，Fritsch–Carlson） ───────────────── */

/** 錨點 → 斜率受限、含 0 與 1 端點的單調點列 */
function toneAnchors(xt, yr) {
  // 太靠近的錨點合併（平面化的畫面會讓 dx 趨近 0）
  const xs = [xt[0]];
  const ys = [yr[0]];
  for (let i = 1; i < xt.length; i++) {
    if (xt[i] - xs[xs.length - 1] < 0.005) continue;
    xs.push(xt[i]);
    ys.push(yr[i]);
  }
  // 只有一個點（框選只框一對，或整張畫面平到錨點全部合併）：不重建斜率，直接走下面「範圍外往黑白收」
  if (!xs.length || !Number.isFinite(xs[0])) return { xs: [0, 1], ys: [0, 1] };
  // 從中位數往兩側重建，讓每段斜率落在 SLOPE_MIN–SLOPE_MAX
  const m = Math.min(xs.length - 1, Math.max(0, Math.round((xs.length - 1) / 2)));
  const y = ys.slice();
  for (let i = m + 1; i < xs.length; i++) {
    const sl = clamp((ys[i] - ys[i - 1]) / (xs[i] - xs[i - 1]), SLOPE_MIN, SLOPE_MAX);
    y[i] = y[i - 1] + sl * (xs[i] - xs[i - 1]);
  }
  for (let i = m - 1; i >= 0; i--) {
    const sl = clamp((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]), SLOPE_MIN, SLOPE_MAX);
    y[i] = y[i + 1] - sl * (xs[i + 1] - xs[i]);
  }
  // 量到的範圍之外：黑往黑、白往白收（框選常常只框到中間調，平移會把黑位抬灰、把白壓暗），
  // 但這一段的斜率一樣限制在 SLOPE_MIN–SLOPE_MAX，差太多時端點才跟著移動，不會出現陡坡
  const k = xs.length - 1;
  const outX = [];
  const outY = [];
  if (xs[0] > 0) {
    const sl = clamp(y[0] / xs[0], SLOPE_MIN, SLOPE_MAX);
    outX.push(0);
    outY.push(clamp(y[0] - sl * xs[0], 0, 1));
  }
  for (let i = 0; i <= k; i++) {
    outX.push(xs[i]);
    outY.push(y[i]);
  }
  if (xs[k] < 1) {
    const sl = clamp((1 - y[k]) / (1 - xs[k]), SLOPE_MIN, SLOPE_MAX);
    outX.push(1);
    outY.push(clamp(y[k] + sl * (1 - xs[k]), 0, 1));
  }
  // 端點夾在 0–1 之後要維持遞增
  for (let i = 1; i < outY.length; i++) if (outY[i] < outY[i - 1]) outY[i] = outY[i - 1];
  return { xs: outX, ys: outY };
}

/** 單調三次插值的切線 */
function pchipSlopes(xs, ys) {
  const n = xs.length;
  const d = new Array(n - 1);
  for (let i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
  const m = new Array(n);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) m[i] = 0;
    else {
      const w1 = 2 * (xs[i + 1] - xs[i]) + (xs[i] - xs[i - 1]);
      const w2 = (xs[i + 1] - xs[i]) + 2 * (xs[i] - xs[i - 1]);
      m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
    }
  }
  return m;
}

function pchipEval(xs, ys, ms, x) {
  const n = xs.length;
  if (x <= xs[0]) return ys[0] + ms[0] * (x - xs[0]);
  if (x >= xs[n - 1]) return ys[n - 1] + ms[n - 1] * (x - xs[n - 1]);
  let i = 0;
  while (i < n - 2 && x > xs[i + 1]) i++;
  const h = xs[i + 1] - xs[i];
  const t = (x - xs[i]) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * ys[i] +
    (t3 - 2 * t2 + t) * h * ms[i] +
    (-2 * t3 + 3 * t2) * ys[i + 1] +
    (t3 - t2) * h * ms[i + 1]
  );
}

/* ── 估計 ─────────────────────────────────────────────── */

/**
 * 一份取樣的統計量：L 的分位數、三段中性點、相對中性點的彩度（三個分位數取對數平均）。
 * @param {Samples} s
 */
function statsOf(s) {
  const sorted = sortedCopy(s.L);
  const tone = TONE_PCTS.map((p) => quantile(sorted, p));
  const neutrals = bandNeutrals(s);
  const cq = chromaQuantiles(s, fillNeutrals(neutrals), SAT_PCTS);
  const logC = cq ? cq.reduce((acc, c) => acc + Math.log(c), 0) / cq.length : null;
  return { tone, neutrals, logC };
}

const SAT_PCTS = [50, 75, 90];

/**
 * 以區塊為單位重抽（block bootstrap），量每個統計量在同一張畫面不同部位之間有多不穩定。
 * 回傳各統計量的變異數；某段中性點在重抽時常常湊不到足夠像素，就記下比例。
 * @param {Samples} s
 * @param {number} B  重抽次數
 * @param {number} seed
 */
function bootstrapVariance(s, B, seed) {
  const rand = lcg(seed);
  /** @type {Map<number, number[]>} */
  const byBlock = new Map();
  for (let i = 0; i < s.n; i++) {
    let list = byBlock.get(s.blk[i]);
    if (!list) byBlock.set(s.blk[i], (list = []));
    list.push(i);
  }
  // 每塊最多取 2500 個像素，控制計算量
  const blocks = [...byBlock.values()].map((list) => {
    if (list.length <= 2500) return list;
    const step = list.length / 2500;
    const out = [];
    for (let k = 0; k < 2500; k++) out.push(list[Math.floor(k * step)]);
    return out;
  });
  const nb = blocks.length;
  const tones = [];
  const neutrals = [[], [], []];
  const nulls = [0, 0, 0];
  const logCs = [];
  for (let r = 0; r < B; r++) {
    const idx = [];
    for (let k = 0; k < nb; k++) {
      const list = blocks[Math.floor(rand() * nb)];
      for (let j = 0; j < list.length; j++) idx.push(list[j]);
    }
    const sub = emptySamples(idx.length);
    for (let j = 0; j < idx.length; j++) {
      const i = idx[j];
      sub.L[j] = s.L[i];
      sub.a[j] = s.a[i];
      sub.b[j] = s.b[i];
      sub.clip[j] = s.clip[i];
    }
    const st = statsOf(sub);
    tones.push(st.tone);
    for (let k = 0; k < 3; k++) {
      if (st.neutrals[k]) neutrals[k].push(st.neutrals[k]);
      else nulls[k]++;
    }
    if (st.logC != null) logCs.push(st.logC);
  }
  const variance = (vals) => {
    if (vals.length < 2) return Infinity;
    let m = 0;
    for (const v of vals) m += v;
    m /= vals.length;
    let acc = 0;
    for (const v of vals) acc += (v - m) * (v - m);
    return acc / (vals.length - 1);
  };
  return {
    tone: TONE_PCTS.map((_, i) => variance(tones.map((t) => t[i]))),
    neutral: neutrals.map((list) => variance(list.map((v) => v[0])) + variance(list.map((v) => v[1]))),
    nullFrac: nulls.map((k) => k / B),
    logC: variance(logCs),
  };
}

/**
 * 收斂係數：量到的差異 d 相對於「換一塊畫面就會變」的雜訊 v 有多大。
 * 差異遠大於雜訊時幾乎全留，和雜訊差不多時大部分收掉。
 */
function shrinkWeight(d2, v, c) {
  if (!(d2 > 0)) return 0;
  if (!Number.isFinite(v)) return 0;
  return d2 / (d2 + c * v);
}

/**
 * 整張畫面模式的預設收斂強度與上限（2026-11-29 合成測試校準）。
 * 內容不同的兩張畫面，L 分布的差異大多來自內容而不是調色，所以明暗只敢小幅移動。
 * 校準結果：本來就一致的同場景畫面，套上後平均只變 0.6–1.2 ΔE；把夜景對到白天這類誤用，傷害壓在約 5 ΔE。
 */
export const SHRINK_C = 16;
export const TONE_CAP = 0.02;
export const CAST_CAP = 0.04;
export const SAT_CAP = 0.15;

/**
 * @typedef {object} MatchParams
 * @property {{ xs: number[], ys: number[] }} tone     L 的曲線點列（要對齊 → 參考）
 * @property {Array<[number, number]>} neutralTgt      要對齊畫面三段的中性點（缺的已補）
 * @property {Array<[number, number] | null>} castOffset  三段的色偏（參考 − 要對齊，已收斂）；null＝像素不足或太不穩定，不調
 * @property {number} sat                              飽和比值（已收斂）
 * @property {object} info                             量到的原始差異與收斂比例，摘要與除錯用
 */

/**
 * @param {Samples} ref  參考（要變成這樣）
 * @param {Samples} tgt  要對齊的
 * @param {{ shrink?: number, boot?: number }} [opts]  shrink：收斂強度（0＝不收斂）；boot：重抽次數
 * @returns {MatchParams}
 */
export function estimateMatch(ref, tgt, opts = {}) {
  const B = opts.boot ?? 32;
  return matchAnalyses(analyzeSamples(ref, B, 7), analyzeSamples(tgt, B, 11), opts);
}

/**
 * @typedef {{ stats: ReturnType<typeof statsOf>, vars: ReturnType<typeof bootstrapVariance> }} Analysis
 */

/**
 * 一邊畫面的分析（統計量＋重抽變異數）。這一步最花時間；同一份素材換另一邊、或只動滑桿時都可以重用。
 * @param {Samples} s
 * @param {number} [B]  重抽次數
 * @param {number} [seed]
 * @returns {Analysis}
 */
export function analyzeSamples(s, B = 32, seed = 7) {
  return { stats: statsOf(s), vars: bootstrapVariance(s, B, seed) };
}

/**
 * 由兩邊的分析算出轉換參數。
 * @param {Analysis} ra  參考
 * @param {Analysis} ta  要對齊的
 * @param {{ shrink?: number, toneCap?: number, castCap?: number, satCap?: number }} [opts]
 *   shrink：收斂強度（0＝不收斂）；toneCap：每個錨點最多移動多少 L；castCap：每段色偏最多多長（Oklab a、b）；
 *   satCap：飽和比值的對數最多多少（0.15 ≈ ×0.86–1.16）
 * @returns {MatchParams}
 */
export function matchAnalyses(ra, ta, opts = {}) {
  const c = opts.shrink ?? SHRINK_C;
  const toneCap = opts.toneCap ?? TONE_CAP;
  const castCap = opts.castCap ?? CAST_CAP;
  const satCap = opts.satCap ?? SAT_CAP;
  const R = ra.stats;
  const T = ta.stats;
  const vr = ra.vars;
  const vt = ta.vars;

  // 明暗：每個錨點各自收斂
  const xt = T.tone;
  const toneW = [];
  const yr = R.tone.map((y, i) => {
    const d = y - xt[i];
    const w = c > 0 ? shrinkWeight(d * d, vr.tone[i] + vt.tone[i], c) : 1;
    toneW.push(w);
    return xt[i] + clamp(d * w, -toneCap, toneCap);
  });
  const tone = toneAnchors(xt, yr);

  // 色偏：每段各自收斂；重抽時常湊不到像素的段不調
  const castW = [];
  const castOffset = [0, 1, 2].map((k) => {
    const nr = R.neutrals[k];
    const nt = T.neutrals[k];
    if (!nr || !nt) {
      castW.push(0);
      return null;
    }
    const da = nr[0] - nt[0];
    const db = nr[1] - nt[1];
    let w = 1;
    if (c > 0) {
      if (vr.nullFrac[k] > 0.25 || vt.nullFrac[k] > 0.25) {
        castW.push(0);
        return null;
      }
      w = shrinkWeight(da * da + db * db, vr.neutral[k] + vt.neutral[k], c);
    }
    castW.push(w);
    const len = Math.hypot(da, db) * w;
    const capScale = len > castCap ? castCap / len : 1;
    return /** @type {[number, number]} */ ([da * w * capScale, db * w * capScale]);
  });

  // 飽和
  let sat = 1;
  let satW = 0;
  if (R.logC != null && T.logC != null) {
    const d = R.logC - T.logC;
    satW = c > 0 ? shrinkWeight(d * d, vr.logC + vt.logC, c) : 1;
    sat = clamp(Math.exp(clamp(d * satW, -satCap, satCap)), SAT_MIN, SAT_MAX);
  }

  return {
    tone,
    neutralTgt: fillNeutrals(T.neutrals),
    castOffset,
    sat,
    info: {
      satMeasured: R.logC != null && T.logC != null,
      toneWeights: toneW,
      castWeights: castW,
      satWeight: satW,
    },
  };
}

/**
 * 一塊框選範圍的代表色：L、a、b 各自的中位數。裁切像素（過曝、全黑）不到一半時排除它們。
 * @param {Samples} s
 * @returns {[number, number, number]}
 */
export function sampleMedian(s) {
  let use = [];
  for (let i = 0; i < s.n; i++) if (!s.clip[i]) use.push(i);
  if (use.length < s.n * 0.5) use = Array.from({ length: s.n }, (_, i) => i);
  const pick = (arr) => median(use.map((i) => arr[i]));
  return [pick(s.L), pick(s.a), pick(s.b)];
}

/**
 * 框選模式：每一對框代表「要對齊這塊，應該變成參考那塊的樣子」。
 * 只用每個框的中位數（比分位數尾端穩，框到一點點別的東西也不怕）：
 *   明暗：每一對給一個點（要對齊的 L → 參考的 L），單調插值連起來，範圍外往黑白收（斜率仍有上下限）
 *   色偏：每一對給一個 a、b 差，依它的亮度分配到暗部／中間調／亮部；沒有框落在的段，往所有框的平均靠
 *   飽和：框太少量不準，沿用整張畫面的估計（frame 參數；沒有就不調）
 * @param {Samples[]} refBoxes
 * @param {Samples[]} tgtBoxes  與 refBoxes 依序配對
 * @param {MatchParams | null} [frame]  整張畫面的估計，提供飽和與中性點
 * @returns {MatchParams | null}  沒有可用的框時回傳 null
 */
export function matchBoxPairs(refBoxes, tgtBoxes, frame = null) {
  const med3 = sampleMedian;
  const pts = [];
  const pairs = Math.min(refBoxes.length, tgtBoxes.length);
  for (let k = 0; k < pairs; k++) {
    if (refBoxes[k].n < 50 || tgtBoxes[k].n < 50) continue;
    const r = med3(refBoxes[k]);
    const t = med3(tgtBoxes[k]);
    pts.push({ tL: t[0], rL: r[0], da: r[1] - t[1], db: r[2] - t[2] });
  }
  if (!pts.length) return null;
  pts.sort((p, q) => p.tL - q.tL);
  const tone = toneAnchors(
    pts.map((p) => p.tL),
    pts.map((p) => p.rL),
  );
  const gA = pts.reduce((s, p) => s + p.da, 0) / pts.length;
  const gB = pts.reduce((s, p) => s + p.db, 0) / pts.length;
  const w = [0, 0, 0];
  const castOffset = [0, 1, 2].map((k) => {
    let ws = 0;
    let sa = 0;
    let sb = 0;
    for (const p of pts) {
      bandWeights(p.tL, w);
      ws += w[k];
      sa += w[k] * p.da;
      sb += w[k] * p.db;
    }
    const prior = 0.25; // 沒有框的段往平均靠
    return /** @type {[number, number]} */ ([(sa + prior * gA) / (ws + prior), (sb + prior * gB) / (ws + prior)]);
  });
  return {
    tone,
    neutralTgt: frame ? frame.neutralTgt : [[0, 0], [0, 0], [0, 0]],
    castOffset,
    sat: frame ? frame.sat : 1,
    info: { boxPairs: pts.length, satWeight: frame ? frame.info.satWeight : 0 },
  };
}

/* ── 套用 ─────────────────────────────────────────────── */

/**
 * @typedef {{ total?: number, tone?: number, cast?: number, sat?: number }} Strength  0–1，預設全部 1
 */

/**
 * 依參數與強度做出 Oklab → Oklab 的轉換。
 * @param {MatchParams} p
 * @param {Strength} [strength]
 * @returns {(L: number, a: number, b: number, out: number[]) => void}
 */
export function makeTransform(p, strength = {}) {
  const total = strength.total ?? 1;
  const sTone = total * (strength.tone ?? 1);
  const sCast = total * (strength.cast ?? 1);
  const sSat = total * (strength.sat ?? 1);
  const { xs, ys } = p.tone;
  const ms = pchipSlopes(xs, ys);
  const offs = p.castOffset.map((o) => (o ? [o[0] * sCast, o[1] * sCast] : [0, 0]));
  const k = 1 + (p.sat - 1) * sSat;
  const w = [0, 0, 0];
  const n0 = [0, 0];
  const off = [0, 0];
  return (L, a, b, out) => {
    bandWeights(L, w);
    mix3(w, p.neutralTgt, n0);
    mix3(w, offs, off);
    out[0] = L + sTone * (pchipEval(xs, ys, ms, L) - L);
    out[1] = n0[0] + off[0] + (a - n0[0]) * k;
    out[2] = n0[1] + off[1] + (b - n0[1]) * k;
  };
}

/** Oklab → code value；超出色域時保留 L 與色相、只降彩度（二分搜尋） */
function oklabToCode(L, a, b, out) {
  const Lc = clamp(L, 0, 1);
  const lin = [0, 0, 0];
  const inGamut = (t) => {
    oklabToLinear(Lc, a * t, b * t, lin);
    return lin[0] >= -1e-7 && lin[0] <= 1 + 1e-7 && lin[1] >= -1e-7 && lin[1] <= 1 + 1e-7 && lin[2] >= -1e-7 && lin[2] <= 1 + 1e-7;
  };
  let t = 1;
  if (!inGamut(1)) {
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(mid)) lo = mid;
      else hi = mid;
    }
    t = lo;
    inGamut(t);
  }
  out[0] = linearToSrgb(clamp(lin[0], 0, 1));
  out[1] = linearToSrgb(clamp(lin[1], 0, 1));
  out[2] = linearToSrgb(clamp(lin[2], 0, 1));
}

/**
 * 把轉換烘焙成 3D LUT。排列與 .cube 相同：紅色變化最快，其次綠、藍。
 * @param {(L: number, a: number, b: number, out: number[]) => void} transform
 * @param {number} [N]
 * @returns {Float32Array} 長度 N³×3，code value 0–1
 */
export function bakeLut(transform, N = LUT_SIZE) {
  const lut = new Float32Array(N * N * N * 3);
  const lab = [0, 0, 0];
  const t = [0, 0, 0];
  const rgb = [0, 0, 0];
  let o = 0;
  for (let bi = 0; bi < N; bi++) {
    for (let gi = 0; gi < N; gi++) {
      for (let ri = 0; ri < N; ri++) {
        linearToOklab(srgbToLinear(ri / (N - 1)), srgbToLinear(gi / (N - 1)), srgbToLinear(bi / (N - 1)), lab);
        transform(lab[0], lab[1], lab[2], t);
        oklabToCode(t[0], t[1], t[2], rgb);
        lut[o++] = rgb[0];
        lut[o++] = rgb[1];
        lut[o++] = rgb[2];
      }
    }
  }
  return lut;
}

/** 單一顏色經過轉換（不經 LUT），code value 0–1 進出；測試 LUT 離散誤差用 */
export function applyDirect(transform, r, g, b, out) {
  const lab = [0, 0, 0];
  const t = [0, 0, 0];
  linearToOklab(srgbToLinear(r), srgbToLinear(g), srgbToLinear(b), lab);
  transform(lab[0], lab[1], lab[2], t);
  oklabToCode(t[0], t[1], t[2], out);
}

/**
 * 四面體內插（tetrahedral）查 LUT，code value 0–1 進出。
 * @param {Float32Array} lut
 * @param {number} N
 */
export function lutLookup(lut, N, r, g, b, out) {
  const fr = clamp(r, 0, 1) * (N - 1);
  const fg = clamp(g, 0, 1) * (N - 1);
  const fb = clamp(b, 0, 1) * (N - 1);
  const i = Math.min(N - 2, Math.floor(fr));
  const j = Math.min(N - 2, Math.floor(fg));
  const k = Math.min(N - 2, Math.floor(fb));
  const dr = fr - i;
  const dg = fg - j;
  const db = fb - k;
  const N2 = N * N;
  const base = (i + j * N + k * N2) * 3;
  const sR = 3;
  const sG = N * 3;
  const sB = N2 * 3;
  const c000 = base;
  const c111 = base + sR + sG + sB;
  let w0, w1, w2, w3, c1, c2;
  if (dr > dg) {
    if (dg > db) {
      w0 = 1 - dr; w1 = dr - dg; w2 = dg - db; w3 = db; c1 = base + sR; c2 = base + sR + sG;
    } else if (dr > db) {
      w0 = 1 - dr; w1 = dr - db; w2 = db - dg; w3 = dg; c1 = base + sR; c2 = base + sR + sB;
    } else {
      w0 = 1 - db; w1 = db - dr; w2 = dr - dg; w3 = dg; c1 = base + sB; c2 = base + sR + sB;
    }
  } else if (db > dg) {
    w0 = 1 - db; w1 = db - dg; w2 = dg - dr; w3 = dr; c1 = base + sB; c2 = base + sG + sB;
  } else if (db > dr) {
    w0 = 1 - dg; w1 = dg - db; w2 = db - dr; w3 = dr; c1 = base + sG; c2 = base + sG + sB;
  } else {
    w0 = 1 - dg; w1 = dg - dr; w2 = dr - db; w3 = db; c1 = base + sG; c2 = base + sR + sG;
  }
  for (let c = 0; c < 3; c++) out[c] = w0 * lut[c000 + c] + w1 * lut[c1 + c] + w2 * lut[c2 + c] + w3 * lut[c111 + c];
}

/**
 * 把 LUT 套在 8-bit 像素上，回傳新陣列（保留 alpha）。
 * @param {ArrayLike<number>} data
 * @param {3 | 4} channels
 * @param {Float32Array} lut
 * @param {number} N
 */
export function applyLutToPixels(data, channels, lut, N) {
  const out = new Uint8ClampedArray(data.length);
  const o = [0, 0, 0];
  for (let i = 0; i < data.length; i += channels) {
    lutLookup(lut, N, data[i] / 255, data[i + 1] / 255, data[i + 2] / 255, o);
    out[i] = Math.round(o[0] * 255);
    out[i + 1] = Math.round(o[1] * 255);
    out[i + 2] = Math.round(o[2] * 255);
    if (channels === 4) out[i + 3] = data[i + 3];
  }
  return out;
}

/* ── .cube ────────────────────────────────────────────── */

/**
 * @param {Float32Array} lut
 * @param {number} N
 * @param {string} [title]  只留 ASCII 可見字元，避免剪輯軟體讀檔失敗
 */
export function toCube(lut, N, title = 'Color match') {
  const safe = title.replace(/[^\x20-\x7e]/g, '').replace(/"/g, "'").slice(0, 80) || 'Color match';
  const lines = [`TITLE "${safe}"`, `LUT_3D_SIZE ${N}`, 'DOMAIN_MIN 0.0 0.0 0.0', 'DOMAIN_MAX 1.0 1.0 1.0'];
  for (let i = 0; i < lut.length; i += 3) {
    lines.push(`${lut[i].toFixed(6)} ${lut[i + 1].toFixed(6)} ${lut[i + 2].toFixed(6)}`);
  }
  return lines.join('\n') + '\n';
}

/** 讀 .cube（只支援 3D、domain 0–1），測試與日後「載入既有 LUT」用 */
export function parseCube(text) {
  let N = 0;
  const vals = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    if (line.startsWith('LUT_3D_SIZE')) N = parseInt(line.split(/\s+/)[1], 10);
    else if (/^[A-Z_]/.test(line)) continue;
    else {
      const p = line.split(/\s+/).map(Number);
      if (p.length === 3 && p.every(Number.isFinite)) vals.push(p[0], p[1], p[2]);
    }
  }
  if (!N || vals.length !== N * N * N * 3) throw new Error('不是有效的 3D .cube');
  return { N, lut: Float32Array.from(vals) };
}

/* ── 摘要（頁面的白話說明讀這裡的數字） ────────────────────── */

/**
 * @param {MatchParams} p
 * @returns {{ toneMid: number, toneContrast: number, toneBlack: number, cast: Array<{ da: number, db: number } | null>, sat: number }}
 *   toneMid：中間調 L 的變化（×100）；toneContrast：p5–p95 範圍的比值；toneBlack：p1 的變化（×100）；
 *   cast：三段的 a、b 偏移（×100，b 正＝偏黃／暖、負＝偏藍／冷；a 正＝偏洋紅、負＝偏綠）；sat：飽和比值
 */
export function describeMatch(p) {
  const { xs, ys } = p.tone;
  const ms = pchipSlopes(xs, ys);
  const f = (x) => pchipEval(xs, ys, ms, x);
  return {
    toneMid: (f(0.6) - 0.6) * 100,
    toneContrast: (f(0.84) - f(0.32)) / (0.84 - 0.32),
    toneBlack: (f(0.2) - 0.2) * 100,
    cast: p.castOffset.map((o) => (o ? { da: o[0] * 100, db: o[1] * 100 } : null)),
    sat: p.sat,
  };
}
