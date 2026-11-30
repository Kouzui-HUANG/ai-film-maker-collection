/**
 * matcher.js — 色彩對齊的工作狀態：兩邊的素材、分析快取、框選、強度 → 參數、LUT、預覽
 *
 * 純邏輯，沒有 DOM、沒有網路：colormatch.worker.js 包一層訊息收發，Node 的測試直接呼叫（checksum 對照用）。
 *
 * 一邊（ref＝參考、tgt＝要對齊的）有兩種畫面：
 *   frames：整支取樣的 12 格（長邊 ANALYSIS_SIDE），整張畫面模式用；圖片只有 1 格
 *   current：目前選的那一格（長邊 960），框選與預覽用
 * 分析（重抽變異數）最花時間，各自快取；拉強度滑桿只重做「參數 → LUT → 套到預覽」。
 * 框選：畫框的當下就用那一格取樣並快取（addBox），之後拉時間軸換格不會改變框到的內容。
 */
import {
  LUT_SIZE,
  analyzeSamples,
  applyLutToPixels,
  bakeLut,
  describeMatch,
  linearToSrgb,
  lutLookup,
  makeTransform,
  matchAnalyses,
  matchBoxPairs,
  mergeSamples,
  oklabToLinear,
  sampleMedian,
  samplePixels,
} from './color-core.js';

/** 整支取樣：每一格縮到這個長邊（P0 的校準就是用 512） */
export const ANALYSIS_SIDE = 512;
/** 整支取樣的格數 */
export const FRAMES_ALL = 12;
/** 預覽縮圖：從整支取樣的 12 格裡隔一格取一格 */
export const THUMB_EVERY = 2;
/** 整支取樣時每一格最多取多少像素：12 格合起來和 P0 校準時的單張差不多 */
const PER_FRAME_SAMPLES = 15000;
/** 每格切成 4×4 個區塊（color-core 的 GRID） */
const BLOCKS = 16;

/**
 * @typedef {{ width: number, height: number, data: Uint8ClampedArray }} Frame  RGBA
 * @typedef {{ x0: number, y0: number, x1: number, y1: number, id?: number }} Box  id：addBox 時給的編號
 * @typedef {{ ref: Box | null, tgt: Box | null }} Pair
 * @typedef {{ total?: number, tone?: number, cast?: number, sat?: number }} Strength
 */

function emptySide() {
  return { frames: /** @type {Frame[]} */ ([]), current: /** @type {Frame | null} */ (null), all: null, cur: null };
}

/** Oklab → 8-bit code value（只給色塊樣本用，超出色域就截掉） */
function labToRgb8(lab) {
  const lin = [0, 0, 0];
  oklabToLinear(lab[0], lab[1], lab[2], lin);
  return lin.map((v) => Math.round(Math.min(1, Math.max(0, linearToSrgb(Math.min(1, Math.max(0, v))))) * 255));
}

export function createMatcher() {
  const sides = { ref: emptySide(), tgt: emptySide() };
  /** `${side}:${id}` → 畫框當下那一格的取樣 */
  const boxCache = new Map();
  const dropBoxes = (side) => {
    for (const k of [...boxCache.keys()]) if (k.startsWith(side + ':')) boxCache.delete(k);
  };
  const boxSamples = (side, box) => {
    const hit = box.id != null ? boxCache.get(`${side}:${box.id}`) : null;
    if (hit) return hit;
    const f = sides[side].current;
    return samplePixels(f.data, f.width, f.height, { boxes: [box] });
  };

  function analysis(side, mode) {
    const s = sides[side];
    if (mode === 'current' || s.frames.length <= 1) {
      const f = s.current ?? s.frames[0];
      if (!f) return null;
      if (!s.cur) s.cur = analyzeSamples(samplePixels(f.data, f.width, f.height), 32, side === 'ref' ? 7 : 11);
      return s.cur;
    }
    if (!s.all) {
      const merged = mergeSamples(s.frames.map((f) => samplePixels(f.data, f.width, f.height, { maxSamples: PER_FRAME_SAMPLES })));
      // 同一支片段的各格來自同一個場景，同一個位置的內容高度相關：重抽時把各格的同一格位置當成同一個區塊，
      // 估出來的雜訊才和 P0 校準（單張畫面、16 個區塊）一致，不會因為格數多就收斂得太少
      for (let i = 0; i < merged.n; i++) merged.blk[i] %= BLOCKS;
      s.all = analyzeSamples(merged, 32, side === 'ref' ? 7 : 11);
    }
    return s.all;
  }

  return {
    /** 換素材：整支取樣的格（圖片傳一格）與目前這一格 */
    setSource(side, frames, current) {
      dropBoxes(side);
      sides[side] = emptySide();
      sides[side].frames = frames;
      sides[side].current = current ?? frames[0] ?? null;
    },
    /** 只換目前這一格（拉時間軸） */
    setCurrent(side, frame) {
      sides[side].current = frame;
      sides[side].cur = null;
    },
    clear(side) {
      dropBoxes(side);
      sides[side] = emptySide();
    },
    /** 畫了一個框：用目前這一格取樣、快取起來 */
    addBox(side, id, box) {
      const f = sides[side].current;
      if (!f) throw new Error('這一邊還沒有素材');
      boxCache.set(`${side}:${id}`, samplePixels(f.data, f.width, f.height, { boxes: [box] }));
    },
    removeBox(side, id) {
      boxCache.delete(`${side}:${id}`);
    },
    has(side) {
      return !!sides[side].current;
    },

    /**
     * @param {{ mode?: 'all' | 'current', pairs?: Pair[], strength?: Strength, thumbs?: boolean }} opts
     *   mode：整張畫面模式用整支取樣（all）還是只用目前這一格（current）
     */
    match(opts = {}) {
      const mode = opts.mode ?? 'all';
      const st = { total: 1, tone: 1, cast: 1, sat: 1, ...opts.strength };
      const ra = analysis('ref', mode);
      const ta = analysis('tgt', mode);
      if (!ra || !ta) throw new Error('兩邊都要有素材');
      const frameParams = matchAnalyses(ra, ta);

      // 框選：兩邊都框了的才算一對
      const ref = sides.ref.current;
      const tgt = sides.tgt.current;
      const pairs = (opts.pairs ?? []).map((p, i) => ({ ...p, no: i + 1 })).filter((p) => p.ref && p.tgt);
      const refS = pairs.map((p) => boxSamples('ref', p.ref));
      const tgtS = pairs.map((p) => boxSamples('tgt', p.tgt));
      const boxParams = pairs.length ? matchBoxPairs(refS, tgtS, frameParams) : null;
      const params = boxParams ?? frameParams;

      const transform = makeTransform(params, st);
      const lut = bakeLut(transform, LUT_SIZE);
      const preview = new Uint8ClampedArray(applyLutToPixels(tgt.data, 4, lut, LUT_SIZE));
      const thumbs = opts.thumbs
        ? sides.tgt.frames
            .filter((_, i) => i % THUMB_EVERY === 1 || sides.tgt.frames.length === 1)
            .map((f) => ({ width: f.width, height: f.height, data: new Uint8ClampedArray(applyLutToPixels(f.data, 4, lut, LUT_SIZE)) }))
        : [];

      // 每一對的代表色：參考、要對齊的、套用後
      const out = [0, 0, 0];
      const swatches = pairs.map((p, k) => {
        const r = labToRgb8(sampleMedian(refS[k]));
        const t = labToRgb8(sampleMedian(tgtS[k]));
        lutLookup(lut, LUT_SIZE, t[0] / 255, t[1] / 255, t[2] / 255, out);
        const a = out.map((v) => Math.round(v * 255));
        return { no: p.no, ref: r, tgt: t, after: a, usable: refS[k].n >= 50 && tgtS[k].n >= 50 };
      });

      // 白話摘要：照強度縮放（makeTransform 是往「不調整」線性內插，所以這些量也是線性的）
      const d = describeMatch(params);
      const sTone = st.total * st.tone;
      const sCast = st.total * st.cast;
      const sSat = st.total * st.sat;
      const summary = {
        toneMid: d.toneMid * sTone,
        toneContrast: 1 + (d.toneContrast - 1) * sTone,
        toneBlack: d.toneBlack * sTone,
        cast: d.cast.map((c) => (c ? { da: c.da * sCast, db: c.db * sCast } : null)),
        sat: 1 + (d.sat - 1) * sSat,
      };
      return {
        basis: boxParams ? 'boxes' : 'frame',
        boxPairs: boxParams ? boxParams.info.boxPairs : 0,
        mode: sides.ref.frames.length > 1 || sides.tgt.frames.length > 1 ? mode : 'current',
        summary,
        swatches,
        lut,
        preview: { width: tgt.width, height: tgt.height, data: preview },
        thumbs,
      };
    },
  };
}

/** LUT 的簡單 checksum（瀏覽器與 Node 對照用）：所有值 ×1e6 取整後的 FNV-1a */
export function lutChecksum(lut) {
  let h = 0x811c9dc5;
  for (let i = 0; i < lut.length; i++) {
    const v = Math.round(lut[i] * 1e6);
    h ^= v & 0xff; h = Math.imul(h, 0x01000193);
    h ^= (v >>> 8) & 0xff; h = Math.imul(h, 0x01000193);
    h ^= (v >>> 16) & 0xff; h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}
