#!/usr/bin/env node
/**
 * scripts/watch-youtube.mjs — 每週巡檢：收錄者 YouTube 頻道的新片
 *
 * 1. 讀 docs/monitoring/youtube-channels.json 的頻道清單，逐一抓 RSS（feeds/videos.xml）。
 *    RSS 常回 503，抓不到時改讀頻道的「全部上傳」播放清單（UU…，長片與 Shorts 都在，
 *    日期由「5d ago」推算、會附片長）。
 * 2. 列出最近 N 天上傳、而且還沒建成 work 的影片（每個頻道預設最多列 5 支）。
 * 3. 順便列出：超過 180 天沒有新片的頻道、抓不到的頻道（可能改名或刪除）、
 *    sameAs 上有 YouTube 卻不在清單裡的創作者、沒有 YouTube 的創作者。
 *
 * 用法
 *   npm run watch:youtube                    # 最近 14 天
 *   npm run watch:youtube -- --days 8
 *   npm run watch:youtube -- --only pound,fufu
 *   npm run watch:youtube -- --max 0         # 每個頻道的新片全部列出（預設最多 5 支）
 *   npm run watch:youtube -- --opml          # 依清單重新產生 docs/monitoring/youtube-feeds.opml（不連網）
 *
 * 只產報告，不改任何內容檔。巡檢流程見 docs/monitoring/README.md。
 */
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHANNELS_FILE = join(ROOT, 'docs', 'monitoring', 'youtube-channels.json');
const OPML_FILE = join(ROOT, 'docs', 'monitoring', 'youtube-feeds.opml');
const CREATORS_DIR = join(ROOT, 'src', 'content', 'creators');
const WORKS_DIR = join(ROOT, 'src', 'content', 'works');

const argv = process.argv.slice(2);
const argValue = (name) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
};
const DAYS = Number(argValue('--days') ?? 14);
const STALE_DAYS = Number(argValue('--stale-days') ?? 180);
const MAX = Number(argValue('--max') ?? 5);
const ONLY = argValue('--only') ? new Set(argValue('--only').split(',').filter(Boolean)) : null;
const OPML = argv.includes('--opml');

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const DAY_MS = 86_400_000;
const taipeiDate = (t) => new Date(t + 8 * 3600 * 1000).toISOString().slice(0, 10);
const TODAY = taipeiDate(Date.now());
const daysBefore = (n) => taipeiDate(Date.parse(TODAY) - n * DAY_MS);
const CUTOFF = daysBefore(DAYS);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ── 站上資料 ─────────────────────────────────── */

function frontmatter(file) {
  const m = readFileSync(file, 'utf-8').match(/^---\r?\n([\s\S]*?)\r?\n---/);
  return m ? yaml.load(m[1]) : {};
}

const creators = new Map(
  readdirSync(CREATORS_DIR)
    .filter((n) => !n.startsWith('.') && !n.startsWith('_') && existsSync(join(CREATORS_DIR, n, 'index.md')))
    .map((slug) => [slug, frontmatter(join(CREATORS_DIR, slug, 'index.md'))]),
);

const VIDEO_ID = /(?:[?&]v=|youtu\.be\/|\/shorts\/|\/embed\/|\/live\/)([A-Za-z0-9_-]{11})/;
const workVideoIds = new Set(
  readdirSync(WORKS_DIR)
    .filter((n) => n.endsWith('.md') && n !== 'README.md' && !n.startsWith('_'))
    .map((n) => String(frontmatter(join(WORKS_DIR, n)).videoUrl ?? '').match(VIDEO_ID)?.[1])
    .filter(Boolean),
);

const { channels, updated } = JSON.parse(readFileSync(CHANNELS_FILE, 'utf-8'));

const label = (slug) => {
  const c = creators.get(slug);
  return c ? `No.${String(c.no).padStart(3, '0')} ${c.name}` : `${slug}（找不到這位創作者）`;
};
const channelLabel = (ch) => `${ch.creators.map(label).join('、')} — ${ch.title}`;

/* ── OPML ─────────────────────────────────────── */

const xmlEscape = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

if (OPML) {
  const lines = channels.map((ch) => {
    const text = xmlEscape(channelLabel(ch));
    return (
      `      <outline type="rss" text="${text}" title="${text}"` +
      ` xmlUrl="https://www.youtube.com/feeds/videos.xml?channel_id=${ch.id}"` +
      ` htmlUrl="https://www.youtube.com/channel/${ch.id}"/>`
    );
  });
  const opml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<opml version="2.0">',
    '  <head>',
    '    <title>台灣AI影視創作者圖鑑・收錄者 YouTube 頻道</title>',
    `    <dateCreated>${new Date(`${updated}T00:00:00+08:00`).toUTCString()}</dateCreated>`,
    '  </head>',
    '  <body>',
    '    <outline text="台灣AI影視創作者圖鑑" title="台灣AI影視創作者圖鑑">',
    ...lines,
    '    </outline>',
    '  </body>',
    '</opml>',
    '',
  ].join('\n');
  writeFileSync(OPML_FILE, opml);
  console.log(`已寫入 ${OPML_FILE.replace(ROOT + '/', '')}（${channels.length} 個頻道）`);
  process.exit(0);
}

/* ── 清單檢查（不連網） ───────────────────────── */

const normUrl = (u) => {
  let s = String(u).trim();
  try {
    s = decodeURIComponent(s);
  } catch {}
  return s.toLowerCase().replace(/^http:/, 'https:').replace('://youtube.com', '://www.youtube.com').replace(/\/+$/, '');
};
const listed = new Set(channels.map((ch) => normUrl(ch.url)));
const listedIds = new Set(channels.map((ch) => ch.id));

const missing = [];
const noYoutube = [];
for (const [slug, c] of creators) {
  if (c.draft) continue;
  const yt = c.sameAs?.youtube;
  if (!yt) {
    const others = Object.entries(c.sameAs ?? {}).map(([k, v]) => `${k}: ${v}`);
    noYoutube.push(`${label(slug)}${others.length ? `（${others.join('，')}）` : ''}`);
    continue;
  }
  const id = yt.match(/\/channel\/(UC[\w-]+)/)?.[1];
  if (!listed.has(normUrl(yt)) && !(id && listedIds.has(id))) missing.push(`${label(slug)}  ${yt}`);
}
const strangers = [...new Set(channels.flatMap((ch) => ch.creators))].filter((s) => !creators.has(s));

/* ── 抓取 ─────────────────────────────────────── */

async function get(url, lang = 'en-US,en;q=0.9') {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': lang } });
    return { status: res.status, text: res.ok ? await res.text() : '' };
  } catch (e) {
    return { status: 0, text: '', error: e.message };
  }
}

const decodeXml = (s) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, '&');

function parseRss(xml) {
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)]
    .map(([, e]) => ({
      id: e.match(/<yt:videoId>([^<]+)</)?.[1],
      title: decodeXml(e.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? ''),
      date: (() => {
        const p = e.match(/<published>([^<]+)</)?.[1];
        return p ? taipeiDate(Date.parse(p)) : null;
      })(),
      short: (e.match(/<link rel="alternate" href="([^"]+)"/)?.[1] ?? '').includes('/shorts/'),
    }))
    .filter((v) => v.id && v.date);
}

/** ytInitialData 有兩種寫法：<script id="yt-initial-data"> 的 JSON，或 var ytInitialData = {...}; */
function initialData(html) {
  const tag = html.match(/<script[^>]*id="yt-initial-data"[^>]*>([\s\S]*?)<\/script>/);
  if (tag) return JSON.parse(tag[1]);
  const at = html.indexOf('ytInitialData = ');
  if (at < 0) return null;
  const start = html.indexOf('{', at);
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < html.length; i++) {
    const c = html[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === '"') inStr = false;
    } else if (c === '"') inStr = true;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return JSON.parse(html.slice(start, i + 1));
  }
  return null;
}

function collect(node, key, out = []) {
  if (Array.isArray(node)) for (const v of node) collect(v, key, out);
  else if (node && typeof node === 'object')
    for (const [k, v] of Object.entries(node)) {
      if (k === key) out.push(v);
      collect(v, key, out);
    }
  return out;
}

/** 「5d ago」「2 weeks ago」「1mo ago」→ 約略日期 */
function agoToDate(text) {
  const m = text.match(/(\d+)\s*([a-z]+)\s+ago/i);
  if (!m) return null;
  const n = Number(m[1]);
  const u = m[2].toLowerCase();
  const days = u.startsWith('mo') ? 30 : u.startsWith('y') ? 365 : u.startsWith('w') ? 7 : u.startsWith('d') ? 1 : 0;
  return daysBefore(n * days);
}

/** 「全部上傳」播放清單頁：lockupViewModel 的 metadataParts 是 [頻道, 觀看數, "3d ago"]，片長在縮圖徽章 */
function parseUploadsPage(html) {
  const data = initialData(html);
  if (!data) return null;
  return collect(data, 'lockupViewModel')
    .map((l) => {
      const meta = l.metadata?.lockupMetadataViewModel;
      const parts = collect(meta?.metadata, 'metadataParts')
        .flat()
        .map((p) => p?.text?.content ?? '');
      const ago = parts.find((p) => /ago$/i.test(p));
      const length = collect(l.contentImage, 'thumbnailBadgeViewModel')
        .map((b) => b?.text ?? '')
        .find((t) => /^\d+:\d{2}(?::\d{2})?$/.test(t));
      return { id: l.contentId, title: meta?.title?.content ?? '', date: ago ? agoToDate(ago) : null, short: false, length };
    })
    .filter((v) => v.id && v.date);
}

let rssFailStreak = 0;
const RSS_GIVE_UP = 4; // 連續這麼多個頻道 RSS 都失敗，就當 RSS 整個掛了，剩下的直接讀影片頁

async function fetchChannel(ch) {
  if (rssFailStreak < RSS_GIVE_UP) {
    for (let attempt = 0; attempt < 2; attempt++) {
      if (attempt) await sleep(2500);
      const r = await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${ch.id}`);
      if (r.status === 200) {
        rssFailStreak = 0;
        return { mode: 'rss', videos: parseRss(r.text) };
      }
      if (r.status === 404) break; // 可能是頻道不在了，也可能是 RSS 自己的毛病，交給下面的頁面確認
    }
    rssFailStreak++;
  }
  const page = await get(`https://www.youtube.com/playlist?list=UU${ch.id.slice(2)}`);
  const videos = page.status === 200 ? parseUploadsPage(page.text) : null;
  if (videos?.length) return { mode: 'page', videos };
  // 播放清單讀不到時，用頻道頁確認頻道還在不在
  const home = await get(`https://www.youtube.com/channel/${ch.id}`);
  if (home.status === 404) return { mode: 'gone' };
  if (videos) return { mode: 'page', videos }; // 頻道在，只是沒有公開影片
  return {
    mode: 'failed',
    error: page.status === 200 ? '頁面裡找不到 ytInitialData（YouTube 可能又改了格式）' : (page.error ?? `HTTP ${page.status}`),
  };
}

/* ── 主流程 ───────────────────────────────────── */

const targets = ONLY ? channels.filter((ch) => ch.creators.some((s) => ONLY.has(s))) : channels;
console.log(`YouTube 新片巡檢｜${TODAY}｜最近 ${DAYS} 天（${CUTOFF} 起）｜${targets.length} 個頻道\n`);

const fresh = [];
const stale = [];
const gone = [];
const failed = [];
const pageOnly = [];

for (const [i, ch] of targets.entries()) {
  if (i) await sleep(1200);
  process.stderr.write(`\r  ${i + 1}/${targets.length} ${ch.title.slice(0, 30).padEnd(30)}`);
  const r = await fetchChannel(ch);
  if (r.mode === 'gone') {
    gone.push(ch);
    continue;
  }
  if (r.mode === 'failed') {
    failed.push({ ch, error: r.error });
    continue;
  }
  if (r.mode === 'page') pageOnly.push(ch);
  const latest = r.videos.map((v) => v.date).sort().at(-1);
  if (!latest || latest < daysBefore(STALE_DAYS)) stale.push({ ch, latest });
  const items = r.videos
    .filter((v) => v.date >= CUTOFF && !workVideoIds.has(v.id))
    .sort((a, b) => b.date.localeCompare(a.date));
  if (items.length) fresh.push({ ch, items, approx: r.mode === 'page' });
}
process.stderr.write('\r' + ' '.repeat(40) + '\r');

const section = (title) => console.log(`■ ${title}`);

section(`新片（尚未建 work）：${fresh.reduce((n, f) => n + f.items.length, 0)} 支`);
if (!fresh.length) console.log('  （沒有）');
for (const { ch, items, approx } of fresh) {
  console.log(`${channelLabel(ch)}${ch.kind === 'shared' ? '（共用頻道，先確認是不是收錄者的作品）' : ''}`);
  const shown = MAX > 0 ? items.slice(0, MAX) : items;
  for (const v of shown) {
    const url = v.short ? `https://www.youtube.com/shorts/${v.id}` : `https://www.youtube.com/watch?v=${v.id}`;
    const tags = `${v.short ? '[Shorts] ' : ''}${v.length ? `[${v.length}] ` : ''}`;
    console.log(`  ${v.date}${approx ? '約' : '  '}  ${tags}${v.title}\n                ${url}`);
  }
  if (shown.length < items.length) console.log(`  …還有 ${items.length - shown.length} 支（加 --max 0 全部列出）`);
}

console.log('');
section(`超過 ${STALE_DAYS} 天沒有新片`);
if (!stale.length) console.log('  （沒有）');
for (const { ch, latest } of stale) console.log(`  ${channelLabel(ch)}（最新：${latest ?? '讀不到'}）`);

if (gone.length || failed.length) {
  console.log('');
  section('抓不到的頻道');
  for (const ch of gone) console.log(`  頻道不存在（改名或刪除？）：${channelLabel(ch)}  https://www.youtube.com/channel/${ch.id}`);
  for (const { ch, error } of failed) console.log(`  暫時失敗（${error}）：${channelLabel(ch)}`);
}

if (pageOnly.length) {
  console.log('');
  section(`RSS 抓不到、改讀「全部上傳」清單的頻道：${pageOnly.length} 個（日期標「約」，是由「N 天前」推算的）`);
  console.log(`  ${pageOnly.map((ch) => ch.title).join('、')}`);
}

console.log('');
section('清單檢查');
if (missing.length) {
  console.log('  sameAs 上的 YouTube 不在 youtube-channels.json（新收錄忘了加，或 sameAs 已失效）：');
  for (const m of missing) console.log(`    ${m}`);
}
if (strangers.length) console.log(`  清單裡有站上找不到的創作者 slug：${strangers.join('、')}`);
if (noYoutube.length) {
  console.log('  沒有 YouTube 的創作者（要用其他平台追）：');
  for (const n of noYoutube) console.log(`    ${n}`);
}
if (!missing.length && !strangers.length && !noYoutube.length) console.log('  （沒有問題）');
