#!/usr/bin/env node
/**
 * scripts/check-integrity.mjs — 上稿前的機械檢核（設計文件 §7-2）
 *
 * 掃 src/content/**，把「build 才會炸」與「build 不會炸但上線就出事」的問題提前抓出來：
 *
 *   錯誤（exit 1）
 *     creators  資料夾名 ≠ slug、編號重複或跳號（須 1..N 連續）、
 *               tools / genres / categories 不在受控詞彙、肖像檔不存在、listedAt / updatedAt 沒加引號、sameAs 不是 http(s)、
 *               sameAs 用了 schema 沒有的 key（zod 會靜默丟掉，頁面上就少一個連結）、email 不是純信箱位址、
 *               featuredWork 指不到本人的作品、awards 缺 status 或 contest 不在比賽登記表、
 *               audience 的平台沒列在 sameAs、人數不是正整數、checkedAt 沒加引號
 *     contests  src/data/contests.mjs 的 id 重複或不是 kebab-case、首獎金額或台幣換算不合法、source 不是 http(s)
 *     works     檔名 ≠ slug、creators reference 解析不到、genre / tools 不在受控詞彙、tools 為空、
 *               縮圖不存在、videoUrl 不是 YouTube / Vimeo、releasedAt 沒加引號、awards 格式或狀態不合法、
 *               press 格式不合法或 date 沒加引號、headline 超過一部
 *     posts     urlSlug 重複、type / level 不合法、creators reference 解析不到、封面不存在、
 *               date / updated 沒加引號、excerpt 超過 180 字、tools 不在受控詞彙
 *     events    檔名 ≠ slug、kind 不合法、startDate / endDate / deadline 沒加引號、封面不存在、officialUrl 有填卻不是 http(s)、
 *               country 不是 ISO 3166-1 兩碼、currency 不是 ISO 4217 三碼
 *
 *     工具      src/scripts/denoise、src/scripts/colormatch 的程式碼（去掉註解後）出現 fetch、XHR、sendBeacon、WebSocket、
 *               importScripts 或外部網址；兩個工具頁出現 data-ga-cta（頁面承諾檔案不上傳、工具操作不送統計）
 *
 *   警告（exit 0）
 *     工具標籤在該條目內文找不到（防誤植）、同一支影片收在多部作品、press 連結重複、headline 一部都沒有、
 *     posts 資料夾名 ≠ urlSlug、endDate < startDate、deadline > startDate、海外活動 fee 有金額卻沒填 currency、
 *     new-work.mjs 骨架的 TODO 還沒補、audience 人數低於門檻（標章已不顯示）或超過 AUDIENCE_STALE_DAYS 天沒重查…
 *
 * 用法
 *   npm run check                              # = node scripts/check-integrity.mjs
 *   node scripts/check-integrity.mjs --quiet   # 只印錯誤與摘要（不印警告）
 *   node scripts/check-integrity.mjs --help
 *
 * 受控詞彙用正則從 src/data/tools.ts / genres.ts 抓、enum 從 src/content.config.ts 抓（不 import TS）。
 * 純 Node ≥ 22，只用內建模組 + 專案已有的 js-yaml。
 */
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import { SERIES } from '../src/data/series.mjs';
import { CONTESTS } from '../src/data/contests.mjs';
import { AUDIENCE_MIN, AUDIENCE_STALE_DAYS, AUDIENCE_PLATFORMS, getRecognition } from '../src/data/recognition.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT = join(ROOT, 'src', 'content');
const DIR = {
  creators: join(CONTENT, 'creators'),
  works: join(CONTENT, 'works'),
  posts: join(CONTENT, 'posts'),
  events: join(CONTENT, 'events'),
};
const TOOLS_TS = join(ROOT, 'src', 'data', 'tools.ts');
const GENRES_TS = join(ROOT, 'src', 'data', 'genres.ts');
const CREATOR_CATEGORIES_TS = join(ROOT, 'src', 'data', 'creator-categories.ts');
const CONFIG_TS = join(ROOT, 'src', 'content.config.ts');

const EXCERPT_MAX = 180;
const TAGLINE_MAX = 40;

/* ── CLI ────────────────────────────────────────────────────── */
const argv = process.argv.slice(2);
if (argv.includes('--help') || argv.includes('-h')) {
  console.log(`check-integrity.mjs — 上稿前的內容檢核

用法
  npm run check
  node scripts/check-integrity.mjs [--quiet]

  --quiet, -q   只印錯誤與摘要
  --help, -h    本說明

結束碼：有錯誤 → 1；只有警告或全部通過 → 0`);
  process.exit(0);
}
const QUIET = argv.includes('--quiet') || argv.includes('-q');

/* ── 輸出小工具 ─────────────────────────────────────────────── */
const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code) => (s) => (useColor ? `\x1b[${code}m${s}\x1b[0m` : s);
const red = paint(31);
const green = paint(32);
const yellow = paint(33);
const cyan = paint(36);
const dim = paint(2);
const bold = paint(1);

/** 問題收集：依收集順序印出，最後統計 */
const problems = [];
const err = (where, msg) => problems.push({ level: 'error', where, msg });
const warn = (where, msg) => problems.push({ level: 'warn', where, msg });

/* ── 受控詞彙與 enum（正則抓，不 import TS） ─────────────────── */
function readVocab(file, constName) {
  const src = readFileSync(file, 'utf-8');
  const block = src.match(new RegExp(`export const ${constName}[^=]*=\\s*\\[([\\s\\S]*?)\\n\\];`));
  const map = new Map();
  for (const m of (block ? block[1] : src).matchAll(/\{\s*slug:\s*'([^']+)'\s*,\s*label:\s*'([^']+)'/g)) map.set(m[1], m[2]);
  if (!map.size) {
    console.error(`${red('✗')} 讀不到 ${constName}：${file}`);
    process.exit(2);
  }
  return { map, src };
}
const { map: TOOLS, src: toolsSrc } = readVocab(TOOLS_TS, 'TOOLS');
const { map: GENRES } = readVocab(GENRES_TS, 'GENRES');
const { map: CREATOR_CATEGORIES } = readVocab(CREATOR_CATEGORIES_TS, 'CREATOR_CATEGORIES');
const MIN_TOOL_WORKS = Number(toolsSrc.match(/MIN_TOOL_WORKS\s*=\s*(\d+)/)?.[1] ?? 2);

const configSrc = existsSync(CONFIG_TS) ? readFileSync(CONFIG_TS, 'utf-8') : '';
function readEnum(field, fallback) {
  const m = configSrc.match(new RegExp(`\\b${field}:\\s*z\\.enum\\(\\[([^\\]]*)\\]`));
  const list = m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]) : [];
  return list.length ? list : fallback;
}
const EVENT_KINDS = readEnum('kind', ['competition', 'workshop', 'screening', 'talk', 'exhibition']);
const POST_TYPES = readEnum('type', ['interview', 'tutorial', 'column']);
const LEVELS = readEnum('level', ['beginner', 'intermediate', 'advanced']);
const WORK_AWARD_STATUSES = readEnum('status', ['winner', 'finalist', 'selection']);
const SAME_AS_KEYS = (() => {
  const m = configSrc.match(/\bsameAs:\s*z\s*\.object\(\{([\s\S]*?)\}\)/);
  const list = m ? [...m[1].matchAll(/^\s*(\w+):/gm)].map((x) => x[1]) : [];
  return list.length ? list : ['youtube', 'instagram', 'x', 'threads', 'facebook', 'vimeo', 'website'];
})();

/* ── 檔案讀取 ───────────────────────────────────────────────── */
const skipName = (n) => n.startsWith('.') || n.startsWith('_') || n === 'README.md';

function listDirs(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((n) => !skipName(n) && statSync(join(dir, n)).isDirectory())
    .sort();
}
function listMd(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((n) => n.endsWith('.md') && !skipName(n) && statSync(join(dir, n)).isFile())
    .sort();
}

/** 讀 md → { data, raw, body } 或 { parseError } */
function readEntry(file) {
  const md = readFileSync(file, 'utf-8');
  const m = md.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/);
  if (!m) return { parseError: '沒有 frontmatter（檔案須以 --- 開頭）' };
  let data;
  try {
    data = yaml.load(m[1]) ?? {};
  } catch (e) {
    return { parseError: `YAML 解析失敗：${String(e.message ?? e).split('\n')[0]}` };
  }
  if (typeof data !== 'object' || Array.isArray(data)) return { parseError: 'frontmatter 不是物件' };
  return { data, raw: m[1], body: m[2] ?? '' };
}

/* ── 共用檢查 ───────────────────────────────────────────────── */
const isHttp = (u) => typeof u === 'string' && /^https?:\/\/\S+$/.test(u);
const isKebab = (s) => typeof s === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s);
const isDateStr = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * 日期欄位必須在原始 YAML 裡加引號："2026-09-12"
 * （未加引號會被 YAML 當成 Date 物件 → zod 的 z.string() 直接 build 失敗）
 */
function checkDateQuoted(where, raw, field, { required = false } = {}) {
  const line = raw.split(/\r?\n/).find((l) => new RegExp(`^${field}:`).test(l));
  if (!line) {
    if (required) err(where, `${field} 未填`);
    return;
  }
  if (!new RegExp(`^${field}:\\s*(["'])\\d{4}-\\d{2}-\\d{2}\\1\\s*(#.*)?$`).test(line)) {
    err(where, `${field} 須為加引號的 "YYYY-MM-DD"（目前：${line.trim()}）`);
  }
}

function checkImage(where, baseDir, field, value) {
  if (typeof value !== 'string' || !value.trim()) {
    err(where, `${field} 未填`);
    return;
  }
  if (!existsSync(join(baseDir, value))) err(where, `${field} 指到的圖檔不存在：${value}`);
}

/** 陣列值都要在受控詞彙裡；回傳合法的值 */
function checkVocab(where, field, values, vocab, vocabName, { required = false } = {}) {
  if (values === undefined || values === null) {
    if (required) err(where, `${field} 未填`);
    return [];
  }
  if (!Array.isArray(values)) {
    err(where, `${field} 須為陣列`);
    return [];
  }
  if (required && !values.length) err(where, `${field} 不可為空（至少一個受控詞彙）`);
  const ok = [];
  for (const v of values) {
    if (typeof v !== 'string') err(where, `${field} 含非字串值：${JSON.stringify(v)}`);
    else if (!vocab.has(v)) err(where, `${field}「${v}」不在受控詞彙（${vocabName}）`);
    else ok.push(v);
  }
  if (new Set(ok).size !== ok.length) warn(where, `${field} 有重複值`);
  return ok;
}

/** 工具標籤防誤植：label 或 slug 至少在內文出現一次（不分大小寫；ASCII 名稱以字元邊界比對） */
function mentions(text, tool) {
  const hay = text.toLowerCase();
  const needles = [TOOLS.get(tool), tool].filter(Boolean).map((s) => s.toLowerCase());
  return needles.some((n) =>
    /^[a-z0-9 .+-]+$/.test(n) ? new RegExp(`(?<![a-z0-9])${escapeRe(n)}(?![a-z0-9])`).test(hay) : hay.includes(n),
  );
}
function checkToolMentions(where, tools, text) {
  for (const t of tools) {
    if (!mentions(text, t)) warn(where, `tools「${t}」（${TOOLS.get(t)}）在內文找不到，請確認不是誤植`);
  }
}

/** 解析 creators reference 陣列；回傳解析得到的 id */
function checkCreatorRefs(where, refs, creators, { required, isDraft }) {
  if (refs === undefined || refs === null) {
    if (required) err(where, 'creators 未填');
    return [];
  }
  if (!Array.isArray(refs)) {
    err(where, 'creators 須為陣列');
    return [];
  }
  if (required && !refs.length) err(where, 'creators 不可為空');
  const ok = [];
  for (const r of refs) {
    if (typeof r !== 'string') {
      err(where, `creators 含非字串值：${JSON.stringify(r)}`);
      continue;
    }
    const c = creators.get(r);
    if (!c) err(where, `找不到創作者「${r}」（應為 src/content/creators/${r}/index.md）`);
    else if (c.draft && !isDraft) err(where, `創作者「${r}」是 draft，非 draft 條目參照它會讓 build 失敗`);
    else ok.push(r);
  }
  return ok;
}

/* ── 影片 URL（與 src/data/queries.ts 的 parseVideoUrl 同規則） ── */
function parseVideoUrl(url) {
  let u;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\./, '');
  if (['youtube.com', 'm.youtube.com', 'youtu.be', 'youtube-nocookie.com'].includes(host)) {
    let id = null;
    if (host === 'youtu.be') id = u.pathname.slice(1).split('/')[0] || null;
    else if (u.pathname.startsWith('/watch')) id = u.searchParams.get('v');
    else id = u.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?]+)/)?.[1] ?? null;
    return id ? { provider: 'youtube', id } : null;
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    // 與 src/data/queries.ts parseVideoUrl 同規則（依路徑結構，不把 /user123/ 當影片 id）
    const id = u.pathname.match(/^\/(?:video\/|channels\/[^/]+\/|groups\/[^/]+\/videos\/|showcase\/\d+\/video\/)?(\d+)(?:\/[0-9a-f]+)?\/?$/i)?.[1];
    return id ? { provider: 'vimeo', id } : null;
  }
  return null;
}

/* ═══════════════════════════════════════════════════════════════
   contests（src/data/contests.mjs：獲獎肯定的比賽登記表）
   ═══════════════════════════════════════════════════════════════ */
const CONTEST_IDS = new Set();
{
  const where = 'src/data/contests.mjs';
  const nowTaipei = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
  for (const [i, c] of CONTESTS.entries()) {
    const at = `${where} [${i}] ${c?.id ?? ''}`;
    if (!isKebab(c?.id)) err(at, 'id 須為全小寫 kebab-case');
    else if (CONTEST_IDS.has(c.id)) err(at, `id「${c.id}」重複`);
    else CONTEST_IDS.add(c.id);
    if (typeof c.name !== 'string' || !c.name.trim()) err(at, 'name 未填');
    if (!Number.isInteger(c.year)) err(at, 'year 須為整數');
    if (typeof c.organizer !== 'string' || !c.organizer.trim()) err(at, 'organizer 未填');
    if (!isHttp(c.source)) err(at, `source 須為 http(s) 網址（寫出首獎金額的頁面）`);
    if (!isDateStr(c.checkedAt)) err(at, 'checkedAt 須為 "YYYY-MM-DD"');
    else if (c.checkedAt > nowTaipei) err(at, `checkedAt ${c.checkedAt} 在未來`);
    if (c.topPrize !== null) {
      const p = c.topPrize;
      if (!p || typeof p !== 'object') err(at, 'topPrize 須為 { amount, currency, twd } 或 null（首獎無現金）');
      else {
        if (!Number.isFinite(p.amount) || p.amount <= 0) err(at, 'topPrize.amount 須為正數');
        if (!/^[A-Z]{3}$/.test(p.currency ?? '')) err(at, 'topPrize.currency 須為 ISO 4217 三碼大寫');
        if (!Number.isInteger(p.twd) || p.twd <= 0) err(at, 'topPrize.twd 須為正整數（台幣換算）');
        if (p.currency === 'TWD' && p.twd !== p.amount) err(at, 'topPrize 幣別是 TWD 時，twd 應等於 amount');
      }
    }
  }
}

/** 距今天數（台北日期） */
function daysSince(dateStr) {
  const today = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
  return Math.round((Date.parse(today) - Date.parse(dateStr)) / 86_400_000);
}

/* ═══════════════════════════════════════════════════════════════
   creators
   ═══════════════════════════════════════════════════════════════ */
const creators = new Map(); // id → { data, draft }

for (const name of readdirSync(DIR.creators).sort()) {
  if (skipName(name)) continue;
  const full = join(DIR.creators, name);
  if (!statSync(full).isDirectory()) {
    if (name.endsWith('.md')) err(`creators/${name}`, '創作者須放在 creators/<slug>/index.md，不可直接放單檔');
    continue;
  }
  const idx = join(full, 'index.md');
  if (!existsSync(idx)) {
    warn(`creators/${name}/`, '沒有 index.md，Astro 會略過這個資料夾');
    continue;
  }
  for (const extra of listMd(full)) {
    if (extra !== 'index.md') err(`creators/${name}/${extra}`, '資料夾內只能有 index.md（其他 .md 會被當成另一筆條目）');
  }

  const where = `creators/${name}/index.md`;
  const e = readEntry(idx);
  if (e.parseError) {
    err(where, e.parseError);
    continue;
  }
  const { data, raw, body } = e;
  const draft = data.draft === true;
  creators.set(name, { data, draft });

  if (data.slug !== name) err(where, `資料夾名「${name}」≠ slug「${data.slug ?? '（未填）'}」`);
  else if (!isKebab(name)) err(where, `slug「${name}」須為全小寫 kebab-case`);

  if (!Number.isInteger(data.no) || data.no < 1) err(where, `no 須為正整數（目前：${JSON.stringify(data.no)}）`);
  if (typeof data.name !== 'string' || !data.name.trim()) err(where, 'name 未填');
  if (typeof data.tagline !== 'string' || !data.tagline.trim()) err(where, 'tagline 未填');
  else if (data.tagline.length > TAGLINE_MAX) err(where, `tagline 超過 ${TAGLINE_MAX} 字（${data.tagline.length} 字）`);
  if (typeof data.bio !== 'string' || !data.bio.trim()) err(where, 'bio 未填');
  else if (data.bio.length < 80) warn(where, `bio 只有 ${data.bio.length} 字，建議 150–250 字`);
  if (typeof data.portraitAlt !== 'string' || !data.portraitAlt.trim()) err(where, 'portraitAlt 未填');

  const tools = checkVocab(where, 'tools', data.tools, TOOLS, 'src/data/tools.ts', { required: true });
  checkVocab(where, 'genres', data.genres, GENRES, 'src/data/genres.ts', { required: true });
  checkVocab(where, 'categories', data.categories, CREATOR_CATEGORIES, 'src/data/creator-categories.ts', { required: true });
  checkImage(where, full, 'portrait', data.portrait);

  checkDateQuoted(where, raw, 'listedAt', { required: true });
  checkDateQuoted(where, raw, 'updatedAt');
  if (isDateStr(data.listedAt) && isDateStr(data.updatedAt) && data.updatedAt < data.listedAt) {
    warn(where, `updatedAt（${data.updatedAt}）早於 listedAt（${data.listedAt}）`);
  }

  if (data.sameAs !== undefined) {
    if (typeof data.sameAs !== 'object' || data.sameAs === null || Array.isArray(data.sameAs)) err(where, `sameAs 須為物件（${SAME_AS_KEYS.join(' / ')}）`);
    else {
      for (const [k, v] of Object.entries(data.sameAs)) {
        if (!SAME_AS_KEYS.includes(k)) err(where, `sameAs.${k} 不是可用的 key（${SAME_AS_KEYS.join(' / ')}）；要新平台先加進 src/content.config.ts`);
        else if (!isHttp(v)) err(where, `sameAs.${k} 不是 http(s) URL：${JSON.stringify(v)}`);
      }
    }
  }
  if (data.email !== undefined && !(typeof data.email === 'string' && /^[^\s@:]+@[^\s@]+\.[^\s@]+$/.test(data.email))) {
    err(where, `email 須為純信箱位址（如 name@example.com，不加 mailto:）：${JSON.stringify(data.email)}`);
  }
  if (Array.isArray(data.awards)) {
    data.awards.forEach((a, i) => {
      if (!a || typeof a !== 'object' || !Number.isInteger(a.year) || typeof a.title !== 'string' || typeof a.result !== 'string') {
        err(where, `awards[${i}] 須為 { year: 數字, title, result, status }`);
        return;
      }
      if (!WORK_AWARD_STATUSES.includes(a.status)) {
        err(where, `awards[${i}].status「${a.status ?? '（未填）'}」不合法（${WORK_AWARD_STATUSES.join(' / ')}）`);
      }
      if (a.contest !== undefined) {
        if (!CONTEST_IDS.has(a.contest)) err(where, `awards[${i}].contest「${a.contest}」不在 src/data/contests.mjs`);
        else if (a.status !== 'winner') warn(where, `awards[${i}] 不是 winner，contest「${a.contest}」不會用來判定獲獎肯定`);
      }
    });
  }

  /* 社群影響力：只記達門檻的平台，帳號須列在 sameAs */
  if (data.audience !== undefined) {
    if (!Array.isArray(data.audience)) err(where, 'audience 須為陣列');
    else {
      const seen = new Set();
      data.audience.forEach((a, i) => {
        if (!a || typeof a !== 'object') {
          err(where, `audience[${i}] 須為 { platform, count, checkedAt }`);
          return;
        }
        if (!(a.platform in AUDIENCE_PLATFORMS)) err(where, `audience[${i}].platform「${a.platform}」不合法（${Object.keys(AUDIENCE_PLATFORMS).join(' / ')}）`);
        else if (!data.sameAs?.[a.platform]) err(where, `audience[${i}].platform「${a.platform}」沒有列在 sameAs，讀者無從查證`);
        if (seen.has(a.platform)) err(where, `audience 的「${a.platform}」重複`);
        seen.add(a.platform);
        if (!Number.isInteger(a.count) || a.count < 1) err(where, `audience[${i}].count 須為正整數（目前：${JSON.stringify(a.count)}）`);
        else if (a.count < AUDIENCE_MIN) warn(where, `audience[${i}] ${a.platform} ${a.count} 低於門檻 ${AUDIENCE_MIN}，標章不會顯示；請刪掉這筆或更新人數`);
        if (!isDateStr(a.checkedAt)) err(where, `audience[${i}].checkedAt 須為加引號的 "YYYY-MM-DD"（目前：${JSON.stringify(a.checkedAt)}）`);
        else if (daysSince(a.checkedAt) > AUDIENCE_STALE_DAYS) warn(where, `audience[${i}] ${a.platform} 已 ${daysSince(a.checkedAt)} 天沒重查（每季一次，上限 ${AUDIENCE_STALE_DAYS} 天）`);
      });
    }
  }

  checkToolMentions(where, tools, `${data.tagline ?? ''}\n${data.bio ?? ''}\n${body}`);
}

/* 編號：不可重複、不可跳號（含 draft，編號在收錄時就固定） */
{
  const byNo = new Map();
  for (const [id, c] of creators) {
    if (!Number.isInteger(c.data.no) || c.data.no < 1) continue;
    if (!byNo.has(c.data.no)) byNo.set(c.data.no, []);
    byNo.get(c.data.no).push(id);
  }
  for (const [no, ids] of [...byNo].sort((a, b) => a[0] - b[0])) {
    if (ids.length > 1) err('creators', `編號 No.${no} 重複：${ids.join('、')}`);
  }
  const max = Math.max(0, ...byNo.keys());
  const missing = [];
  for (let n = 1; n <= max; n++) if (!byNo.has(n)) missing.push(n);
  if (missing.length) err('creators', `編號跳號：缺 No.${missing.join('、No.')}（共 ${creators.size} 位，編號應為 1..${creators.size} 連續）`);
}

/* ═══════════════════════════════════════════════════════════════
   works
   ═══════════════════════════════════════════════════════════════ */
const works = [];
const videoSeen = new Map(); // provider:id → [work ids]

for (const file of listMd(DIR.works)) {
  const id = basename(file, '.md');
  const where = `works/${file}`;
  const e = readEntry(join(DIR.works, file));
  if (e.parseError) {
    err(where, e.parseError);
    continue;
  }
  const { data, raw, body } = e;
  const draft = data.draft === true;
  works.push({ id, data, draft });

  if (data.slug !== id) err(where, `檔名「${id}」≠ slug「${data.slug ?? '（未填）'}」`);
  else if (!isKebab(id)) err(where, `slug「${id}」須為全小寫 kebab-case`);
  if (typeof data.title !== 'string' || !data.title.trim()) err(where, 'title 未填');
  if (!Number.isInteger(data.year)) err(where, `year 須為整數（目前：${JSON.stringify(data.year)}）`);

  checkCreatorRefs(where, data.creators, creators, { required: true, isDraft: draft });

  if (typeof data.genre !== 'string') err(where, 'genre 未填（單一值）');
  else if (!GENRES.has(data.genre)) err(where, `genre「${data.genre}」不在受控詞彙（src/data/genres.ts）`);
  const tools = checkVocab(where, 'tools', data.tools, TOOLS, 'src/data/tools.ts');
  if (!tools.length) warn(where, 'tools 是空的：作品頁不顯示「使用工具」，查到工具佐證後再補');

  checkImage(where, DIR.works, 'thumb', data.thumb);
  if (typeof data.thumbAlt !== 'string' || !data.thumbAlt.trim()) err(where, 'thumbAlt 未填');
  else if (/^TODO\b/i.test(data.thumbAlt.trim())) warn(where, 'thumbAlt 還是 TODO');

  if (typeof data.videoUrl !== 'string') err(where, 'videoUrl 未填');
  else {
    const v = parseVideoUrl(data.videoUrl);
    if (!v) err(where, `videoUrl 不是可辨識的 YouTube / Vimeo 網址：${data.videoUrl}`);
    else if (!draft) {
      const key = `${v.provider}:${v.id}`;
      if (!videoSeen.has(key)) videoSeen.set(key, []);
      videoSeen.get(key).push(id);
    }
  }

  checkDateQuoted(where, raw, 'releasedAt');
  if (isDateStr(data.releasedAt) && Number.isInteger(data.year) && Number(data.releasedAt.slice(0, 4)) !== data.year) {
    warn(where, `year（${data.year}）與 releasedAt（${data.releasedAt}）年份不一致`);
  }
  if (data.durationSec !== undefined && (!Number.isInteger(data.durationSec) || data.durationSec <= 0)) err(where, 'durationSec 須為正整數秒數');

  if (typeof data.synopsis !== 'string' || !data.synopsis.trim()) err(where, 'synopsis 未填');
  else if (/^TODO\b/i.test(data.synopsis.trim())) warn(where, 'synopsis 還是 TODO（new-work.mjs 骨架尚未補完）');
  else if (data.synopsis.length < 40) warn(where, `synopsis 只有 ${data.synopsis.length} 字，建議 100–200 字`);

  if (data.awards !== undefined && !Array.isArray(data.awards)) {
    err(where, 'awards 須為陣列');
  } else if (Array.isArray(data.awards)) {
    data.awards.forEach((award, i) => {
      if (!award || typeof award !== 'object' || Array.isArray(award)) {
        err(where, `awards[${i}] 須為 { year, title, result, status }`);
        return;
      }
      if (!Number.isInteger(award.year)) err(where, `awards[${i}].year 須為整數`);
      if (typeof award.title !== 'string' || !award.title.trim()) err(where, `awards[${i}].title 未填`);
      if (typeof award.result !== 'string' || !award.result.trim()) err(where, `awards[${i}].result 未填`);
      if (!WORK_AWARD_STATUSES.includes(award.status)) {
        err(where, `awards[${i}].status「${award.status ?? '（未填）'}」不合法（${WORK_AWARD_STATUSES.join(' / ')}）`);
      }
    });
  }

  if (data.press !== undefined && !Array.isArray(data.press)) {
    err(where, 'press 須為陣列');
  } else if (Array.isArray(data.press)) {
    const pressUrls = new Set();
    data.press.forEach((item, i) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        err(where, `press[${i}] 須為 { outlet, title, url, date? }`);
        return;
      }
      if (typeof item.outlet !== 'string' || !item.outlet.trim()) err(where, `press[${i}].outlet 未填`);
      if (typeof item.title !== 'string' || !item.title.trim()) err(where, `press[${i}].title 未填`);
      if (!isHttp(item.url)) err(where, `press[${i}].url 不是 http(s) URL：${JSON.stringify(item.url)}`);
      else if (pressUrls.has(item.url)) warn(where, `press 有重複的連結：${item.url}`);
      else pressUrls.add(item.url);
      /* 沒加引號的日期會被 YAML 轉成 Date 物件，zod 的 z.string() 會在 build 時炸 */
      if (item.date !== undefined && !isDateStr(item.date)) {
        err(where, `press[${i}].date 須為加引號的 "YYYY-MM-DD"（目前：${JSON.stringify(item.date)}）`);
      }
    });
  }

  checkToolMentions(where, tools, `${data.title ?? ''}\n${data.synopsis ?? ''}\n${data.note ?? ''}\n${body}`);
}

for (const [key, ids] of videoSeen) {
  if (ids.length > 1) warn('works', `同一支影片（${key}）出現在多部作品：${ids.join('、')}`);
}

/* 代表作：featuredWork 須指向該創作者名下的作品 */
for (const [id, c] of creators) {
  const fw = c.data.featuredWork;
  if (fw === undefined || fw === null) continue;
  const where = `creators/${id}/index.md`;
  const w = works.find((x) => x.id === fw);
  if (!w) err(where, `featuredWork「${fw}」找不到這部作品`);
  else if (!(Array.isArray(w.data.creators) && w.data.creators.includes(id))) err(where, `featuredWork「${fw}」的 creators 不含 ${id}`);
}

/* headline：非 draft 恰好一部 */
{
  const headlines = works.filter((w) => !w.draft && w.data.headline === true).map((w) => w.id);
  if (headlines.length > 1) err('works', `headline: true 有 ${headlines.length} 部（${headlines.join('、')}），全站只能一部`);
  else if (headlines.length === 0 && works.length) warn('works', 'headline: true 一部都沒有，首頁頭條會退回最新作品');
}

/* 創作者標了某個類型、但站上該類型 0 部作品 → /genre/<slug>/ 不會建頁
   （創作者頁的該 chip 會退成不可點；這裡提醒編輯補作品或拿掉標記） */
{
  const genreWorkCount = new Map();
  for (const w of works.filter((x) => !x.draft)) {
    const g = w.data.genre;
    if (g) genreWorkCount.set(g, (genreWorkCount.get(g) ?? 0) + 1);
  }
  for (const [id, c] of creators) {
    if (c.draft) continue;
    for (const g of Array.isArray(c.data.genres) ? c.data.genres : []) {
      if (GENRES.has(g) && (genreWorkCount.get(g) ?? 0) === 0) {
        warn(`creators/${id}/index.md`, `標了類型「${g}」但站上該類型 0 部作品，/genre/${g}/ 不會建頁`);
      }
    }
  }
}

/* ═══════════════════════════════════════════════════════════════
   posts
   ═══════════════════════════════════════════════════════════════ */
const posts = [];
const urlSlugSeen = new Map();
const seriesSeen = new Map();

for (const folder of listDirs(DIR.posts)) {
  const full = join(DIR.posts, folder);
  const idx = join(full, 'index.md');
  if (!existsSync(idx)) {
    warn(`posts/${folder}/`, '沒有 index.md，Astro 會略過這個資料夾');
    continue;
  }
  for (const extra of listMd(full)) {
    if (extra !== 'index.md') err(`posts/${folder}/${extra}`, '資料夾內只能有 index.md（其他 .md 會被當成另一篇）');
  }
  const where = `posts/${folder}/index.md`;
  const e = readEntry(idx);
  if (e.parseError) {
    err(where, e.parseError);
    continue;
  }
  const { data, raw, body } = e;
  const draft = data.draft === true;
  posts.push({ id: folder, data, draft });
  // FAQ 版式：`**答：**答覆` 的結尾 ** 緊接中文不算 right-flanking，Markdown 會以字面星號渲染
  if (/\*\*(?:答|作者|編輯部|圖鑑編輯部|A\d*)[：:]\*\*(?!\s)/.test(body)) {
    err(where, 'FAQ 答覆請寫成 `**答**：答覆`（冒號放在粗體外），`**答：**答覆` 不會渲染成粗體');
  }

  if (typeof data.urlSlug !== 'string' || !isKebab(data.urlSlug)) err(where, `urlSlug 須為全小寫 kebab-case（目前：${JSON.stringify(data.urlSlug)}）`);
  else {
    if (data.urlSlug !== folder) warn(where, `資料夾名「${folder}」≠ urlSlug「${data.urlSlug}」，建議一致`);
    if (!urlSlugSeen.has(data.urlSlug)) urlSlugSeen.set(data.urlSlug, []);
    urlSlugSeen.get(data.urlSlug).push(folder);
  }

  if (!POST_TYPES.includes(data.type)) err(where, `type「${data.type}」不合法（${POST_TYPES.join(' / ')}）`);
  if (data.level !== undefined && !LEVELS.includes(data.level)) err(where, `level「${data.level}」不合法（${LEVELS.join(' / ')}）`);
  if (typeof data.title !== 'string' || !data.title.trim()) err(where, 'title 未填');
  if (typeof data.author !== 'string' || !data.author.trim()) err(where, 'author 未填');
  if (!Number.isInteger(data.readMin) || data.readMin <= 0) err(where, 'readMin 須為正整數');

  if (typeof data.excerpt !== 'string' || !data.excerpt.trim()) err(where, 'excerpt 未填');
  else if (data.excerpt.length > EXCERPT_MAX) err(where, `excerpt 超過 ${EXCERPT_MAX} 字（${data.excerpt.length} 字）`);

  checkCreatorRefs(where, data.creators, creators, { required: false, isDraft: draft });
  checkImage(where, full, 'cover', data.cover);
  if (typeof data.coverAlt !== 'string' || !data.coverAlt.trim()) err(where, 'coverAlt 未填');

  checkDateQuoted(where, raw, 'date', { required: true });
  checkDateQuoted(where, raw, 'updated');
  if (isDateStr(data.date) && isDateStr(data.updated) && data.updated < data.date) warn(where, `updated（${data.updated}）早於 date（${data.date}）`);

  const tools = checkVocab(where, 'tools', data.tools, TOOLS, 'src/data/tools.ts');
  checkToolMentions(where, tools, `${data.title ?? ''}\n${data.excerpt ?? ''}\n${body}`);

  // 系列：id 要在 src/data/series.mjs 登記，part 落在 1..total
  if (data.series !== undefined) {
    const s = data.series;
    const def = s && SERIES[s.id];
    if (!def) err(where, `series.id「${s?.id}」沒有在 src/data/series.mjs 登記`);
    else if (!Number.isInteger(s.part) || s.part < 1 || s.part > def.total) err(where, `series.part 須為 1–${def.total} 的整數（目前：${JSON.stringify(s.part)}）`);
    else if (!draft) {
      const key = `${s.id}#${s.part}`;
      if (!seriesSeen.has(key)) seriesSeen.set(key, []);
      seriesSeen.get(key).push(folder);
    }
  }
}

for (const [slug, folders] of urlSlugSeen) {
  if (folders.length > 1) err('posts', `urlSlug「${slug}」重複：${folders.join('、')}（路由會互相覆蓋）`);
}
for (const [key, folders] of seriesSeen) {
  if (folders.length > 1) err('posts', `系列 ${key.replace('#', ' 第 ')} 篇重複：${folders.join('、')}`);
}

/* ═══════════════════════════════════════════════════════════════
   events
   ═══════════════════════════════════════════════════════════════ */
const events = [];

for (const file of listMd(DIR.events)) {
  const id = basename(file, '.md');
  const where = `events/${file}`;
  const e = readEntry(join(DIR.events, file));
  if (e.parseError) {
    err(where, e.parseError);
    continue;
  }
  const { data, raw } = e;
  events.push({ id, data, draft: data.draft === true });

  if (data.slug !== id) err(where, `檔名「${id}」≠ slug「${data.slug ?? '（未填）'}」`);
  else if (!isKebab(id)) err(where, `slug「${id}」須為全小寫 kebab-case`);
  if (!EVENT_KINDS.includes(data.kind)) err(where, `kind「${data.kind}」不合法（${EVENT_KINDS.join(' / ')}）`);
  if (typeof data.title !== 'string' || !data.title.trim()) err(where, 'title 未填');
  if (typeof data.location !== 'string' || !data.location.trim()) err(where, 'location 未填（線上活動填「線上」）');
  if (typeof data.organizer !== 'string' || !data.organizer.trim()) err(where, 'organizer 未填');
  if (typeof data.summary !== 'string' || !data.summary.trim()) err(where, 'summary 未填');

  checkDateQuoted(where, raw, 'startDate', { required: true });
  checkDateQuoted(where, raw, 'endDate');
  checkDateQuoted(where, raw, 'deadline');
  if (isDateStr(data.startDate)) {
    if (isDateStr(data.endDate) && data.endDate < data.startDate) err(where, `endDate（${data.endDate}）早於 startDate（${data.startDate}）—— 時效性引擎會把活動判成已結束`);
    if (isDateStr(data.deadline) && data.deadline > data.startDate) warn(where, `deadline（${data.deadline}）晚於 startDate（${data.startDate}），請確認`);
  }

  checkImage(where, DIR.events, 'cover', data.cover);
  if (typeof data.coverAlt !== 'string' || !data.coverAlt.trim()) err(where, 'coverAlt 未填');
  // officialUrl 可省略（社群自辦、沒有對外官網的活動，頁面就不放官網按鈕）；有填就必須是 http(s)
  if (data.officialUrl !== undefined && !isHttp(data.officialUrl)) err(where, `officialUrl 不是 http(s) URL：${JSON.stringify(data.officialUrl)}`);
  if (data.isOnline === true && data.location !== '線上') warn(where, 'isOnline: true 但 location 不是「線上」');
  if (data.isOnline !== true && data.location === '線上') warn(where, 'location 為「線上」但沒有 isOnline: true');
  if (data.country !== undefined && !/^[A-Z]{2}$/.test(String(data.country))) err(where, `country「${data.country}」須為 ISO 3166-1 兩碼大寫（如 JP）`);
  if (data.currency !== undefined && !/^[A-Z]{3}$/.test(String(data.currency))) err(where, `currency「${data.currency}」須為 ISO 4217 三碼大寫（如 USD）`);
  if (data.country !== undefined && data.country !== 'TW' && data.currency === undefined && /\d/.test(String(data.fee ?? ''))) {
    warn(where, `海外活動（country: ${data.country}）的 fee 含金額但沒填 currency，Event schema 會標成 TWD`);
  }
}

/* ═══════════════════════════════════════════════════════════════
   瀏覽器端工具：檔案不會上傳
   頁面寫著「圖片／影片不會上傳、工具操作不送統計」，這裡把承諾變成檢查：
   工具資料夾的程式碼（去掉註解後）不得有網路請求或外部網址，工具頁不得有 data-ga-cta
   ═══════════════════════════════════════════════════════════════ */
const PRIVATE_TOOLS = [
  { dir: join(ROOT, 'src', 'scripts', 'denoise'), page: join(ROOT, 'src', 'pages', 'resource', 'ai-image-denoise.astro') },
  { dir: join(ROOT, 'src', 'scripts', 'colormatch'), page: join(ROOT, 'src', 'pages', 'resource', 'ai-video-color-match.astro') },
];
const NETWORK_PATTERNS = [
  [/\bfetch\s*\(/, 'fetch('],
  [/XMLHttpRequest/, 'XMLHttpRequest'],
  [/sendBeacon/, 'sendBeacon'],
  [/\bWebSocket\b/, 'WebSocket'],
  [/\bEventSource\b/, 'EventSource'],
  [/importScripts\s*\(/, 'importScripts('],
  [/https?:\/\//, '外部網址'],
];
/** 去掉 // 與 /* *\/ 註解，字串內容保留（網址寫在字串裡也要抓到） */
function stripComments(src) {
  let out = '';
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    const n = src[i + 1];
    if (c === '/' && n === '/') {
      while (i < src.length && src[i] !== '\n') i++;
      out += '\n';
    } else if (c === '/' && n === '*') {
      i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) {
        if (src[i] === '\n') out += '\n';
        i++;
      }
      i++;
    } else if (c === "'" || c === '"' || c === '`') {
      out += c;
      for (i++; i < src.length && src[i] !== c; i++) {
        out += src[i];
        if (src[i] === '\\') out += src[++i] ?? '';
      }
      out += c;
    } else out += c;
  }
  return out;
}
for (const tool of PRIVATE_TOOLS) {
  if (!existsSync(tool.dir)) continue;
  for (const name of readdirSync(tool.dir)) {
    if (!/\.(m?js|ts)$/.test(name)) continue;
    const rel = `src/scripts/${basename(tool.dir)}/${name}`;
    const lines = stripComments(readFileSync(join(tool.dir, name), 'utf-8')).split('\n');
    lines.forEach((line, i) => {
      for (const [re, label] of NETWORK_PATTERNS) {
        if (re.test(line)) err(`${rel}:${i + 1}`, `出現 ${label}：這個工具承諾檔案不會離開瀏覽器，不能有網路請求或外部網址`);
      }
    });
  }
  // 只看標籤裡的屬性（頁首註解提到 data-ga-cta 不算）
  if (existsSync(tool.page) && /<[^>]*\sdata-ga-cta\b[^>]*>/.test(readFileSync(tool.page, 'utf-8'))) {
    err(`src/pages/resource/${basename(tool.page)}`, '工具頁不能有 data-ga-cta：頁面承諾工具操作不送統計');
  }
}

/* ═══════════════════════════════════════════════════════════════
   輸出
   ═══════════════════════════════════════════════════════════════ */
const errors = problems.filter((p) => p.level === 'error');
const warnings = problems.filter((p) => p.level === 'warn');

console.log(`${bold('內容檢核')} ${dim('src/content/**')}`);
console.log(dim(`受控詞彙：${TOOLS.size} 個工具、${GENRES.size} 種作品類型、${CREATOR_CATEGORIES.size} 種創作者分類；enum：kind ${EVENT_KINDS.length}、type ${POST_TYPES.length}、level ${LEVELS.length}`));
console.log('');

for (const p of problems) {
  if (p.level === 'warn' && QUIET) continue;
  const mark = p.level === 'error' ? red('✗') : yellow('⚠');
  console.log(`${mark} ${cyan(p.where)}  ${p.msg}`);
}
if (problems.length && !(QUIET && !errors.length)) console.log('');

/* 統計 */
const today = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
const live = {
  creators: [...creators.values()].filter((c) => !c.draft),
  works: works.filter((w) => !w.draft),
  posts: posts.filter((p) => !p.draft),
  events: events.filter((e) => !e.draft),
};
const drafts = creators.size + works.length + posts.length + events.length - Object.values(live).reduce((n, a) => n + a.length, 0);
const postsOf = (t) => live.posts.filter((p) => p.data.type === t).length;
const interviews = postsOf('interview');
const evStatus = { upcoming: 0, ongoing: 0, past: 0 };
for (const ev of live.events) {
  const { startDate: s, endDate } = ev.data;
  if (!isDateStr(s)) continue;
  const last = isDateStr(endDate) ? endDate : s;
  evStatus[last < today ? 'past' : s > today ? 'upcoming' : 'ongoing']++;
}
const toolCounts = new Map();
for (const w of live.works) for (const t of new Set(Array.isArray(w.data.tools) ? w.data.tools : [])) toolCounts.set(t, (toolCounts.get(t) ?? 0) + 1);
const toolsUsed = [...toolCounts.keys()].filter((t) => TOOLS.has(t)).length;
const toolsWithPage = [...toolCounts].filter(([t, n]) => TOOLS.has(t) && n >= MIN_TOOL_WORKS).length;

console.log(
  `${bold('統計')} ${live.creators.length} 位創作者 · ${live.works.length} 部作品 · ${live.posts.length} 篇文章（專欄 ${postsOf('column')}／訪談 ${interviews}／教學 ${postsOf('tutorial')}）· ` +
    `${live.events.length} 個活動（即將 ${evStatus.upcoming}／進行中 ${evStatus.ongoing}／已結束 ${evStatus.past}，以台北 ${today} 計）` +
    (drafts ? dim(` · 另有 ${drafts} 筆 draft`) : ''),
);
console.log(dim(`     工具：${toolsUsed}/${TOOLS.size} 個受控詞彙有作品，${toolsWithPage} 個達建頁門檻（≥ ${MIN_TOOL_WORKS} 部）`));
{
  const recs = live.creators.map((c) => getRecognition(c.data));
  const n = (k) => recs.filter((r) => r.keys.includes(k)).length;
  const unmatched = live.creators.flatMap((c) => (Array.isArray(c.data.awards) ? c.data.awards : [])).filter((a) => a?.status === 'winner' && !a.contest).length;
  console.log(
    dim(
      `     肯定標章：獲獎肯定 ${n('award')} 位、社群影響力 ${n('audience')} 位、任一 ${recs.filter((r) => r.keys.length).length} 位；` +
        `比賽登記表 ${CONTESTS.length} 筆，${unmatched} 筆得獎紀錄還沒對應比賽（不列入判定）`,
    ),
  );
}
console.log('');

if (errors.length) {
  console.log(`${red('✗')} ${red(`${errors.length} 項錯誤`)}${warnings.length ? `、${yellow(`${warnings.length} 項警告`)}` : ''}${dim(' — 修正後再上稿')}`);
  process.exit(1);
}
if (warnings.length) console.log(`${green('✓')} 無錯誤，${yellow(`${warnings.length} 項警告`)}${QUIET ? dim('（拿掉 --quiet 看細節）') : ''}`);
else console.log(`${green('✓')} 全部通過`);
process.exit(0);
