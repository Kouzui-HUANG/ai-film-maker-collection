#!/usr/bin/env node
/**
 * scripts/check-audience.mjs — 「社群影響力」標章的季度重查
 *
 * 1. 逐一抓創作者 sameAs.youtube 的頻道頁，讀公開的訂閱數（YouTube 只公開到三位有效數字，如 10.8K）。
 * 2. 與 frontmatter 的 audience 比對，列出：新達門檻、跌破門檻、人數有變的頻道。
 * 3. 列出 Instagram／Facebook／Threads／X 這些要人工查的帳號（未登入看不到人數，得用瀏覽器登入後看）。
 *
 * 用法
 *   node scripts/check-audience.mjs           # 只列報告，不改檔
 *   node scripts/check-audience.mjs --write   # 把 YouTube 的結果寫回 frontmatter：
 *                                             #   達門檻 → 新增或更新 audience 的 youtube（count、checkedAt＝今天）
 *                                             #   跌破門檻 → 刪掉那筆 youtube
 *   node scripts/check-audience.mjs --only pound,introversify
 *
 * 門檻與平台在 src/data/recognition.mjs；寫完記得 npm run check。
 */
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import { AUDIENCE_MIN, AUDIENCE_PLATFORMS, AUDIENCE_STALE_DAYS, fmtCount } from '../src/data/recognition.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = join(ROOT, 'src', 'content', 'creators');
const argv = process.argv.slice(2);
const WRITE = argv.includes('--write');
const ONLY = (() => {
  const i = argv.indexOf('--only');
  return i >= 0 ? new Set((argv[i + 1] ?? '').split(',').filter(Boolean)) : null;
})();
const TODAY = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';

/** "10.8K" → 10800；"1.2M" → 1200000；"873" → 873 */
function parseAbbrev(s) {
  const m = s.replace(/,/g, '').match(/^([\d.]+)\s*([KkMm]?)$/);
  if (!m) return null;
  const mult = { '': 1, k: 1_000, m: 1_000_000 }[m[2].toLowerCase()];
  return Math.round(Number(m[1]) * mult);
}

async function youtubeSubscribers(url) {
  const res = await fetch(`${url.replace(/\/+$/, '')}/about`, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();
  const m = html.match(/"([\d.,]+\s*[KkMm]?) subscribers?"/);
  if (!m) throw new Error('頁面上找不到訂閱數（頻道可能隱藏了人數）');
  return parseAbbrev(m[1]);
}

function readCreator(slug) {
  const file = join(DIR, slug, 'index.md');
  const raw = readFileSync(file, 'utf-8');
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  return { file, raw, data: m ? yaml.load(m[1]) : {} };
}

/** 把 audience 陣列寫回 frontmatter（整塊替換；沒有就插在 listedAt 前；空陣列就刪掉整塊） */
function writeAudience(file, raw, audience) {
  const block = audience.length
    ? 'audience:\n' +
      audience
        .map((a) => `  - platform: "${a.platform}"\n    count: ${a.count}\n    checkedAt: "${a.checkedAt}"\n`)
        .join('')
    : '';
  let out;
  if (/^audience:\n(?:[ \t]+.*\n)*/m.test(raw)) out = raw.replace(/^audience:\n(?:[ \t]+.*\n)*/m, block);
  else if (!block) return;
  else out = raw.replace(/^listedAt:/m, `${block}listedAt:`);
  writeFileSync(file, out);
}

const daysSince = (d) => Math.round((Date.parse(TODAY) - Date.parse(d)) / 86_400_000);

const slugs = readdirSync(DIR).filter((n) => !n.startsWith('.') && !n.startsWith('_') && existsSync(join(DIR, n, 'index.md')));
const report = { up: [], down: [], changed: [], same: [], below: [], failed: [], manual: [] };

for (const slug of slugs.sort()) {
  if (ONLY && !ONLY.has(slug)) continue;
  const { file, raw, data } = readCreator(slug);
  if (data.draft) continue;
  const name = `${data.name}（${slug}）`;
  const audience = Array.isArray(data.audience) ? data.audience.map((a) => ({ ...a })) : [];

  for (const platform of Object.keys(AUDIENCE_PLATFORMS)) {
    if (platform === 'youtube' || !data.sameAs?.[platform]) continue;
    const cur = audience.find((a) => a.platform === platform);
    report.manual.push(
      `${name}  ${AUDIENCE_PLATFORMS[platform].label}  ${data.sameAs[platform]}` +
        (cur ? `  （已記 ${fmtCount(cur.count)}，${daysSince(cur.checkedAt)} 天前${daysSince(cur.checkedAt) > AUDIENCE_STALE_DAYS ? '，該重查' : ''}）` : ''),
    );
  }

  const yt = data.sameAs?.youtube;
  if (!yt) continue;
  let count;
  try {
    count = await youtubeSubscribers(yt);
  } catch (e) {
    report.failed.push(`${name}  ${yt}  ${e.message}`);
    continue;
  }
  const idx = audience.findIndex((a) => a.platform === 'youtube');
  const prev = idx >= 0 ? audience[idx] : null;
  const line = `${name}  YouTube ${fmtCount(count)}${prev ? `（原記 ${fmtCount(prev.count)}）` : ''}`;

  if (count >= AUDIENCE_MIN) {
    if (!prev) report.up.push(line);
    else if (prev.count !== count) report.changed.push(line);
    else report.same.push(line);
    const entry = { platform: 'youtube', count, checkedAt: TODAY };
    if (idx >= 0) audience[idx] = entry;
    else audience.unshift(entry);
  } else {
    if (prev) report.down.push(line);
    else report.below.push(line);
    if (idx >= 0) audience.splice(idx, 1);
  }
  if (WRITE) writeAudience(file, raw, audience);
}

const section = (title, list) => {
  if (!list.length) return;
  console.log(`\n${title}（${list.length}）`);
  for (const l of list) console.log(`  ${l}`);
};
console.log(`社群影響力重查 ${TODAY}　門檻：單一平台 ${AUDIENCE_MIN.toLocaleString('en-US')}${WRITE ? '　（已寫回 YouTube 結果）' : '　（未寫檔，加 --write 寫回）'}`);
section('新達門檻', report.up);
section('跌破門檻，標章撤下', report.down);
section('人數有變（仍達門檻）', report.changed);
section('不變', report.same);
section('未達門檻', report.below);
section('抓取失敗', report.failed);
section('要人工查的帳號（未登入看不到人數）', report.manual);
