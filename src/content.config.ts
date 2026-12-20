import { defineCollection, reference, z } from 'astro:content';
import { glob } from 'astro/loaders';

/**
 * 四個 collection：creators / works / posts / events
 *
 * 關聯方向只做單向：work → creator、post → creator。
 * creator 不寫作品清單，creator 頁在 build 時反查 works（見 src/data/queries.ts）。
 *
 * entry id 規則（generateId 統一去掉 /index 與 .md）：
 *   creators/<slug>/index.md  → id = <slug>
 *   works/<slug>.md           → id = <slug>
 *   posts/<slug>/index.md     → id = <slug>（路由用 urlSlug）
 *   events/<slug>.md          → id = <slug>
 * 作品 frontmatter 的 creators 陣列填的就是 creator 的資料夾名（= slug）。
 */

const stripId = ({ entry }: { entry: string }) =>
  entry.replace(/\/index\.md$/, '').replace(/\.md$/, '');

/* 日期一律 "YYYY-MM-DD" 字串（frontmatter 要加引號，否則 YAML 會轉成 Date 物件而 build 失敗） */
const dateStr = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, '日期須為 "YYYY-MM-DD" 字串（記得加引號）');

/* ── 創作者：圖鑑主體 ───────────────────────────── */
const creators = defineCollection({
  loader: glob({
    pattern: ['**/*.md', '!**/README.md', '!**/_*.md'],
    base: './src/content/creators',
    generateId: stripId,
  }),
  schema: ({ image }) =>
    z.object({
      no: z.number().int().positive(),       // 圖鑑編號，決定「收錄 No.007」印章
      name: z.string(),                      // 王小明
      nameEn: z.string().optional(),
      slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug 須為全小寫 kebab-case'),
      tagline: z.string().max(40, 'tagline 40 字內'),
      bio: z.string(),                       // 簡介，150–250 字
      seoTitle: z.string().optional(),
      portrait: image(),
      portraitAlt: z.string(),
      tools: z.array(z.string()).min(1),     // 受控詞彙 → tools.ts
      genres: z.array(z.string()).min(1),    // 受控詞彙 → genres.ts
      categories: z.array(z.string()).min(1), // 創作者類型分類 → creator-categories.ts
      region: z.string().optional(),         // 台北 / 台中 / 高雄 / 海外
      role: z.array(z.string()).optional(),  // 導演 / 剪輯 / 美術 / 配樂
      sameAs: z
        .object({
          youtube: z.string().url().optional(),
          instagram: z.string().url().optional(),
          x: z.string().url().optional(),
          threads: z.string().url().optional(),
          facebook: z.string().url().optional(),
          vimeo: z.string().url().optional(),
          website: z.string().url().optional(),
        })
        .optional(),
      email: z.string().email().optional(),  // 公開聯絡信箱：本人提供或同意公開才填，純位址不加 mailto:
      featuredWork: z.string().optional(),   // 指定代表作（作品 slug）；省略＝最新一部
      awards: z
        .array(
          z.object({
            year: z.number().int(),
            title: z.string(),
            result: z.string(),              // 首獎 / 入圍 / 評審團獎
            status: z.enum(['winner', 'finalist', 'selection']), // 得獎（含名次、佳作、特別獎）／入圍或短名單／官方入選
            contest: z.string().optional(),  // 比賽登記表 id → src/data/contests.mjs（「獲獎肯定」判定用）
          }),
        )
        .optional(),
      /* 社群人數：只記達「社群影響力」門檻的平台（src/data/recognition.mjs），帳號須列在 sameAs；每季重查 */
      audience: z
        .array(
          z.object({
            platform: z.enum(['youtube', 'instagram', 'facebook', 'threads', 'x']),
            count: z.number().int().positive(),
            checkedAt: dateStr,              // 查核日
          }),
        )
        .optional(),
      listedAt: dateStr,                     // 收錄日
      updatedAt: dateStr.optional(),
      draft: z.boolean().optional(),
    }),
});

/* ── 作品 ───────────────────────────────────────── */
const works = defineCollection({
  loader: glob({ pattern: ['*.md', '!README.md', '!_*.md'], base: './src/content/works', generateId: stripId }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug 須為全小寫 kebab-case'),
      creators: z.array(reference('creators')).min(1),   // ★ 支援合作作品
      equalCredit: z.boolean().optional(),               // 多位創作者是否採共同署名、不標示主創作者
      headline: z.boolean().optional(),                  // 首頁頭條作品（同時只有一部）
      year: z.number().int(),
      releasedAt: dateStr.optional(),
      genre: z.string(),                                 // 受控詞彙 → genres.ts
      tools: z.array(z.string()).default([]),            // 受控詞彙 → tools.ts；查不到工具佐證、站方仍決定收錄時可留空（頁面不顯示「使用工具」）
      durationSec: z.number().int().positive().optional(),
      videoUrl: z.string().url(),                        // YouTube / Vimeo
      thumb: image(),                                    // "./thumbs/<slug>.jpg"
      thumbAlt: z.string(),
      synopsis: z.string(),                              // 100–200 字
      note: z.string().optional(),                       // 製作手記／技術說明
      awards: z
        .array(
          z.object({
            year: z.number().int(),
            title: z.string(),
            result: z.string(),
            status: z.enum(['winner', 'finalist', 'selection']),
          }),
        )
        .optional(),
      /* 媒體報導：外部報導這部作品的新聞連結，依刊出日新到舊排 */
      press: z
        .array(
          z.object({
            outlet: z.string(),                  // 媒體名稱，如「公視新聞網」
            title: z.string(),                   // 報導標題（照原標，不改寫）
            url: z.string().url(),
            date: dateStr.optional(),            // 刊出日，查不到就留空
          }),
        )
        .optional(),
      draft: z.boolean().optional(),
    }),
});

/* ── 專欄、訪談與教學（共用版型，type 分流） ────── */
const posts = defineCollection({
  loader: glob({
    pattern: ['**/*.md', '!**/README.md', '!**/_*.md'],
    base: './src/content/posts',
    generateId: stripId,
  }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      seoTitle: z.string().optional(),
      excerpt: z.string().max(180, 'excerpt 硬上限 180 字'),
      type: z.enum(['interview', 'tutorial', 'column']), // 訪談／教學／專欄 → Article vs HowTo schema
      urlSlug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'urlSlug 須為全小寫 kebab-case'),
      author: z.string(),
      /* 外部供稿的品牌、公司署名時設 organization（JSON-LD 作者改為 Organization）；省略＝個人或圖鑑編輯部 */
      authorType: z.enum(['person', 'organization']).optional(),
      authorUrl: z.string().url().optional(),               // 供稿單位官網，只進 JSON-LD 與 article:author，不顯示在署名
      date: dateStr,
      updated: dateStr.optional(),
      cover: image(),
      coverAlt: z.string(),
      readMin: z.number().int().positive(),
      creators: z.array(reference('creators')).optional(), // 訪談對象／專欄與教學提到的收錄創作者
      tools: z.array(z.string()).optional(),               // 教學涉及或專欄提及的工具
      level: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
      /* 系列文章：id 對應 src/data/series.mjs，part 從 1 起算；label 是系列目錄用的短標題 */
      series: z
        .object({
          id: z.string(),
          part: z.number().int().positive(),
          label: z.string().optional(),
        })
        .optional(),
      draft: z.boolean().optional(),
    }),
});

/* ── 比賽與活動 ─────────────────────────────────── */
const events = defineCollection({
  loader: glob({ pattern: ['*.md', '!README.md', '!_*.md'], base: './src/content/events', generateId: stripId }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug 須為全小寫 kebab-case'),
      kind: z.enum(['competition', 'workshop', 'screening', 'talk', 'exhibition']),
      startDate: dateStr,
      endDate: dateStr.optional(),
      deadline: dateStr.optional(),                      // 報名／投件截止
      location: z.string(),                              // 場地名稱，線上填「線上」
      isOnline: z.boolean().optional(),
      country: z
        .string()
        .regex(/^[A-Z]{2}$/, 'country 須為 ISO 3166-1 兩碼大寫，如 "JP"')
        .optional(),                                     // 舉辦國；省略視為 TW（海外活動才填）
      organizer: z.string(),
      officialUrl: z.string().url().optional(),          // 官方網站；省略時活動頁不放「前往官方網站」按鈕
      fee: z.string().optional(),                        // "免費" / "NT$1,200" / "US$49"
      currency: z
        .string()
        .regex(/^[A-Z]{3}$/, 'currency 須為 ISO 4217 三碼大寫，如 "USD"')
        .optional(),                                     // fee 的幣別；省略視為 TWD
      cover: image(),
      coverAlt: z.string(),
      summary: z.string(),
      draft: z.boolean().optional(),
    }),
});

export const collections = { creators, works, posts, events };
