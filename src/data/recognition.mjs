/**
 * 肯定標章：「獲獎肯定」與「社群影響力」雙軌（/about/#recognition 是公開版準則）
 *
 * 獲獎肯定：creators 的 awards[] 有一筆 status 為 winner，且其 contest 指到的比賽首獎現金
 *           換算台幣 ≥ AWARD_MIN_TOP_PRIZE_TWD。比賽本身記在 src/data/contests.mjs。
 * 社群影響力：creators 的 audience[] 有一個平台的人數 ≥ AUDIENCE_MIN（單一平台，不加總）。
 *
 * 兩軌都只是標示，不影響編號與預設排序。
 * .mjs 是為了讓 scripts/check-integrity.mjs 也能直接 import。
 *
 * @typedef {import('./contests.mjs').Contest} Contest
 * @typedef {{ year: number, title: string, result: string, status: 'winner' | 'finalist' | 'selection', contest?: string }} CreatorAward
 * @typedef {'youtube' | 'instagram' | 'facebook' | 'threads' | 'x'} AudiencePlatform
 * @typedef {{ platform: AudiencePlatform, count: number, checkedAt: string }} AudienceEntry
 * @typedef {'award' | 'audience'} RecognitionKey
 * @typedef {{
 *   awards: { award: CreatorAward, contest: Contest }[],
 *   audience: AudienceEntry[],
 *   keys: RecognitionKey[],
 * }} Recognition
 */
import { CONTESTS } from './contests.mjs';

/** 首獎現金門檻（台幣，含） */
export const AWARD_MIN_TOP_PRIZE_TWD = 10_000;
/** 單一平台追蹤者門檻（含） */
export const AUDIENCE_MIN = 5_000;
/** 社群人數超過這麼多天沒重查，check-integrity 會警告（每季重查一次） */
export const AUDIENCE_STALE_DAYS = 120;

/** @type {Record<RecognitionKey, { label: string, short: string }>} */
export const RECOGNITION_META = {
  award: { label: '獲獎肯定', short: '獲獎' },
  audience: { label: '社群影響力', short: '影響力' },
};

/** 判定順序＝顯示順序 */
/** @type {RecognitionKey[]} */
export const RECOGNITION_KEYS = ['award', 'audience'];

/** @type {Record<AudiencePlatform, { label: string, unit: string }>} */
export const AUDIENCE_PLATFORMS = {
  youtube: { label: 'YouTube', unit: '訂閱' },
  instagram: { label: 'Instagram', unit: '追蹤' },
  facebook: { label: 'Facebook', unit: '追蹤' },
  threads: { label: 'Threads', unit: '粉絲' },
  x: { label: 'X', unit: '跟隨者' },
};

/** @type {Map<string, Contest>} */
export const CONTEST_BY_ID = new Map(CONTESTS.map((c) => [c.id, c]));

/** @param {Contest | undefined} contest */
export function contestQualifies(contest) {
  return !!contest?.topPrize && contest.topPrize.twd >= AWARD_MIN_TOP_PRIZE_TWD;
}

/**
 * @param {{ awards?: CreatorAward[], audience?: AudienceEntry[] }} data creators frontmatter
 * @returns {Recognition}
 */
export function getRecognition(data) {
  const awards = (data.awards ?? [])
    .filter((a) => a.status === 'winner' && a.contest)
    .map((a) => ({ award: a, contest: CONTEST_BY_ID.get(/** @type {string} */ (a.contest)) }))
    .filter((x) => contestQualifies(x.contest))
    .sort((a, b) => b.award.year - a.award.year || (b.contest?.topPrize?.twd ?? 0) - (a.contest?.topPrize?.twd ?? 0));
  const audience = (data.audience ?? [])
    .filter((a) => a.count >= AUDIENCE_MIN)
    .sort((a, b) => b.count - a.count);
  /** @type {RecognitionKey[]} */
  const keys = [];
  if (awards.length) keys.push('award');
  if (audience.length) keys.push('audience');
  return { awards: /** @type {Recognition['awards']} */ (awards), audience, keys };
}

/** 10800 → "1.08 萬"；6260 → "6,260"（三位有效數字，去尾零） */
export function fmtCount(n) {
  if (n < 10_000) return n.toLocaleString('en-US');
  return `${Number((n / 10_000).toPrecision(3))} 萬`;
}

/** 80000 → "NT$80,000" */
export function fmtTwd(n) {
  return `NT$${Math.round(n).toLocaleString('en-US')}`;
}

/** 首獎的顯示字串：「首獎 NT$80,000」或外幣「首獎 US$5,000，約 NT$160,000」（常被包在全形括號裡，所以不再用括號） */
export function fmtTopPrize(contest) {
  const p = contest.topPrize;
  if (!p) return '首獎無現金';
  if (p.currency === 'TWD') return `首獎 ${fmtTwd(p.amount)}`;
  const sym = { USD: 'US$', JPY: '¥', CNY: 'CN¥', EUR: '€', HKD: 'HK$', GBP: '£' }[p.currency] ?? `${p.currency} `;
  return `首獎 ${sym}${p.amount.toLocaleString('en-US')}，約 ${fmtTwd(p.twd)}`;
}

/** 社群影響力的一行依據：「YouTube 訂閱 10.8 萬」 */
export function fmtAudience(a) {
  const meta = AUDIENCE_PLATFORMS[a.platform];
  return `${meta.label} ${meta.unit} ${fmtCount(a.count)}`;
}

/** 徽記滑過時的說明（title 屬性），每項一行 */
export function recognitionTitle(rec, key) {
  if (key === 'award') {
    return rec.awards.map(({ award, contest }) => `${award.year} ${award.title}　${award.result}（${fmtTopPrize(contest)}）`).join('\n');
  }
  return rec.audience.map((a) => `${fmtAudience(a)}（${a.checkedAt} 查核）`).join('\n');
}
