/**
 * app.ts — /resource/ai-video-color-match/ 的互動：放素材、選格、框選、原始／套用後與參考分割對照、微調、下載 .cube 或套用好的影片／圖片
 *
 * 隱私：影片與圖片只在這個分頁裡。讀檔在 decode.ts（mp4box＋WebCodecs，或 <video> 退路），計算在
 * colormatch.worker.js，下載是本機 blob 網址；整條路上沒有 fetch、XHR、sendBeacon，也不送任何工具操作給 GA。
 * worker 在頁面載入時就建立；mp4box 在第一次放影片時才載入、輸出影片的程式（export.ts＋Mediabunny）在按下「下載套用好的影片」時才載入
 * （都是動態 import，打包在站內）。輸出影片只開電腦版 Chrome／Edge、30 秒以內（export-support.ts）。
 *
 * DOM 契約見頁面上的 data-cm-* 屬性；根元素的 data-state 是 empty / partial（只有一邊）/ ready（已算出 LUT）。
 * 框選：pairs[k] 是第 k+1 對，ref／tgt 各一個框（座標是 0–1 的比例），兩邊都框了才算數。
 * 框畫好時就通知 worker 用那一格取樣並快取（type: 'box'），之後拉時間軸換格不會改變框到的內容；
 * 框不在目前這一格時畫成半透明虛線，清單註明它在哪個時間點。
 */
import { DecodeError, openSource, sampleTimes, type Picture, type Source } from './decode';
import { LUT_SIZE, toCube } from './color-core.js';
import { ANALYSIS_SIDE, FRAMES_ALL, THUMB_EVERY } from './matcher.js';
import { pickBitrate, videoExportSupport, type ExportSupport } from './export-support';

export const MAX_PAIRS = 3;
/** 目前這一格（框選與預覽）的長邊 */
export const CURRENT_SIDE = 960;
export const DEFAULTS = { total: 100, tone: 100, cast: 100, sat: 100 } as const;

type Side = 'ref' | 'tgt';
type View = 'orig' | 'after';
type Box = { x0: number; y0: number; x1: number; y1: number; id: number; idx: number; far?: boolean };
type Pair = { ref: Box | null; tgt: Box | null };
type Key = keyof typeof DEFAULTS;
type Swatch = { no: number; ref: number[]; tgt: number[]; after: number[]; usable: boolean };
type Summary = {
  toneMid: number;
  toneContrast: number;
  toneBlack: number;
  cast: Array<{ da: number; db: number } | null>;
  sat: number;
};
type Result = {
  basis: 'boxes' | 'frame';
  boxPairs: number;
  mode: 'all' | 'current';
  summary: Summary;
  swatches: Swatch[];
  checksum: string;
  lut: ArrayBuffer;
  preview: { width: number; height: number; buffer: ArrayBuffer };
  thumbs: Array<{ width: number; height: number; buffer: ArrayBuffer }>;
};
type Reply = { id: number; ok: boolean; ms?: number; result?: Result; error?: string };

const SIDE_LABEL: Record<Side, string> = { ref: 'A（參考）', tgt: 'B（要對齊的）' };

/*
 * 一邊是圖片、一邊是影片（例如圖生影片：參考是輸入圖，要對齊的是生成的影片）：
 * 影片裡和圖片最像的那一格，才是兩邊「同一刻」。框選要在那一格框，否則會把鏡頭裡的動作、光線變化
 * （轉頭、走近窗邊）當成色差，整支調錯方向（2026-12-01 使用者實測 Kling 圖生影片時遇到）。
 * 比法：兩邊縮成 48×27 格的 RGB 平均，距離＝各格 RGB 差的平均 /255。實測同一來源的第一格約 0.01，
 * 鏡頭裡人在動時一路升到 0.04～0.37，完全不同的場景約 0.3。
 */
const GRID_W = 48;
const GRID_H = 27;
/** 最像的那一格低於這個距離，才當成同一個畫面（會自動跳過去、框錯格時提醒） */
const SAME_SCENE = 0.12;
/** 框所在那一格比最像的那一格多出這麼多，就提醒 */
const FAR_MARGIN = 0.05;
type Anchor = { side: Side; idx: number; dist: number; grid: Float32Array; key: string };

function gridOf(p: { width: number; height: number; data: Uint8ClampedArray }): Float32Array {
  const sum = new Float32Array(GRID_W * GRID_H * 3);
  const cnt = new Float32Array(GRID_W * GRID_H);
  for (let y = 0; y < p.height; y++) {
    const gy = Math.floor((y * GRID_H) / p.height);
    for (let x = 0; x < p.width; x++) {
      const g = gy * GRID_W + Math.floor((x * GRID_W) / p.width);
      const i = (y * p.width + x) * 4;
      sum[g * 3] += p.data[i];
      sum[g * 3 + 1] += p.data[i + 1];
      sum[g * 3 + 2] += p.data[i + 2];
      cnt[g]++;
    }
  }
  for (let g = 0; g < cnt.length; g++) for (let c = 0; c < 3; c++) sum[g * 3 + c] /= cnt[g] || 1;
  return sum;
}
function gridDist(a: Float32Array, b: Float32Array): number {
  let d = 0;
  for (let g = 0; g < GRID_W * GRID_H; g++) {
    const r = a[g * 3] - b[g * 3], gg = a[g * 3 + 1] - b[g * 3 + 1], bb = a[g * 3 + 2] - b[g * 3 + 2];
    d += Math.sqrt(r * r + gg * gg + bb * bb);
  }
  return d / (GRID_W * GRID_H) / 255;
}
const BAND = ['暗部', '中間調', '亮部'];

/* ── worker：整個分頁一個，載入頁面就建立 ─────────────────── */
class MatchWorker {
  private worker: Worker;
  private seq = 0;
  private waiting = new Map<number, { resolve: (r: Reply) => void; reject: (e: Error) => void }>();

  constructor() {
    this.worker = new Worker(new URL('./colormatch.worker.js', import.meta.url), { type: 'module' });
    this.worker.onmessage = (e: MessageEvent<Reply>) => {
      const job = this.waiting.get(e.data.id);
      if (!job) return;
      this.waiting.delete(e.data.id);
      if (e.data.ok) job.resolve(e.data);
      else job.reject(new Error(e.data.error || '計算失敗'));
    };
    this.worker.onerror = (e) => {
      e.preventDefault();
      const err = new Error('背景計算停掉了（多半是記憶體不夠），請重新整理網頁再試');
      for (const job of this.waiting.values()) job.reject(err);
      this.waiting.clear();
    };
  }

  call(msg: Record<string, unknown>, transfer: Transferable[] = []): Promise<Reply> {
    const id = ++this.seq;
    return new Promise((resolve, reject) => {
      this.waiting.set(id, { resolve, reject });
      this.worker.postMessage({ ...msg, id }, transfer);
    });
  }
}

interface Slot {
  src: Source | null;
  /** 原始檔（輸出套用好的影片時要整支重讀） */
  file: File | null;
  name: string;
  current: Picture | null;
  times: number[];      // 整支取樣的時間點（影片）
  frames: number;       // 時間軸的格數
  fps: number;
  idx: number;          // 目前這一格
  userMoved: boolean;   // 使用者自己拉過時間軸或點過縮圖（自動對到最像的那一格就不再動它）
  loading: boolean;
  gen: number;
}

const emptySlot = (): Slot => ({ src: null, file: null, name: '', current: null, times: [], frames: 1, fps: 0, idx: 0, userMoved: false, loading: false, gen: 0 });

export function setupColorMatch(root: HTMLElement) {
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const $$ = <T extends Element = HTMLElement>(sel: string) => [...root.querySelectorAll<T>(sel)];

  let worker: MatchWorker;
  try {
    worker = new MatchWorker();
  } catch {
    root.dataset.state = 'unsupported';
    return;
  }

  const fileInput = $<HTMLInputElement>('[data-cm-file]');
  const status = $('[data-cm-status]');
  const errorBox = $('[data-cm-error]');
  const live = $('[data-cm-live]');
  const ranges = Object.fromEntries(
    (Object.keys(DEFAULTS) as Key[]).map((k) => [k, $<HTMLInputElement>(`[data-cm-strength="${k}"]`)]),
  ) as Record<Key, HTMLInputElement>;
  const currentOnly = $<HTMLInputElement>('[data-cm-current-only]');
  const downloadBtn = $<HTMLButtonElement>('[data-cm-download]');
  const exportBtn = $<HTMLButtonElement>('[data-cm-export]');
  const exportNote = $('[data-cm-export-note]');
  const exportProgress = $('[data-cm-export-progress]');
  const exportBar = $('[data-cm-export-bar]');
  const exportText = $('[data-cm-export-text]');
  const exportCancel = $<HTMLButtonElement>('[data-cm-export-cancel]');
  const resetBtn = $<HTMLButtonElement>('[data-cm-reset]');
  const clearBoxesBtn = $<HTMLButtonElement>('[data-cm-clear-boxes]');
  const el = (side: Side) => ({
    slot: $(`[data-cm-slot="${side}"]`),
    wrap: $(`[data-cm-wrap="${side}"]`),
    viewer: $(`[data-cm-viewer="${side}"]`),
    canvas: $<HTMLCanvasElement>(`[data-cm-canvas="${side}-orig"]`),
    boxes: $(`[data-cm-boxes="${side}"]`),
    name: $(`[data-cm-name="${side}"]`),
    meta: $(`[data-cm-meta="${side}"]`),
    warn: $(`[data-cm-warn="${side}"]`),
    timebar: $(`[data-cm-timebar="${side}"]`),
    time: $<HTMLInputElement>(`[data-cm-time="${side}"]`),
    timeText: $(`[data-cm-time-text="${side}"]`),
    busyText: $(`[data-cm-busy-text="${side}"]`),
    anchor: $(`[data-cm-anchor="${side}"]`),
    anchorText: $(`[data-cm-anchor-text="${side}"]`),
    anchorJump: $<HTMLButtonElement>(`[data-cm-anchor-jump="${side}"]`),
  });
  const E = { ref: el('ref'), tgt: el('tgt') };
  const afterCanvas = $<HTMLCanvasElement>('[data-cm-canvas="tgt-after"]');
  const refCanvas = $<HTMLCanvasElement>('[data-cm-canvas="tgt-ref"]');
  const splitEl = $('[data-cm-split]');
  const splitRight = $('[data-cm-split-right]');
  const compareBtn = $<HTMLButtonElement>('[data-cm-compare]');
  const compareNote = $('[data-cm-compare-note]');

  const st = {
    slots: { ref: emptySlot(), tgt: emptySlot() } as Record<Side, Slot>,
    pairs: [] as Pair[],
    selected: null as { side: Side; k: number } | null,
    view: 'after' as View,
    /** 和參考分割對照：分割線左邊蓋上 A（參考），右邊是 B（原始或套用後） */
    compare: false,
    split: 0.5,
    result: null as Result | null,
    lut: null as Float32Array | null,
    previewKey: '',    // 預覽對應的 tgt 那一格；格換了就先不顯示套用後
    running: false,
    pending: false,
    pickSide: 'ref' as Side,
    version: 0,
    boxSeq: 0,
    /** 要對齊的那支能不能直接輸出（null：還在檢查） */
    exportSupport: null as ExportSupport | null,
    /** 輸出中：按「取消」時 abort */
    exporting: null as AbortController | null,
    /** 一邊是圖片、一邊是影片時：影片裡和圖片最像的那一格 */
    anchor: null as Anchor | null,
  };

  /* ── 小工具 ─────────────────────────────────────────── */
  const fmtNum = (n: number) => n.toLocaleString('zh-TW');
  const fmtTime = (t: number) => {
    const m = Math.floor(t / 60);
    const s = t - m * 60;
    return `${String(m).padStart(2, '0')}:${s.toFixed(2).padStart(5, '0')}`;
  };
  const loaded = (side: Side) => !!st.slots[side].current;
  const both = () => loaded('ref') && loaded('tgt');
  const isVideo = (side: Side) => st.slots[side].src?.info.kind === 'video';
  const strength = () =>
    Object.fromEntries((Object.keys(DEFAULTS) as Key[]).map((k) => [k, Number(ranges[k].value) / 100])) as Record<Key, number>;
  const completePairs = () => st.pairs.filter((p) => p.ref && p.tgt).length;

  function say(text: string) {
    status.textContent = text;
    live.textContent = text;
  }
  function showError(text: string) {
    errorBox.textContent = text;
    errorBox.hidden = !text;
  }
  function setState() {
    root.dataset.state = st.result && both() ? 'ready' : loaded('ref') || loaded('tgt') ? 'partial' : 'empty';
    for (const side of ['ref', 'tgt'] as Side[]) {
      E[side].slot.toggleAttribute('data-loaded', loaded(side));
      E[side].slot.toggleAttribute('data-busy', st.slots[side].loading);
    }
    syncControls();
  }

  /* ── 控制項狀態 ─────────────────────────────────────── */
  function syncControls() {
    const ready = !!st.result && both();
    for (const k of Object.keys(DEFAULTS) as Key[]) {
      const r = ranges[k];
      r.disabled = !ready;
      $(`[data-cm-out="${k}"]`).textContent = `${r.value}%`;
      r.style.setProperty('--fill', `${r.value}%`);
      r.setAttribute('aria-valuetext', `${r.value}%`);
    }
    const anyVideo = isVideo('ref') || isVideo('tgt');
    currentOnly.disabled = !ready || !anyVideo;
    resetBtn.disabled = !ready;
    downloadBtn.disabled = !ready || !st.lut;
    syncExport(ready);
    clearBoxesBtn.disabled = !st.pairs.length;
    $('[data-cm-remind]').hidden = !ready || completePairs() > 0;
    for (const b of $$<HTMLButtonElement>('[data-cm-view]')) {
      const v = b.dataset.cmView as View;
      b.disabled = !loaded('tgt') || (v !== 'orig' && !ready);
      b.setAttribute('aria-pressed', String(v === effectiveView()));
    }
    compareBtn.disabled = !both();
    compareBtn.setAttribute('aria-pressed', String(comparing()));
    // 下一個該框哪一邊
    const open = st.pairs.find((p) => !p.ref || !p.tgt);
    const next: Side | null = open ? (open.ref ? 'tgt' : 'ref') : null;
    for (const side of ['ref', 'tgt'] as Side[]) E[side].slot.toggleAttribute('data-next', !!next && next === side && loaded(side));
  }

  /* ── 版面：畫面縮放到欄寬與視窗高度之內 ───────────────── */
  function fit(side: Side) {
    const p = st.slots[side].current;
    if (!p) return;
    const box = E[side].viewer.clientWidth;
    const maxH = Math.max(220, Math.min(window.innerHeight * 0.6, 560));
    const s = Math.min(box / p.width, maxH / p.height);
    E[side].wrap.style.width = `${Math.round(p.width * s)}px`;
    E[side].wrap.style.height = `${Math.round(p.height * s)}px`;
  }

  function drawPicture(c: HTMLCanvasElement, p: { width: number; height: number; data: Uint8ClampedArray }) {
    if (c.width !== p.width || c.height !== p.height) {
      c.width = p.width;
      c.height = p.height;
    }
    c.getContext('2d')!.putImageData(new ImageData(p.data, p.width, p.height), 0, 0);
  }

  /* ── 要對齊的那一邊：原始／套用後，可以和參考分割對照 ─────────────── */
  const previewReady = () => !!st.result && st.previewKey === `${st.slots.tgt.gen}:${st.slots.tgt.idx}`;
  const effectiveView = (): View => (previewReady() ? st.view : 'orig');
  const comparing = () => st.compare && both();

  // 參考（A）目前這一格畫進 B 的畫面大小（等比例放大到蓋滿、置中裁切）；A 或 B 的格換了才重畫
  let refDrawn: { pic: Picture | null; w: number; h: number } = { pic: null, w: 0, h: 0 };
  function drawRefLayer() {
    const a = st.slots.ref.current;
    const b = st.slots.tgt.current;
    if (!a || !b) return;
    if (refDrawn.pic === a && refDrawn.w === b.width && refDrawn.h === b.height) return;
    const tmp = document.createElement('canvas');
    tmp.width = a.width;
    tmp.height = a.height;
    tmp.getContext('2d')!.putImageData(new ImageData(a.data, a.width, a.height), 0, 0);
    refCanvas.width = b.width;
    refCanvas.height = b.height;
    const s = Math.max(b.width / a.width, b.height / a.height);
    const w = a.width * s;
    const h = a.height * s;
    const ctx = refCanvas.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(tmp, (b.width - w) / 2, (b.height - h) / 2, w, h);
    refDrawn = { pic: a, w: b.width, h: b.height };
  }

  function showView() {
    const v = effectiveView();
    const cmp = comparing();
    afterCanvas.hidden = v === 'orig';
    afterCanvas.style.clipPath = '';
    if (cmp) drawRefLayer();
    refCanvas.hidden = !cmp;
    refCanvas.style.clipPath = cmp ? `inset(0 ${(1 - st.split) * 100}% 0 0)` : '';
    splitEl.hidden = !cmp;
    splitEl.style.setProperty('--split', `${st.split * 100}%`);
    splitRight.textContent = v === 'orig' ? 'B 原始' : 'B 套用後';
    compareNote.hidden = !cmp;
    E.tgt.slot.toggleAttribute('data-compare', cmp);
    syncControls();
  }

  /* ── 白話摘要 ───────────────────────────────────────── */
  function castWords(c: { da: number; db: number } | null) {
    if (!c) return '這一段的像素太少，不調';
    const m = Math.hypot(c.da, c.db);
    if (m < 0.6) return '幾乎不動';
    const parts: string[] = [];
    if (Math.abs(c.db) >= 0.4 * m) parts.push(c.db > 0 ? '往暖（黃）拉' : '往冷（藍）拉');
    if (Math.abs(c.da) >= 0.4 * m) parts.push(c.da > 0 ? (parts.length ? '帶一點洋紅' : '往洋紅拉') : parts.length ? '帶一點綠' : '往綠拉');
    return `${parts.join('、')}（幅度 ${m.toFixed(1)}）`;
  }
  function summaryLines(s: Summary) {
    const tone: string[] = [];
    if (Math.abs(s.toneMid) >= 0.5) tone.push(`中間調${s.toneMid > 0 ? '提亮' : '壓暗'} ${Math.abs(s.toneMid).toFixed(1)}%`);
    if (Math.abs(s.toneBlack) >= 0.5 && Math.sign(s.toneBlack) !== Math.sign(s.toneMid)) {
      tone.push(`暗部${s.toneBlack > 0 ? '提亮' : '壓暗'} ${Math.abs(s.toneBlack).toFixed(1)}%`);
    }
    const ct = Math.round((s.toneContrast - 1) * 100);
    if (Math.abs(ct) >= 2) tone.push(`對比 ${ct > 0 ? '+' : '−'}${Math.abs(ct)}%`);
    const sat = Math.round((s.sat - 1) * 100);
    return [
      { k: '明暗', v: tone.length ? tone.join('、') : '幾乎不動' },
      ...s.cast.map((c, i) => ({ k: BAND[i], v: castWords(c) })),
      { k: '飽和', v: Math.abs(sat) < 2 ? '幾乎不動' : `${sat > 0 ? '+' : '−'}${Math.abs(sat)}%` },
    ];
  }

  // 整張畫面模式常常幾乎不動（P3 的 6 組真實素材平均只改動 0.6～1.4/255），這時要明講，免得以為工具沒反應
  const nearlyNone = (s: Summary) =>
    Math.abs(s.toneMid) < 1 &&
    Math.abs(s.toneBlack) < 1 &&
    Math.abs(s.toneContrast - 1) < 0.05 &&
    Math.abs(s.sat - 1) < 0.03 &&
    s.cast.every((c) => !c || Math.hypot(c.da, c.db) < 0.6);

  function renderResult() {
    const r = st.result;
    const basis = $('[data-cm-basis]');
    const list = $('[data-cm-summary]');
    if (!r || !both()) {
      basis.dataset.basis = '';
      basis.textContent = both()
        ? '計算中…'
        : loaded('ref') || loaded('tgt')
          ? `再放另一邊的素材（${loaded('ref') ? SIDE_LABEL.tgt : SIDE_LABEL.ref}）。`
          : '兩邊都放好之後，會先用整張畫面算出保守的結果。';
      list.replaceChildren();
      $('[data-cm-thumbs-box]').hidden = true;
      return;
    }
    basis.dataset.basis = r.basis;
    const scope = r.mode === 'all' ? `整支 ${FRAMES_ALL} 格的統計` : '只用目前這一格';
    basis.textContent =
      r.basis === 'boxes'
        ? `以 ${r.boxPairs} 對框選為準（飽和沿用整張畫面的估計）。框到不同的東西時結果會偏，請對照上面每一對的色塊。`
        : nearlyNone(r.summary)
          ? `整張畫面看不出明確的色差（${scope}），所以幾乎沒有調整：兩段內容不同時，整體的顏色差異大多來自內容本身，工具寧可不動。要對齊，請在兩邊各框一塊同樣的東西。`
          : `目前是整張畫面的保守估計（${scope}）：不會把畫面弄壞，但通常只修掉一小部分。在兩邊各框一塊同樣的東西，結果會準很多。`;
    list.replaceChildren(
      ...summaryLines(r.summary).map(({ k, v }) => {
        const li = document.createElement('li');
        const a = document.createElement('span');
        a.className = 'k';
        a.textContent = k;
        const b = document.createElement('span');
        b.className = 'v';
        b.textContent = v;
        li.append(a, b);
        return li;
      }),
    );
    renderThumbs();
  }

  function renderThumbs() {
    const r = st.result;
    const box = $('[data-cm-thumbs-box]');
    const grid = $('[data-cm-thumbs]');
    const tgt = st.slots.tgt;
    if (!r || !r.thumbs.length || !isVideo('tgt')) {
      box.hidden = true;
      grid.replaceChildren();
      return;
    }
    box.hidden = false;
    const times = tgt.times.filter((_, i) => i % THUMB_EVERY === 1);
    grid.replaceChildren(
      ...r.thumbs.map((t, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'thumb';
        const time = times[i] ?? 0;
        b.setAttribute('aria-label', `跳到 ${fmtTime(time)}`);
        b.dataset.time = String(time);
        const c = document.createElement('canvas');
        drawPicture(c, { width: t.width, height: t.height, data: new Uint8ClampedArray(t.buffer.slice(0)) });
        const label = document.createElement('span');
        label.className = 'thumb__t';
        label.textContent = fmtTime(time);
        b.append(c, label);
        b.addEventListener('click', () => {
          const idx = Math.min(tgt.frames - 1, Math.max(0, Math.round(time * tgt.fps - 0.5)));
          E.tgt.time.value = String(idx);
          setFrame('tgt', idx);
        });
        return b;
      }),
    );
  }

  /* ── 框選 ───────────────────────────────────────────── */
  function renderBoxes() {
    for (const side of ['ref', 'tgt'] as Side[]) {
      const layer = E[side].boxes;
      layer.replaceChildren(
        ...st.pairs.flatMap((p, k) => {
          const b = p[side];
          if (!b) return [];
          const d = document.createElement('div');
          d.className = 'box';
          d.dataset.pair = String(k + 1);
          d.style.left = `${b.x0 * 100}%`;
          d.style.top = `${b.y0 * 100}%`;
          d.style.width = `${(b.x1 - b.x0) * 100}%`;
          d.style.height = `${(b.y1 - b.y0) * 100}%`;
          if (st.selected && st.selected.side === side && st.selected.k === k) d.setAttribute('data-selected', '');
          if (elsewhere(side, b)) d.setAttribute('data-elsewhere', '');
          const tag = document.createElement('span');
          tag.className = 'box__tag';
          tag.textContent = String(k + 1);
          d.append(tag);
          return [d];
        }),
      );
    }
    renderPairs();
    syncControls();
  }

  const elsewhere = (side: Side, b: Box) => isVideo(side) && b.idx !== st.slots[side].idx;
  const boxTime = (side: Side, b: Box) => fmtTime((b.idx + 0.5) / (st.slots[side].fps || 30));

  function swatch(rgb: number[] | null, label: string) {
    const w = document.createElement('span');
    w.className = 'sw';
    const chip = document.createElement('span');
    chip.className = 'sw__chip';
    if (rgb) chip.style.setProperty('--sw', `rgb(${rgb.join(' ')})`);
    else chip.setAttribute('data-empty', '');
    const t = document.createElement('span');
    t.className = 'sw__label';
    t.textContent = label;
    w.append(chip, t);
    return w;
  }

  function renderPairs() {
    const list = $('[data-cm-pairs]');
    const sw = new Map((st.result?.swatches ?? []).map((s) => [s.no, s]));
    list.replaceChildren(
      ...st.pairs.map((p, k) => {
        const li = document.createElement('li');
        li.className = 'pair';
        li.dataset.pair = String(k + 1);
        const no = document.createElement('span');
        no.className = 'pair__no';
        no.textContent = `${k + 1}`;
        const s = p.ref && p.tgt ? sw.get(k + 1) : undefined;
        const row = document.createElement('span');
        row.className = 'pair__swatches';
        const arrow = () => {
          const a = document.createElement('span');
          a.textContent = '→';
          a.setAttribute('aria-hidden', 'true');
          return a;
        };
        row.append(swatch(s?.tgt ?? null, 'B 原始'), arrow(), swatch(s?.after ?? null, 'B 套用後'), swatch(s?.ref ?? null, 'A 參考'));
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'pair__del';
        del.textContent = '×';
        del.setAttribute('aria-label', `刪除第 ${k + 1} 對`);
        del.addEventListener('click', () => removePair(k));
        li.append(no, row, del);
        const away = (['ref', 'tgt'] as Side[])
          .filter((sd) => p[sd] && elsewhere(sd, p[sd]!))
          .map((sd) => `${sd === 'ref' ? 'A' : 'B'} 的 ${boxTime(sd, p[sd]!)}`);
        const note = [
          !p.ref ? '還要在 A（參考）框一塊同樣的東西' : !p.tgt ? '還要在 B（要對齊的）框一塊同樣的東西' : s && !s.usable ? '框太小，請框大一點' : '',
          away.length ? `框在 ${away.join('、')}（換格不影響框選）` : '',
        ]
          .filter(Boolean)
          .join('。');
        if (note) {
          const n = document.createElement('span');
          n.className = 'pair__note';
          n.textContent = note;
          li.append(n);
        }
        const farSide = (['ref', 'tgt'] as Side[]).find((sd) => p[sd]?.far);
        if (farSide && st.anchor) {
          const w = document.createElement('span');
          w.className = 'pair__note pair__note--warn';
          w.textContent = `${farSide === 'ref' ? 'A' : 'B'} 的框所在那一格和參考差很多（人或鏡頭在動），可能把動作、光線的變化當成色差，結果會調錯方向。建議刪掉這一對，到和參考最像的那一格重框。`;
          const jump = document.createElement('button');
          jump.type = 'button';
          jump.className = 'pair__jump';
          jump.textContent = `跳到 ${anchorTime()}`;
          const a = st.anchor;
          jump.addEventListener('click', () => {
            E[a.side].time.value = String(a.idx);
            setFrame(a.side, a.idx);
          });
          w.append(' ', jump);
          li.append(w);
        }
        return li;
      }),
    );
    const hint = $('[data-cm-box-hint]');
    hint.toggleAttribute('data-has-pairs', st.pairs.length > 0);
  }

  /** 一邊是圖片、一邊是影片時，找影片裡和圖片最像的那一格；使用者還沒動過時間軸、也還沒框時，自動跳過去 */
  async function findAnchor() {
    st.anchor = null;
    const vSide: Side | null = isVideo('ref') && !isVideo('tgt') ? 'ref' : isVideo('tgt') && !isVideo('ref') ? 'tgt' : null;
    if (!vSide || !both()) return;
    const iSide: Side = vSide === 'ref' ? 'tgt' : 'ref';
    const v = st.slots[vSide];
    const key = `${st.slots.ref.gen}:${st.slots.tgt.gen}`;
    const last = v.frames - 1;
    const fromTime = (t: number) => Math.min(last, Math.max(0, Math.round(t * v.fps - 0.5)));
    const idxs = [...new Set([0, ...sampleTimes(v.src!.info.duration, FRAMES_ALL).map(fromTime), last, v.idx])].sort((a, b) => a - b);
    let pics: Picture[];
    try {
      pics = await v.src!.grab(idxs.map((i) => (i + 0.5) / v.fps), { maxSide: 192 });
    } catch {
      return; // 找不到也沒關係，維持原本的格
    }
    if (key !== `${st.slots.ref.gen}:${st.slots.tgt.gen}` || pics.length !== idxs.length) return;
    const ig = gridOf(st.slots[iSide].current!);
    const dists = pics.map((p) => gridDist(ig, gridOf(p)));
    let k = 0;
    for (let i = 1; i < dists.length; i++) if (dists[i] < dists[k]) k = i;
    st.anchor = { side: vSide, idx: idxs[k], dist: dists[k], grid: ig, key };
    const curDist = dists[idxs.indexOf(v.idx)];
    const boxed = st.pairs.some((p) => p[vSide]);
    if (!v.userMoved && !boxed && idxs[k] !== v.idx && dists[k] < SAME_SCENE && dists[k] < curDist * 0.8) {
      E[vSide].time.value = String(idxs[k]);
      setFrame(vSide, idxs[k], false);
    }
    renderAnchor();
  }

  /** 影片那一邊的時間軸下面：和參考最像的是哪一格；不在那一格時給「跳到這一格」 */
  function renderAnchor() {
    for (const side of ['ref', 'tgt'] as Side[]) {
      const a = st.anchor;
      const show = !!a && a.side === side && a.dist < SAME_SCENE && a.key === `${st.slots.ref.gen}:${st.slots.tgt.gen}`;
      E[side].anchor.hidden = !show;
      if (!show) continue;
      const here = st.slots[side].idx === a!.idx;
      E[side].anchorText.textContent = here
        ? `這一格（${anchorTime()}）和 ${side === 'ref' ? 'B' : 'A'} 最像，兩邊是同一刻。框選請在這一格框。`
        : `和 ${side === 'ref' ? 'B' : 'A'} 最像的是 ${anchorTime()} 那一格。在人或鏡頭已經動了的格框選，可能把動作、光線的變化當成色差。`;
      E[side].anchorJump.hidden = here;
    }
  }

  /** 這一邊目前這一格，是不是和參考差很多（只在一邊是圖片、而且找得到同一個畫面時判斷） */
  function farFromAnchor(side: Side): boolean {
    const a = st.anchor;
    if (!a || a.side !== side || a.key !== `${st.slots.ref.gen}:${st.slots.tgt.gen}` || a.dist >= SAME_SCENE) return false;
    const cur = st.slots[side].current;
    if (!cur || st.slots[side].idx === a.idx) return false;
    return gridDist(a.grid, gridOf(cur)) > a.dist + FAR_MARGIN;
  }
  const anchorTime = () => (st.anchor ? fmtTime((st.anchor.idx + 0.5) / (st.slots[st.anchor.side].fps || 30)) : '');

  async function addBox(side: Side, area: Omit<Box, 'id' | 'idx'>) {
    const b: Box = { ...area, id: ++st.boxSeq, idx: st.slots[side].idx, far: farFromAnchor(side) };
    let k = st.pairs.findIndex((p) => !p[side]);
    if (k < 0) {
      if (st.pairs.length >= MAX_PAIRS) {
        showError(`最多 ${MAX_PAIRS} 對。先刪掉一對（按清單上的 ×，或點框再按 Delete）再框。`);
        return;
      }
      st.pairs.push({ ref: null, tgt: null });
      k = st.pairs.length - 1;
    }
    showError('');
    st.pairs[k][side] = b;
    st.selected = null;
    renderBoxes();
    try {
      await worker.call({ type: 'box', side, boxId: b.id, box: area });
    } catch (e) {
      showError(`框選失敗：${(e as Error).message}`);
      return;
    }
    const p = st.pairs[k];
    if (p.ref && p.tgt) await recompute();
    else say(`第 ${k + 1} 對：再到 ${side === 'ref' ? SIDE_LABEL.tgt : SIDE_LABEL.ref} 框出同樣的東西。`);
    if (b.far) say(`注意：${SIDE_LABEL[side]}的這一格和參考差很多（人或鏡頭在動），工具可能把動作、光線的變化當成色差。建議到和參考最像的 ${anchorTime()} 重框。`);
  }

  const unbox = (side: Side, b: Box | null) => {
    if (b) worker.call({ type: 'unbox', side, boxId: b.id }).catch(() => {});
  };

  function removeBox(side: Side, k: number) {
    const p = st.pairs[k];
    if (!p) return;
    const wasComplete = !!(p.ref && p.tgt);
    unbox(side, p[side]);
    p[side] = null;
    if (!p.ref && !p.tgt) st.pairs.splice(k, 1);
    st.selected = null;
    renderBoxes();
    if (wasComplete) recompute();
  }

  function removePair(k: number) {
    const wasComplete = !!(st.pairs[k]?.ref && st.pairs[k]?.tgt);
    unbox('ref', st.pairs[k]?.ref ?? null);
    unbox('tgt', st.pairs[k]?.tgt ?? null);
    st.pairs.splice(k, 1);
    st.selected = null;
    renderBoxes();
    if (wasComplete) recompute();
  }

  function clearSideBoxes(side: Side) {
    let changed = false;
    for (const p of st.pairs) {
      if (p[side]) {
        if (p.ref && p.tgt) changed = true;
        p[side] = null;
      }
    }
    st.pairs = st.pairs.filter((p) => p.ref || p.tgt);
    st.selected = null;
    renderBoxes();
    return changed;
  }

  function setupDrawing(side: Side) {
    const layer = E[side].boxes;
    let draw: { x: number; y: number; el: HTMLElement; id: number } | null = null;
    let dragSplit: number | null = null;
    const rel = (e: PointerEvent) => {
      const r = layer.getBoundingClientRect();
      return {
        x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
        y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)),
        w: r.width,
        h: r.height,
      };
    };
    layer.addEventListener('pointerdown', (e) => {
      if (!loaded(side) || st.slots[side].loading || e.button !== 0) return;
      const p = rel(e);
      // 和參考分割對照時，在 B 的畫面上拖曳是移動分割線（不畫框：左半看到的是 A，框了會搞混）
      if (side === 'tgt' && comparing()) {
        dragSplit = e.pointerId;
        st.split = Math.min(0.98, Math.max(0.02, p.x));
        showView();
        layer.setPointerCapture(e.pointerId);
        e.preventDefault();
        return;
      }
      const box = document.createElement('div');
      box.className = 'box box--drawing';
      const used = st.pairs.findIndex((q) => !q[side]);
      box.dataset.pair = String((used < 0 ? st.pairs.length : used) + 1);
      layer.append(box);
      draw = { x: p.x, y: p.y, el: box, id: e.pointerId };
      layer.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    layer.addEventListener('pointermove', (e) => {
      const p = rel(e);
      if (dragSplit === e.pointerId) {
        st.split = Math.min(0.98, Math.max(0.02, p.x));
        showView();
        return;
      }
      if (!draw || draw.id !== e.pointerId) return;
      const x0 = Math.min(draw.x, p.x), x1 = Math.max(draw.x, p.x);
      const y0 = Math.min(draw.y, p.y), y1 = Math.max(draw.y, p.y);
      Object.assign(draw.el.style, { left: `${x0 * 100}%`, top: `${y0 * 100}%`, width: `${(x1 - x0) * 100}%`, height: `${(y1 - y0) * 100}%` });
    });
    const end = (e: PointerEvent) => {
      if (dragSplit === e.pointerId) {
        dragSplit = null;
        return;
      }
      if (!draw || draw.id !== e.pointerId) return;
      const p = rel(e);
      const start = draw;
      draw.el.remove();
      draw = null;
      const b = { x0: Math.min(start.x, p.x), y0: Math.min(start.y, p.y), x1: Math.max(start.x, p.x), y1: Math.max(start.y, p.y) };
      const pic = st.slots[side].current!;
      const tiny = (b.x1 - b.x0) * p.w < 10 || (b.y1 - b.y0) * p.h < 10;
      if (e.type === 'pointercancel') return;
      if (tiny) {
        // 點一下：選取這個位置上的框（再按 Delete 刪除）
        const hit = st.pairs.findIndex((q) => {
          const bb = q[side];
          return !!bb && p.x >= bb.x0 && p.x <= bb.x1 && p.y >= bb.y0 && p.y <= bb.y1;
        });
        st.selected = hit >= 0 ? { side, k: hit } : null;
        renderBoxes();
        if (hit >= 0) say(`選了 ${SIDE_LABEL[side]} 的第 ${hit + 1} 個框，按 Delete 可以刪除。`);
        return;
      }
      if ((b.x1 - b.x0) * pic.width < 8 || (b.y1 - b.y0) * pic.height < 8) {
        showError('框太小了，請框大一點（至少要涵蓋一小塊平整的區域）。');
        return;
      }
      addBox(side, b);
    };
    layer.addEventListener('pointerup', end);
    layer.addEventListener('pointercancel', end);
  }

  /* ── 讀素材 ─────────────────────────────────────────── */
  const CODEC: Record<string, string> = { avc1: 'H.264', avc3: 'H.264', hvc1: 'HEVC', hev1: 'HEVC', vp09: 'VP9', av01: 'AV1' };
  const MATRIX_LABEL: Record<string, string> = { bt709: 'BT.709', bt601: 'BT.601', bt2020: 'BT.2020', smpte240m: 'SMPTE 240M', rgb: 'RGB' };

  function describeSource(src: Source) {
    const i = src.info;
    const size = `${fmtNum(i.width)} × ${fmtNum(i.height)}`;
    if (i.kind === 'image') {
      const ext = (i.name.split('.').pop() || '').toUpperCase();
      return `${size}　${ext || '圖片'}`;
    }
    const parts = [size];
    if (i.fps) parts.push(`${Math.round(i.fps * 100) / 100} fps`);
    parts.push(`${i.duration.toFixed(1)} 秒`);
    if (i.codec) parts.push(CODEC[i.codec.slice(0, 4)] ?? i.codec);
    if (i.color) parts.push(`${MATRIX_LABEL[i.color.matrix] ?? i.color.matrix}${i.color.matrixTagged ? '' : '（未標示）'}`);
    if (i.path === 'video-element') parts.push('瀏覽器播放器讀取');
    return parts.join('　');
  }

  function updateTimebar(side: Side) {
    const s = st.slots[side];
    const video = isVideo(side);
    E[side].timebar.hidden = !video;
    if (!video) return;
    E[side].time.max = String(Math.max(0, s.frames - 1));
    E[side].time.value = String(s.idx);
    const t = s.fps ? (s.idx + 0.5) / s.fps : 0;
    const dur = s.src!.info.duration;
    E[side].timeText.textContent = `${fmtTime(Math.min(t, dur))} / ${fmtTime(dur)}`;
    E[side].time.setAttribute('aria-valuetext', `${fmtTime(Math.min(t, dur))}，第 ${s.idx + 1} 格，共 ${s.frames} 格`);
    renderAnchor();
  }

  async function load(side: Side, file: File) {
    const s = st.slots[side];
    if (s.loading) return;
    showError('');
    s.loading = true;
    const gen = ++s.gen;
    E[side].busyText.textContent = '讀取中…';
    setState();
    say(`讀取 ${SIDE_LABEL[side]}：${file.name || '貼上的圖片'}（處理時請停在這個分頁）`);
    let src: Source | null = null;
    try {
      src = await openSource(file);
      const info = src.info;
      let frames: Picture[] = [];
      let current: Picture;
      let times: number[] = [];
      let fps = 0;
      let count = 1;
      let idx = 0;
      if (info.kind === 'video') {
        fps = info.fps ?? 30;
        count = info.frameCount ?? Math.max(1, Math.floor(info.duration * fps));
        idx = Math.floor(count / 2);
        times = sampleTimes(info.duration, FRAMES_ALL);
        E[side].busyText.textContent = `取樣 ${FRAMES_ALL} 格…`;
        frames = await src.grab(times, { maxSide: ANALYSIS_SIDE });
        [current] = await src.grab([(idx + 0.5) / fps], { maxSide: CURRENT_SIDE });
      } else {
        [current] = await src.grab([0], { maxSide: CURRENT_SIDE });
      }
      if (gen !== s.gen) return;
      // 圖片只送目前這一格；影片的 12 格轉移給 worker（主執行緒用不到它們）
      const copy = new Uint8ClampedArray(current.data);
      await worker.call(
        {
          type: 'source',
          side,
          frames: frames.map((f) => ({ width: f.width, height: f.height, buffer: f.data.buffer })),
          current: { width: current.width, height: current.height, buffer: copy.buffer },
        },
        [...frames.map((f) => f.data.buffer), copy.buffer],
      );
      st.slots[side].src?.close();
      if (side === 'tgt') {
        st.exporting?.abort();
        checkExport(src, gen);
      }
      Object.assign(s, { src, file, name: file.name || '貼上的圖片', current, times, frames: count, fps, idx, userMoved: false });
      src = null;
      drawPicture(E[side].canvas, current);
      E[side].name.textContent = s.name;
      E[side].meta.textContent = describeSource(s.src!);
      const warn = s.src!.info.warnings;
      E[side].warn.textContent = warn.join('。');
      E[side].warn.hidden = !warn.length;
      updateTimebar(side);
      if (side === 'tgt') {
        st.previewKey = '';
        $('[data-cm-save-name]').textContent = cubeName();
      }
      const boxesGone = clearSideBoxes(side);
      st.result = null;
      st.lut = null;
      s.loading = false;
      setState();
      fit(side);
      showView();
      renderResult();
      if (both()) await recompute();
      else say(`${SIDE_LABEL[side]} 已載入。再放 ${side === 'ref' ? SIDE_LABEL.tgt : SIDE_LABEL.ref}。`);
      if (boxesGone) say(`換了素材，${SIDE_LABEL[side]} 原本的框已清除。`);
      await findAnchor();
    } catch (e) {
      src?.close();
      if (gen !== s.gen) return;
      s.loading = false;
      setState();
      say('');
      showError(e instanceof DecodeError ? e.message : `讀取失敗：${(e as Error).message}`);
    }
  }

  // 拉時間軸：停下來 120 毫秒後才解碼那一格；解的時候又拉了，解完用最新的位置再解一次
  const frameTimers: Record<Side, number> = { ref: 0, tgt: 0 };
  const frameBusy: Record<Side, boolean> = { ref: false, tgt: false };
  function setFrame(side: Side, idx: number, user = true) {
    const s = st.slots[side];
    s.idx = idx;
    if (user) s.userMoved = true;
    updateTimebar(side);
    renderBoxes();
    clearTimeout(frameTimers[side]);
    frameTimers[side] = window.setTimeout(() => grabFrame(side), 120);
  }
  async function grabFrame(side: Side) {
    const s = st.slots[side];
    if (!s.src || frameBusy[side]) {
      if (frameBusy[side]) frameTimers[side] = window.setTimeout(() => grabFrame(side), 120);
      return;
    }
    frameBusy[side] = true;
    const gen = s.gen;
    const idx = s.idx;
    try {
      const [p] = await s.src.grab([(idx + 0.5) / s.fps], { maxSide: CURRENT_SIDE });
      if (gen !== s.gen) return;
      s.current = p;
      drawPicture(E[side].canvas, p);
      const copy = new Uint8ClampedArray(p.data);
      await worker.call({ type: 'current', side, width: p.width, height: p.height, buffer: copy.buffer }, [copy.buffer]);
      if (side === 'tgt') st.previewKey = '';
      showView();
      if (both()) await recompute();
    } catch (e) {
      showError(e instanceof DecodeError ? e.message : `解碼失敗：${(e as Error).message}`);
    } finally {
      frameBusy[side] = false;
    }
  }

  /* ── 計算：參數、LUT、預覽；算的時候又改了，算完用最新的設定再算一次 ── */
  async function recompute() {
    if (!both()) return;
    if (st.running) {
      st.pending = true;
      return;
    }
    st.running = true;
    st.pending = false;
    const version = ++st.version;
    const gens = `${st.slots.ref.gen}:${st.slots.tgt.gen}`;
    const tgtKey = `${st.slots.tgt.gen}:${st.slots.tgt.idx}`;
    say('計算中…');
    try {
      const res = await worker.call({
        type: 'match',
        mode: currentOnly.checked ? 'current' : 'all',
        pairs: st.pairs,
        strength: strength(),
        thumbs: isVideo('tgt'),
      });
      const r = res.result!;
      if (gens !== `${st.slots.ref.gen}:${st.slots.tgt.gen}`) return;
      st.result = r;
      st.lut = new Float32Array(r.lut);
      drawPicture(afterCanvas, { width: r.preview.width, height: r.preview.height, data: new Uint8ClampedArray(r.preview.buffer) });
      st.previewKey = tgtKey;
      setState();
      showView();
      renderResult();
      renderPairs();
      const basis = r.basis === 'boxes' ? `以 ${r.boxPairs} 對框選為準` : '整張畫面的保守估計';
      if (version === st.version) say(`已更新：${basis}（計算 ${((res.ms ?? 0) / 1000).toFixed(2)} 秒）。`);
      root.dataset.checksum = r.checksum;
    } catch (e) {
      say('');
      showError(`計算失敗：${(e as Error).message}`);
    } finally {
      st.running = false;
      if (st.pending) {
        st.pending = false;
        recompute();
      }
    }
  }

  /* ── 下載 .cube：在這台電腦上產生檔案，不經過網路 ─────────── */
  const ascii = (s: string) =>
    s
      .replace(/\.[^./\\]+$/, '')
      .normalize('NFKD')
      .replace(/[^A-Za-z0-9._-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^[-.]+|[-.]+$/g, '')
      .slice(0, 60);
  function cubeName() {
    const base = ascii(st.slots.tgt.name);
    return `colormatch-${base || 'clip'}.cube`;
  }
  /** 在本機產生下載；一分鐘後放掉 blob 網址，Blob 才會被回收（連續輸出大影片時不會塞滿瀏覽器的 Blob 空間） */
  function saveBlob(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
  function download() {
    if (!st.lut) return;
    showError('');
    const title = `Color match ${ascii(st.slots.tgt.name) || 'B'} to ${ascii(st.slots.ref.name) || 'A'}`;
    const name = cubeName();
    saveBlob(new Blob([toCube(st.lut, LUT_SIZE, title)], { type: 'text/plain' }), name);
    say(`已下載「${name}」。套在${SIDE_LABEL.tgt}的片段上。`);
  }

  /* ── 下載套用好的影片／圖片 ──────────────────────────────── */
  const fmtMB = (bytes: number) => (bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(bytes / 1e6))} MB`);
  const fmtSec = (sec: number) => (sec >= 60 ? `${Math.floor(sec / 60)} 分 ${Math.round(sec % 60)} 秒` : `${Math.max(1, Math.round(sec))} 秒`);

  /** 要對齊的換了素材：重新檢查能不能直接輸出（影片要查瀏覽器與編碼器，非同步） */
  function checkExport(src: Source, gen: number) {
    st.exportSupport = null;
    if (src.info.kind === 'image') {
      st.exportSupport = { ok: true };
      return;
    }
    videoExportSupport(src.info)
      .catch(() => ({ ok: false, reason: '這個瀏覽器不能輸出影片' }))
      .then((sup) => {
        if (gen !== st.slots.tgt.gen) return;
        st.exportSupport = sup;
        syncControls();
      });
  }

  function syncExport(ready: boolean) {
    const t = st.slots.tgt;
    const info = t.src?.info;
    const image = info?.kind === 'image';
    const sup = st.exportSupport;
    exportBtn.textContent = image ? '下載套用好的圖片（PNG）' : '下載套用好的影片（MP4）';
    exportBtn.disabled = !ready || !st.lut || !!st.exporting || !sup?.ok;
    if (st.exporting) return; // 輸出中由進度列說明
    let note = '不想自己套 LUT：直接下載已經套好顏色的 MP4，在剪輯軟體裡替換原本的片段就好。';
    if (info && image) {
      note = `完整解析度 ${fmtNum(info.width)} × ${fmtNum(info.height)} 的 PNG（無損），直接替換原本的圖片。`;
    } else if (info && !sup) {
      note = '檢查這個瀏覽器能不能直接輸出影片…';
    } else if (info && sup && !sup.ok) {
      note = `${sup.reason}，這支請改下載 LUT。`;
    } else if (info && t.file) {
      const srcBitrate = info.duration > 0 ? (t.file.size * 8) / info.duration : NaN;
      const est = (pickBitrate(info.width & ~1, info.height & ~1, srcBitrate) * info.duration) / 8;
      note = `直接下載已經套好顏色的 MP4（${fmtNum(info.width & ~1)} × ${fmtNum(info.height & ~1)}，最多約 ${fmtMB(est)}；原檔 ${fmtMB(t.file.size)}），在剪輯軟體裡替換原本的片段，不用再套 LUT。影片會重新壓縮一次，用高位元率，肉眼看不出差別；聲音原封不動。`;
    }
    exportNote.textContent = note;
  }

  function showProgress(done: number, total: number, text: string) {
    const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
    exportBar.style.setProperty('--done', `${pct}%`);
    exportBar.setAttribute('aria-valuenow', String(pct));
    exportText.textContent = text;
  }

  async function exportApplied() {
    const t = st.slots.tgt;
    if (!st.lut || !t.src || st.exporting) return;
    showError('');
    const lut = st.lut.slice(); // 按下去那一刻的 LUT；之後再調滑桿不影響這次輸出
    const base = ascii(t.name) || 'clip';
    if (t.src.info.kind === 'image') {
      const { width, height } = t.src.info;
      say('產生套用好的圖片…');
      try {
        const [pic] = await t.src.grab([0], { maxSide: Math.max(width, height) });
        const copy = new Uint8ClampedArray(pic.data); // grab 的結果有快取，不能把它轉移走
        const res = await worker.call(
          { type: 'apply', lut: lut.buffer, N: LUT_SIZE, width: pic.width, height: pic.height, buffer: copy.buffer },
          [lut.buffer, copy.buffer],
        );
        const r = res.result as unknown as { width: number; height: number; buffer: ArrayBuffer };
        const c = document.createElement('canvas');
        c.width = r.width;
        c.height = r.height;
        c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(r.buffer), r.width, r.height), 0, 0);
        const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png'));
        if (!blob) throw new Error('瀏覽器沒辦法產生 PNG');
        const name = `colormatch-${base}.png`;
        saveBlob(blob, name);
        say(`已下載「${name}」（${fmtMB(blob.size)}）。`);
      } catch (e) {
        say('');
        showError(`產生圖片失敗：${(e as Error).message}`);
      }
      return;
    }

    const file = t.file;
    if (!file) return;
    const ac = new AbortController();
    st.exporting = ac;
    syncControls();
    exportProgress.hidden = false;
    showProgress(0, 1, '載入輸出程式…');
    say('輸出套用好的影片（處理時請停在這個分頁）…');
    const t0 = performance.now();
    try {
      const { exportVideo } = await import('./export');
      if (ac.signal.aborted) throw new DOMException('aborted', 'AbortError');
      const { blob, stats } = await exportVideo(file, {
        lut,
        N: LUT_SIZE,
        signal: ac.signal,
        onProgress: ({ done, total }) => {
          const sec = (performance.now() - t0) / 1000;
          const left = done >= 10 ? (sec / done) * (total - done) : NaN;
          showProgress(done, total, `處理中 ${fmtNum(done)}／${fmtNum(total)} 格${Number.isFinite(left) ? `（約剩 ${fmtSec(left)}）` : ''}`);
        },
      });
      showProgress(1, 1, '完成');
      const name = `colormatch-${base}.mp4`;
      saveBlob(blob, name);
      say(`已下載「${name}」（${fmtMB(blob.size)}，${fmtNum(stats.frames)} 格，花了 ${fmtSec((performance.now() - t0) / 1000)}）。在剪輯軟體裡直接替換${SIDE_LABEL.tgt}的原片段，不用再套 LUT。`);
    } catch (e) {
      if (ac.signal.aborted) {
        say('已取消輸出。');
      } else {
        say('');
        const msg = (e as Error).message;
        showError(/LUT/.test(msg) ? msg : `${msg}。也可以改下載 LUT，在剪輯軟體裡套用。`);
      }
    } finally {
      if (st.exporting === ac) st.exporting = null;
      exportProgress.hidden = true;
      syncControls();
    }
  }

  function reset() {
    for (const k of Object.keys(DEFAULTS) as Key[]) ranges[k].value = String(DEFAULTS[k]);
    currentOnly.checked = false;
    syncControls();
    recompute();
  }

  /* ── 事件 ───────────────────────────────────────────── */
  for (const b of $$<HTMLButtonElement>('[data-cm-pick]')) {
    b.addEventListener('click', () => {
      st.pickSide = b.dataset.cmPick as Side;
      fileInput.click();
    });
  }
  fileInput.addEventListener('change', () => {
    const f = fileInput.files?.[0];
    if (f) load(st.pickSide, f);
    fileInput.value = '';
  });

  const isMedia = (f: File) => !f.type || f.type.startsWith('video/') || f.type.startsWith('image/');
  const firstEmpty = (): Side | null => (!loaded('ref') && !st.slots.ref.loading ? 'ref' : !loaded('tgt') && !st.slots.tgt.loading ? 'tgt' : null);

  // 拖曳：拖到哪一邊就放哪一邊；拖到工具區的其他地方，放進第一個空的
  let dragDepth = 0;
  const dragSide = (e: DragEvent): Side | null => {
    const s = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-cm-slot]');
    return s ? (s.dataset.cmSlot as Side) : null;
  };
  root.addEventListener('dragenter', (e) => {
    if (!e.dataTransfer?.types.includes('Files')) return;
    e.preventDefault();
    dragDepth++;
  });
  root.addEventListener('dragover', (e) => {
    if (!e.dataTransfer?.types.includes('Files')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    const side = dragSide(e);
    for (const s of ['ref', 'tgt'] as Side[]) E[s].slot.toggleAttribute('data-drag', s === side);
  });
  root.addEventListener('dragleave', () => {
    if (--dragDepth <= 0) {
      dragDepth = 0;
      for (const s of ['ref', 'tgt'] as Side[]) E[s].slot.removeAttribute('data-drag');
    }
  });
  root.addEventListener('drop', (e) => {
    e.preventDefault();
    dragDepth = 0;
    for (const s of ['ref', 'tgt'] as Side[]) E[s].slot.removeAttribute('data-drag');
    const files = [...(e.dataTransfer?.files ?? [])].filter(isMedia);
    if (!files.length) {
      showError('沒有收到影片或圖片檔。');
      return;
    }
    const side = dragSide(e) ?? firstEmpty();
    if (!side) {
      showError('兩邊都有素材了：請拖到 A 或 B 的畫面上替換。');
      return;
    }
    load(side, files[0]);
    // 一次拖兩個檔案到空白處：第二個放進另一邊
    const other: Side = side === 'ref' ? 'tgt' : 'ref';
    if (files[1] && !dragSide(e) && !loaded(other)) load(other, files[1]);
  });

  // ⌘V／Ctrl+V 貼上圖片：放進第一個空的那一邊
  document.addEventListener('paste', (e) => {
    const t = e.target as HTMLElement | null;
    if (t && (t.isContentEditable || (t instanceof HTMLInputElement && t.type === 'text') || t instanceof HTMLTextAreaElement)) return;
    const item = [...(e.clipboardData?.items ?? [])].find((i) => i.kind === 'file' && i.type.startsWith('image/'));
    const f = item?.getAsFile();
    if (!f) return;
    e.preventDefault();
    const side = firstEmpty();
    if (!side) {
      showError('兩邊都有素材了：要替換請按「換一個」。');
      return;
    }
    load(side, f);
  });

  for (const side of ['ref', 'tgt'] as Side[]) {
    setupDrawing(side);
    E[side].time.addEventListener('input', () => setFrame(side, Number(E[side].time.value)));
  }

  for (const b of $$<HTMLButtonElement>('[data-cm-view]')) {
    b.addEventListener('click', () => {
      st.view = b.dataset.cmView as View;
      showView();
    });
  }
  compareBtn.addEventListener('click', () => {
    st.compare = !st.compare;
    showView();
    if (comparing()) say(`分割對照：左半是 A（參考），右半是 B（${effectiveView() === 'orig' ? '原始' : '套用後'}）。切換「原始」和「套用後」，看哪一個和參考接近。`);
  });
  for (const k of Object.keys(DEFAULTS) as Key[]) {
    ranges[k].addEventListener('input', () => {
      syncControls();
      recompute();
    });
  }
  currentOnly.addEventListener('change', () => recompute());
  resetBtn.addEventListener('click', reset);
  downloadBtn.addEventListener('click', download);
  for (const side of ['ref', 'tgt'] as Side[]) {
    E[side].anchorJump.addEventListener('click', () => {
      const a = st.anchor;
      if (!a || a.side !== side) return;
      E[side].time.value = String(a.idx);
      setFrame(side, a.idx);
    });
  }
  exportBtn.addEventListener('click', exportApplied);
  exportCancel.addEventListener('click', () => st.exporting?.abort());
  clearBoxesBtn.addEventListener('click', () => {
    const had = completePairs() > 0;
    for (const p of st.pairs) {
      unbox('ref', p.ref);
      unbox('tgt', p.tgt);
    }
    st.pairs = [];
    st.selected = null;
    renderBoxes();
    if (had) recompute();
  });

  // 選了框之後按 Delete／Backspace 刪除
  document.addEventListener('keydown', (e) => {
    if (!st.selected || (e.key !== 'Delete' && e.key !== 'Backspace')) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.isContentEditable || t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement)) return;
    e.preventDefault();
    removeBox(st.selected.side, st.selected.k);
  });

  let resizeFrame = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => {
      fit('ref');
      fit('tgt');
    });
  });

  // 防止把檔案拖到工具區外面時，瀏覽器直接開啟它（離開本頁）
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => e.preventDefault());

  setState();
  renderResult();
  showView();
}
