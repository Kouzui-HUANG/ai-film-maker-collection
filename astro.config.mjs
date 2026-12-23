// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readFileSync, writeFileSync, existsSync, statSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';
import { SITE_ORIGIN, BASE_PATH, SITE_URL } from './site.config.mjs';
import { SITE_META, SECTIONS, readContentIndex } from './src/data/llms-pages.mjs';
import { RESOURCES } from './src/data/resources.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));

// ── llms.txt / llms-full.txt / llms-ctx.txt 自動生成（繼承自 JP¥ ONLINE）────

/** 從建置後的 HTML 提取純文字（保留換行語意） */
function stripHtml(html) {
  const mainMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  let content = mainMatch ? mainMatch[1] : bodyMatch ? bodyMatch[1] : html;

  return content
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[\s\S]*?<\/style>/gi, '')
    .replace(/<div class="look__bar">[\s\S]*?<\/div>/g, '') // 型錄版面的複製／展開鈕，不是內文
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#\d+;/g, '')
    .replace(/&[a-z]+;/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/(\n[ \t]*){3,}/g, '\n\n')
    .trim();
}

/** 將 path 轉成 dist 內的 HTML 檔路徑（dist 內不含 base） */
function pathToHtml(distDir, pagePath) {
  if (pagePath === '/') return join(distDir, 'index.html');
  return join(distDir, pagePath.replace(/^\//, ''), 'index.html');
}

function llmsTxtIntegration() {
  return {
    name: 'llms-txt',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        const distDir = fileURLToPath(dir);
        const allPages = SECTIONS.flatMap((s) => s.pages);

        // 1. llms.txt（目錄）
        let llmsTxt = `# ${SITE_META.name}\n\n> ${SITE_META.description}\n\n`;
        for (const section of SECTIONS) {
          llmsTxt += `## ${section.heading}\n\n`;
          for (const page of section.pages) {
            llmsTxt += `- [${page.title}](${SITE_META.url}${page.path}): ${page.note}\n`;
          }
          llmsTxt += '\n';
        }
        writeFileSync(join(distDir, 'llms.txt'), llmsTxt.trimEnd() + '\n', 'utf-8');

        // 2. llms-full.txt（全文，optional 頁不進）
        let llmsFullTxt = `# ${SITE_META.name}\n\n> ${SITE_META.description}\n\n---\n\n`;
        let count = 0;
        for (const page of allPages) {
          if (page.optional) continue;
          const htmlPath = pathToHtml(distDir, page.path);
          if (!existsSync(htmlPath)) continue;
          const text = stripHtml(readFileSync(htmlPath, 'utf-8'));
          llmsFullTxt += `## ${page.title}\n\nURL: ${SITE_META.url}${page.path}\n\n${text}\n\n---\n\n`;
          count++;
        }
        writeFileSync(join(distDir, 'llms-full.txt'), llmsFullTxt.trimEnd() + '\n', 'utf-8');

        // 3. llms-ctx.txt（XML，CDATA 包覆）
        let llmsCtxTxt = '<documents>\n';
        let i = 1;
        for (const page of allPages) {
          if (page.optional) continue;
          const htmlPath = pathToHtml(distDir, page.path);
          if (!existsSync(htmlPath)) continue;
          const text = stripHtml(readFileSync(htmlPath, 'utf-8'));
          const safeText = text.replace(/]]>/g, ']]]]><![CDATA[>');
          llmsCtxTxt +=
            `<document index="${i}">\n` +
            `<source>${SITE_META.url}${page.path}</source>\n` +
            `<document_content>\n<![CDATA[\n${safeText}\n]]>\n</document_content>\n` +
            `</document>\n`;
          i++;
        }
        llmsCtxTxt += '</documents>\n';
        writeFileSync(join(distDir, 'llms-ctx.txt'), llmsCtxTxt, 'utf-8');

        console.log(`\x1b[32m✓\x1b[0m llms.txt / llms-full.txt / llms-ctx.txt 已生成（全文 ${count} 頁）`);
      },
    },
  };
}

// ── Sitemap <lastmod> 對照表 ─────────────────────────────────────────────
// 規則（由真到仿）：
//   - 創作者頁：updatedAt 優先，否則 listedAt
//   - 作品頁：releasedAt，否則不填
//   - 文章頁：updated 優先，否則 date
//   - 活動頁：不填（時效性頁每日重建，lastmod 反而失真）
//   - 工具資源頁：src/data/resources.mjs 的 updated（試算器的單價、情境都不在 .astro 檔裡，git 日期不準）
//   - 首頁 / 總表 / 列表頁：對應 collection 最新日
//   - 其他靜態頁：對應 .astro 檔的 git last-commit 日（CI 沒有 git 歷史時 fallback 到 mtime）

const STATIC_PAGES = [
  ['/about/', 'src/pages/about.astro'],
  ['/contact/', 'src/pages/contact.astro'],
  ['/privacy/', 'src/pages/privacy.astro'],
];

function gitLastCommitDate(absPath) {
  try {
    const iso = execSync(`git log -1 --format=%cI -- "${absPath}"`, {
      encoding: 'utf-8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return iso ? iso.slice(0, 10) : null;
  } catch {
    return null;
  }
}

function buildLastmodMap() {
  const idx = readContentIndex();
  const map = new Map();
  const latestOf = (arr) => arr.filter(Boolean).sort().reverse()[0] ?? null;

  const creatorDates = [];
  for (const c of idx.creators) {
    const d = String(c.fm.updatedAt ?? c.fm.listedAt ?? '').slice(0, 10);
    if (!d) continue;
    map.set(`${SITE_URL}/creator/${c.id}/`, d);
    creatorDates.push(d);
  }

  const workDates = [];
  for (const w of idx.works) {
    const d = w.fm.releasedAt ? String(w.fm.releasedAt).slice(0, 10) : null;
    if (d) {
      map.set(`${SITE_URL}/work/${w.id}/`, d);
      workDates.push(d);
    }
  }

  const postDates = [];
  for (const p of idx.posts) {
    const d = String(p.fm.updated ?? p.fm.date ?? '').slice(0, 10);
    if (!d) continue;
    map.set(`${SITE_URL}/post/${p.fm.urlSlug ?? p.id}/`, d);
    postDates.push(d);
  }

  const resourceDates = [];
  for (const r of RESOURCES) {
    const d = String(r.updated ?? r.published ?? '').slice(0, 10);
    if (!d) continue;
    map.set(`${SITE_URL}/resource/${r.slug}/`, d);
    resourceDates.push(d);
  }

  const lc = latestOf(creatorDates);
  const lw = latestOf(workDates);
  const lp = latestOf(postDates);
  const lr = latestOf(resourceDates);
  if (lc) map.set(`${SITE_URL}/creators/`, lc);
  if (lw) map.set(`${SITE_URL}/works/`, lw);
  if (lp) map.set(`${SITE_URL}/posts/`, lp);
  if (lr) map.set(`${SITE_URL}/resources/`, lr);
  const latestAll = latestOf([lc, lw, lp]);
  if (latestAll) map.set(`${SITE_URL}/`, latestAll);
  /* /sitemap/ 也列工具資源，所以多算一個 lr */
  const latestSitemap = latestOf([latestAll, lr]);
  if (latestSitemap) map.set(`${SITE_URL}/sitemap/`, latestSitemap);

  for (const [path, file] of STATIC_PAGES) {
    const abs = join(__dirname, file);
    if (!existsSync(abs)) continue;
    const lastmod =
      gitLastCommitDate(abs) || new Date(statSync(abs).mtimeMs).toISOString().slice(0, 10);
    map.set(`${SITE_URL}${path}`, lastmod);
  }

  return map;
}

const lastmodMap = buildLastmodMap();

// ── noindex 頁不進 sitemap ───────────────────────────────────────────────
// /genre/<條目不足>/ 與 /404 輸出 noindex（CONTRACT §7）；同時列在 sitemap 會被 Search Console 判為矛盾。
// 門檻邏輯只在頁面層算一次，這裡直接讀已產出的 HTML 判斷，不重複規則。
let outDir = join(__dirname, 'dist');

function captureOutDir() {
  return {
    name: 'capture-out-dir',
    hooks: {
      'astro:config:done': ({ config }) => {
        outDir = fileURLToPath(config.outDir);
      },
    },
  };
}

function pageIsNoindex(url) {
  if (!url.startsWith(SITE_URL)) return false;
  const file = pathToHtml(outDir, url.slice(SITE_URL.length) || '/');
  if (!existsSync(file)) return false;
  return /<meta name="robots" content="noindex/i.test(readFileSync(file, 'utf-8'));
}

// ── Markdown 表格：補 th scope="col"，並包進 .table-wrap（窄螢幕水平捲動，保留 <table> 語意） ──
function rehypeTables() {
  const walk = (node, parent, index) => {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'element' && node.tagName === 'table') {
      for (const section of node.children ?? []) {
        if (section.type !== 'element' || section.tagName !== 'thead') continue;
        for (const tr of section.children ?? []) {
          for (const th of tr.children ?? []) {
            if (th.type === 'element' && th.tagName === 'th') {
              th.properties = { ...(th.properties ?? {}), scope: th.properties?.scope ?? 'col' };
            }
          }
        }
      }
      if (parent && !(parent.type === 'element' && parent.tagName === 'div' && String(parent.properties?.className ?? '').includes('table-wrap'))) {
        parent.children[index] = {
          type: 'element',
          tagName: 'div',
          properties: { className: ['table-wrap'] },
          children: [node],
        };
      }
      return;
    }
    (node.children ?? []).forEach((child, i) => walk(child, node, i));
  };
  return (tree) => walk(tree, null, 0);
}

// ── Markdown 圖說：獨佔一段、帶 title 的圖片 `![alt](./x.webp "圖說")` → <figure><img><figcaption> ──
// 在 Astro 內建的 rehypeImages 之前執行；img 節點原樣保留，所以本地圖片仍會被最佳化。
// 直式圖（滿版會高過 FIGURE_MAX_H）在 figure 上寫死 max-width，讓圖在延遲載入前就有正確尺寸、不會整欄拉長。
const FIGURE_MAX_H = 760;
const FIGURE_FULL_W = 720;
function rehypeFigures() {
  const isBlank = (n) => n.type === 'text' && !n.value.trim();
  return async (tree, file) => {
    const figures = [];
    const walk = (node) => {
      (node.children ?? []).forEach((child, i) => {
        if (child.type !== 'element') return;
        if (child.tagName === 'p') {
          const kids = (child.children ?? []).filter((n) => !isBlank(n));
          const img = kids[0];
          const title = img?.properties?.title;
          if (kids.length === 1 && img.type === 'element' && img.tagName === 'img' && typeof title === 'string' && title.trim()) {
            const { title: _drop, ...rest } = img.properties;
            img.properties = rest;
            const figure = {
              type: 'element',
              tagName: 'figure',
              properties: {},
              children: [img, { type: 'element', tagName: 'figcaption', properties: {}, children: [{ type: 'text', value: title }] }],
            };
            node.children[i] = figure;
            figures.push({ figure, src: img.properties.src });
            return;
          }
        }
        walk(child);
      });
    };
    walk(tree);
    if (!figures.length || !file.path) return;
    const { default: sharp } = await import('sharp');
    for (const { figure, src } of figures) {
      if (typeof src !== 'string' || /^[a-z]+:|^\//i.test(src)) continue;
      try {
        const { width, height } = await sharp(join(dirname(file.path), decodeURI(src))).metadata();
        const maxW = Math.round((FIGURE_MAX_H * width) / height);
        if (maxW < FIGURE_FULL_W) figure.properties = { className: ['figure--narrow'], style: `max-width: ${maxW}px` };
      } catch {
        /* 讀不到尺寸就照滿版處理 */
      }
    }
  };
}

// ── 型錄版面：`<section class="look">`（一張照片＋說明＋可複製的提示詞）與 `<div class="shots">`（對照圖） ──
// 圖很多的文章用（首例 posts/hairstyle-prompt-catalog）。Markdown 裡只寫標題、圖、說明、```text 提示詞，
// 這裡在建置時補三件事：圖片依實際顯示寬度分檔（srcset／sizes）、放大鈕、複製與展開鈕。
// 互動在 src/scripts/lookbook.ts，樣式在 src/styles/lookbook.css。要排在 rehypeFigures 之後（圖說先變成 figure）。
const LOOK_IMG = {
  look: { widths: [280, 420, 560, 1080], width: 560, sizes: '(max-width: 640px) 40vw, 240px' },
  shots: { widths: [280, 420, 720, 1080], width: 720, sizes: '(max-width: 640px) 45vw, 348px' },
  'shots--one': { widths: [280, 420, 560, 1080], width: 560, sizes: '240px' },
  'shots--wide': { widths: [720, 1080, 1440, 2000], width: 1440, sizes: '(max-width: 768px) calc(100vw - 32px), 720px' },
  'look-sheet': { widths: [480, 720, 1080, 1440], width: 1080, sizes: '(max-width: 768px) calc(100vw - 32px), 720px' },
};
function rehypeLooks() {
  const el = (tagName, properties, children = []) => ({ type: 'element', tagName, properties, children });
  const txt = (value) => ({ type: 'text', value });
  const textOf = (n) => (n.type === 'text' ? n.value : (n.children ?? []).map(textOf).join(''));
  const findImg = (n) => (n.tagName === 'img' ? n : (n.children ?? []).map(findImg).find(Boolean));
  const zoomBtn = (label) =>
    el('button', { type: 'button', className: ['look__zoom'], ariaLabel: `放大：${label}` });

  return async (tree, file) => {
    if (!tree.children.some((n) => n.type === 'raw' && /class="(look|shots|look-sheet)[ "]/.test(n.value))) return;
    const { default: sharp } = await import('sharp');
    let kind = null;
    let id = '';
    let name = '';
    for (const node of tree.children) {
      if (node.type === 'raw') {
        const open = node.value.match(/^<(?:section|div) class="([^"]+)"(?: id="([^"]+)")?/);
        if (open) {
          kind = open[1].split(' ').reverse().find((c) => LOOK_IMG[c]) ?? null;
          id = (open[2] ?? '').replace(/^look-/, '');
        }
        if (/<\/(?:section|div)>\s*$/.test(node.value)) kind = null;
        continue;
      }
      if (!kind || node.type !== 'element') continue;
      if (node.tagName === 'h3') name = textOf(node);

      const img = findImg(node);
      if (img && typeof img.properties.src === 'string') {
        const spec = LOOK_IMG[kind];
        const { width, height } = await sharp(join(dirname(file.path), decodeURI(img.properties.src))).metadata();
        Object.assign(img.properties, {
          widths: spec.widths.filter((w) => w <= width),
          sizes: spec.sizes,
          width: spec.width,
          height: Math.round((spec.width * height) / width),
          quality: 75,
        });
        if (kind === 'look') {
          node.tagName = 'figure';
          node.properties = { className: ['look__shot'] };
          node.children = [img, zoomBtn(name)];
        } else if (kind !== 'look-sheet' && node.tagName === 'figure') {
          node.children.splice(1, 0, zoomBtn(textOf(node)));
        }
        continue;
      }

      if (kind === 'look' && node.tagName === 'pre') {
        const prompt = textOf(node).trim();
        node.tagName = 'div';
        node.properties = { className: ['look__prompt'] };
        node.children = [
          el('pre', { lang: 'en' }, [el('code', {}, [txt(prompt)])]),
          el('div', { className: ['look__bar'] }, [
            el(
              'button',
              { type: 'button', className: ['btn', 'look__copy'], dataGaCta: 'copy_prompt', dataGaLocation: id },
              [txt('複製提示詞')],
            ),
            el('button', { type: 'button', className: ['btn', 'btn--ghost', 'look__more'], ariaExpanded: 'false' }, [
              txt('展開全文'),
            ]),
          ]),
        ];
      }
    }
  };
}

// ── 轉址：站外被截斷或打錯的網址 → 正確頁面 ─────────────────────────────
// GitHub Pages 不能設伺服器端 301，Astro 會在舊路徑產出 0 秒 meta refresh 頁
// （帶 noindex 與 canonical，Google 視同永久轉址；noindex 也讓它不進 sitemap）。
// 只收 Search Console「找不到網頁 (404)」裡真的出現過的網址，鍵值不帶結尾斜線。
const REDIRECTS = {
  // 2026-12-10 GSC 回報：站內與 FB 文案都是完整網址，截斷版來自站外轉貼
  '/post/ai-agent-101-what-': '/post/ai-agent-101-what-is-an-agent/',
};

// https://astro.build/config
export default defineConfig({
  site: SITE_ORIGIN,
  base: BASE_PATH,
  output: 'static',
  redirects: REDIRECTS,
  build: {
    inlineStylesheets: 'auto',
  },
  markdown: {
    rehypePlugins: [rehypeTables, rehypeFigures, rehypeLooks],
  },
  integrations: [
    captureOutDir(),
    llmsTxtIntegration(),
    sitemap({
      // /more/works/<n>.json 是捲動載入的資料端點；404 與 rss 不是可讀頁面
      filter: (page) =>
        // sitemap 套件在有 base 時會多吐一筆「無結尾斜線的站根」，與 `${SITE_URL}/` 重複
        page !== SITE_URL &&
        !page.endsWith('/rss.xml') &&
        !page.includes('/more/') &&
        !page.endsWith('/404/') &&
        !page.endsWith('/404.html'),
      serialize(item) {
        if (pageIsNoindex(item.url)) return undefined; // 回傳 undefined = 排除該筆
        const lastmod = lastmodMap.get(item.url);
        if (lastmod) item.lastmod = lastmod;
        return item;
      },
    }),
  ],
});
