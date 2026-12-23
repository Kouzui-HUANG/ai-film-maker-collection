# 實作契約（給所有頁面／元件實作者）

設計文件：`docs/plans/2026-09-12-ai-film-creator-directory-design.md`（**先讀完再動手**）。
本檔是把設計文件落到程式碼層的約定：地基層已完成，頁面層照這份契約寫，才能拼得起來。

## 0. 已完成的地基（不要重寫，只能消費）

| 檔案 | 內容 |
|---|---|
| `site.config.mjs` | `SITE_ORIGIN` / `BASE_PATH` / `SITE_URL`（GitHub Pages 專案站會有 `/<repo>` base） |
| `astro.config.mjs` | `site` + `base`、sitemap（lastmod 對照表）、llms.txt 三件套 |
| `src/styles/global.css` | design tokens、reset、**共用 class**（見 §2） |
| `src/data/site.ts` | `SITE`、`href()`、`absUrl()`、`routes.*`、`absRoutes.*`、`PRIMARY_NAV` 等 |
| `src/data/tools.ts` | 工具受控詞彙 `TOOLS` / `TOOL_BY_SLUG` / `toolLabel()` / `toolHasPage()` / `MIN_TOOL_WORKS` / `TOOL_CATEGORY_LABEL` |
| `src/data/genres.ts` | 類型受控詞彙 `GENRES` / `GENRE_BY_SLUG` / `genreLabel()` / `genreIsIndexable()` / `MIN_GENRE_WORKS`；另有 `EVENT_KIND_LABEL` / `POST_TYPE_LABEL` / `LEVEL_LABEL` |
| `src/data/queries.ts` | **唯一的資料入口** `getSiteData()`（見 §3） |
| `src/data/events.ts` | 時效性引擎純函式：`fmtDate` / `fmtRange` / `countdownLabel` / `deadlineLabel` |
| `src/data/listings.ts` | `/works/` 捲動載入常數 `MORE_INITIAL=24` / `MORE_BATCH=12` / `MORE_CHUNK=24`、`WORKS_KEY`、`getMoreLists()` / `chunkCount()` / `chunkSlice()` |
| `src/data/faq.ts` | `buildFaqSchema(body)`（FAQPage）、`extractHowToSteps(body)`（HowTo） |
| `src/data/resources.mjs` | 「工具資源」條目登記 `RESOURCES` / `RESOURCE_KIND_LABEL` / `resourcesBasedOn(urlSlug)`；純 Node 可讀（astro.config 的 sitemap lastmod 與 llms.txt 也讀），不可 import 圖片或 astro:* |
| `src/data/cost-calculator.ts` | AI 影片算力成本試算器的公式 `calc()`、模型單價快照 `MODELS` / `PRICE_DATE`、情境 `PRESETS`、文字 `describe()`、網址參數 `toSearch()` / `fromSearch()`；頁面 SSR 與前端 `<script>` 共用，只能放純資料與純函式 |
| `src/scripts/denoise/denoise-core.js` | AI 圖片降噪的演算法：`createDenoiser(rgba, w, h)` 回傳 `{ run(radius, blotch, mottle?, protect?), layer(name) }`（`mottle`、`protect` 是 0..1；`mottle` 為 0 時輸出和只有色雜訊時逐位元相同）；Lab 空間 guided filter 抹 a/b、亮度斑駁（domain transform 保邊平滑＋保留輪廓＋依方向一致性保護紋理＋亮度分位數對回原圖，顏色改以新亮度為導引）、膚色均勻、診斷檢視（`chroma-before` / `chroma-after` / `diff` / `mask`）；`measureNoise(rgba, w, h)` 回傳色雜訊指數 `{ score, coverage, basis }`（score 為 null 是無法判斷）。純函式，無 DOM、無網路，Node 可 import |
| `src/scripts/denoise/grades.js` | 色雜訊等級：門檻 `GRADE_STEPS`、1～5 級的名稱與說明 `GRADES`、`gradeLevel(score)`。工具與頁面說明共用，純資料 |
| `src/scripts/denoise/denoise.worker.js` | 在 Web Worker 裡跑 denoise-core（訊息 `load` / `run` / `layer` / `clear`；`run` 帶 `radius`、`blotch`、`mottle`、`protect`；`load` 回原圖、`run` 回降噪結果的 `noise`）；頁面載入時建立、不 terminate，所以載完頁面後離線也能用 |
| `src/scripts/denoise/app.ts` | `/resource/ai-image-denoise/` 的互動 `setupDenoise(root)`：讀圖（選檔／拖曳／貼上）、色雜訊等級（原圖與降噪後）、檢視、縮放、比較、降噪、儲存與複製；DOM 契約是頁面上的 `data-dn-*`，上限 `MAX_PIXELS`、預設值 `DEFAULTS`。**不得有任何網路請求，也不送工具操作給 GA** |
| `src/scripts/colormatch/color-core.js` | AI 影片色彩對齊的演算法：Oklab 轉換、取樣 `samplePixels`／`mergeSamples`、整張畫面模式 `analyzeSamples`＋`matchAnalyses`（區塊重抽收斂＋上限 `SHRINK_C` / `TONE_CAP` / `CAST_CAP` / `SAT_CAP`）、框選模式 `matchBoxPairs`（每一對取中位數 `sampleMedian`，不收斂）、`makeTransform`、`bakeLut`（33³）、四面體套用、`toCube` / `parseCube`、`describeMatch`。純函式，無 DOM、無網路，Node 可 import |
| `src/scripts/colormatch/matcher.js` | 色彩對齊的工作狀態 `createMatcher()`：`setSource(side, frames, current)` / `setCurrent` / `match({ mode, pairs, strength, thumbs })`（回傳 LUT、預覽、縮圖、每一對的色塊、白話摘要的數字）；整支取樣 `FRAMES_ALL` 格、每格長邊 `ANALYSIS_SIDE`；`lutChecksum`。純邏輯，Node 可 import |
| `src/scripts/colormatch/yuv.js` | YUV → RGB（輸出解析度＝色度平面；矩陣 709／601／2020，limited／full，8～12 bit）、H.264 SPS 的 VUI 色彩標記解析、沒標示時的預設（不論解析度一律 709、limited，照 CapCut／剪映的實測）、Safari 範圍擴張的還原 `unexpandLuts`。純函式 |
| `src/scripts/colormatch/decode.ts` | `openSource(file)` 回傳 `{ info, grab(times, { maxSide }), close() }`：影片走 mp4box（動態 import）＋WebCodecs，矩陣看 SPS／`colr`、不看解碼器回報的值；不行時退回 `<video>`＋canvas（`info.path` 與 `warnings` 會寫明）；圖片先拿掉 ICC 再解碼。逾時與看門狗避免背景分頁卡住 |
| `src/scripts/colormatch/colormatch.worker.js` | 在 Web Worker 裡跑 matcher（訊息 `source` / `current` / `box` / `unbox` / `clear` / `match`；框選在畫框當下取樣快取）；`apply` 把指定 LUT 套在一張 RGBA 上（下載套用好的圖片）；頁面載入時建立 |
| `src/scripts/colormatch/frame-lut.js` | 「下載套用好的影片」的逐格處理 `lutFrame(planes, color, lut, N)`：來源 YUV（I420／NV12／I422／I444、8～12 bit、RGBA）依矩陣與範圍轉 RGB、四面體查 LUT、轉成 BT.709 limited I420（2×2 色度取平均，奇數寬高裁成偶數）。純函式，Node 可 import |
| `src/scripts/colormatch/frame.worker.js` | 執行緒池成員，包一層 `frame-lut.js`（訊息 `lut` / `frame`） |
| `src/scripts/colormatch/export-support.ts` | 能不能直接輸出影片 `videoExportSupport(info)`（只開電腦版 Chromium、30 秒 `MAX_EXPORT_SECONDS`、WebCodecs 讀片、編碼器支援）、`pickBitrate`、`avcCodecString`。不載入 Mediabunny |
| `src/scripts/colormatch/export.ts` | `exportVideo(file, { lut, N, workers?, bitrate?, onProgress?, signal? })` → `{ blob, stats }`：Mediabunny 拆封裝 → WebCodecs 解碼 → 執行緒池 → H.264 編碼（標 BT.709）→ Mediabunny 寫標準 MP4，聲音原封不動。依賴 `mediabunny`，要動態 import。**不得有任何網路請求** |
| `src/scripts/colormatch/app.ts` | `/resource/ai-video-color-match/` 的互動 `setupColorMatch(root)`：兩邊放素材（選檔／拖曳／貼上）、時間軸選格、框選（最多 `MAX_PAIRS` 對）、原始／套用後，可和參考（A）分割對照（B 的畫面左半蓋 A、拖曳移動分割線）、一邊圖片一邊影片時自動停在和參考最像的那一格、強度滑桿（`DEFAULTS`）、縮圖、下載 .cube、下載套用好的影片（動態 import `export.ts`，進度與取消）或圖片（PNG，worker 的 `apply`）；DOM 契約是頁面上的 `data-cm-*`，根元素 `data-checksum` 是目前 LUT 的 checksum（測試用）。**不得有任何網路請求，也不送工具操作給 GA** |
| `src/content.config.ts` | 四個 collection 的 schema（creators / works / posts / events） |
| `src/layouts/BaseLayout.astro` | 報頭、nav、footer、Organization + WebSite + BreadcrumbList schema 引擎 |
| `src/components/Analytics.astro` | GA4（`SITE.gaId` 空則不載） |
| `src/components/ShareLike.astro` | 按讚＋分享：`<ShareLike slug="work:<slug>" title={..} url={absUrl} location="work_footer" />` |
| `src/pages/robots.txt.ts` | robots 端點 |
| `src/content/**` | 實際收錄的創作者、作品、文章與活動（示範資料已於 2026-09-13 移除） |

## 1. 不可違反的規則

1. **站內連結一律經 `href()` 或 `routes.*`**（`import { href, routes } from '../data/site'`）。
   絕對不要寫死 `href="/creators/"` —— GitHub Pages 專案站有 `/<repo>` base，寫死會全站 404。
   `public/` 的靜態檔也一樣：`href('/og-default.png')`。
2. **JSON-LD 的 `url` / `@id` 一律用 `absRoutes.*` 或 `absUrl()`**；Person 的 `@id` 固定為 `absRoutes.creatorId(slug)` = `<site>/creator/<slug>/#person`。
3. **資料一律從 `getSiteData()` 拿**，不要自己 `getCollection`。它已做 draft 過濾、排序、反查、時效性計算。
4. **每個動態頁都要傳 `breadcrumbs` 給 BaseLayout**，且要與頁面可見的 `.crumbs` 一致（首頁之後的層級）。列表頁（/creators/ 等）可不傳，引擎會依 path 自動生成。
5. **BaseLayout 的 `title` 給 h1 文案、`seoTitle` 給 `<title>`/og**（雙標題制）；`<title>` 自動加「｜站名」後綴，但 seoTitle 本身超過 30 個全形字寬（半形算 0.5）時省略後綴；首頁的 h1 是報頭站名，頭條作品名用 h2；`description` 必填（≤ 160 字）。
6. **圖像濾鏡分區**只用 global.css 的 `.frame--portrait / --work / --post / --event`（或 `var(--filter-*)` token）：
   創作者肖像 grayscale(0.35)、**作品縮圖全彩**、文章封面全彩（2026-11-15 起；暗色圖卡去色後會像空框）、活動封面全彩。
7. **視覺紀律**：零圓角（≤2px）、1px 框線、不用陰影（2026-11-16 restyle 起，按鈕與卡片都是平面，回饋只換顏色或外框）、明朝體標題、字重只用 400 / 700 / 800、間距一律用 4 的倍數（4、8、12、16…）、字級角色用 token（首頁頭條 `--text-display`、內頁 h1 `--text-display-s`、段落 h2 `--text-section`）、accent 每 viewport ≤ 3 處（例外：肯定標章「社群影響力」的靛藍徽記與肖像環，總表要能一眼掃出來）、中英之間半形空格、中文全形標點（中文之間不留空格，含模板插值 `{name}的作品`）。列舉用頓號「、」，句中停頓用逗號；年份、類型、片長這類資訊列用全形空格「　」分隔，不用中黑點串接（Hallmark 63）。標籤一律不加字距（≤ 0.02em）、不轉大寫（Hallmark 67）；連結文字不加「→」「←」，用動詞當標籤（「看全部作品」）；外連的「↗」可保留。
8. **圖片一律用 `<Image>`（astro:assets）**，指定 `width/height/widths/sizes`，`alt` 用 frontmatter 的 alt 欄位；首屏大圖 `loading="eager" fetchpriority="high"`，其餘 `lazy`。
9. **Scoped `<style>` 只寫該頁／該元件獨有的樣式**；頁首、麵包屑、chips、資料格網、表格、按鈕、空狀態等**直接用 global.css 的 class**（§2），不要重複定義同名 class。
10. **a11y**：語意標籤、`aria-label`、`aria-current="page"`、鍵盤可操作、`:focus-visible` 已在 global；互動元件的 `<script>` 用 Astro 的 `<script>`（TypeScript）而非 `is:inline`，除非需要 `define:vars`。
11. **不要引入任何 npm 套件或外部 CDN**（字型除外，已在 BaseLayout）。
12. 檔案只能動自己被分配的（見 §5）；需要地基層改動時，在最終回報中提出，不要自行修改 global.css / queries.ts / BaseLayout。

## 2. global.css 共用 class 速查

- 版面：`.container`、`.page`（padding）、`.page-inner`（max 880）、`.page-inner--wide`（max 1240）
- 報頭：首頁用大報頭（nameplate + 主選單），內頁用單行小欄頭（`.runhead`：站名左、主選單右，下方一條細罫線），由 BaseLayout 依網址自動切換，頁面不用處理
- 頁首：`.page-head` > `.rule-double` + `.page-title`(h1，`--text-display-s`) + `.page-lead` + `.page-meta`；`.page-eyebrow` 只在標題前真有一項事實時才用（例：工具頁的工具分類），不放「英文・中文」頁名
- 罫線：`.rule-double`、`.rule-hair`、`.rule-soft`、`.rule-dash`
- 區塊欄名：`.section-head` > `<h2 class="section-eyebrow">`（`--text-section`，1440 寬約 43px；段落之間用 `--section-gap-s` / `--section-gap`；只寫中文，如 `最新收錄作品`；class 名沿用舊稱，樣式已是明朝標題；**一律用 h2**，讓卡片內的 h3 不跳級）+ `.section-all`（`看全部作品`）
- 麵包屑：`<nav class="crumbs" aria-label="麵包屑"><a href=..>首頁</a><span aria-hidden="true">／</span>…<span aria-current="page">…</span></nav>`
- 圖鑑語彙：`.chop`（`<span class="chop">收錄 <span class="chop__no">No.007</span></span>`）、`.no`（等寬編號）、`.listed-chip` / `.date-chip`、`.tag`、`.byline`
- chips：`<ul class="chips"><li><a class="chip" href=..>Runway</a></li><li><span class="chip chip--plain">Pika</span></li></ul>`；`.chip--accent`
- badge：`.badge`、`.badge--accent`、`.badge--outline`
- 資料格網：`<dl class="data-grid"><div class="data-grid__cell"><dt class="data-grid__label">收錄日</dt><dd class="data-grid__value">2026.06.01</dd></div>…</dl>`（`.data-grid__value--num` 等寬）
- 表格：`<div class="table-wrap"><table class="table">…`；`.table--tight`、`td.num`
- 圖框：`<figure class="frame frame--work"><Image …/></figure>`
- 按鈕：`.btn`、`.btn--accent`、`.btn--ghost`；下拉：`.select`
- 型錄版面（不在 global.css，在 `src/styles/lookbook.css`，只有文章頁載入）：`.look`、`.shots`、`.look-sheet`；寫法見 `src/content/posts/README.md`
- 其他：`.back`、`.coming` / `.coming__kanji` / `.coming__lead`、`.prose`（文章內文）、`.visually-hidden`

## 3. `getSiteData()` 回傳形狀（`src/data/queries.ts`）

```ts
const d = await getSiteData();
d.today            // "YYYY-MM-DD"（台北）
d.creators         // Creator[] 依編號正序
d.works            // Work[]    依 sortDate 倒序
d.posts            // Post[]    依 date 倒序
d.events           // SiteEvent[]
d.upcomingEvents   // upcoming + ongoing，startDate 正序
d.pastEvents       // past，startDate 倒序
d.headline         // Work | null
d.toolCounts       // Map<toolSlug, 作品數>   → toolHasPage(d.toolCounts, slug)
d.genreCounts      // Map<genreSlug, 作品數>  → genreIsIndexable(d.genreCounts, slug)
d.creatorById / d.workById / d.postByUrlSlug / d.eventById
```

型別：
- `CreatorRef`：`{ id, no, name, nameEn?, slug, tagline, portrait, portraitAlt, region?, role?, tools, genres, listedAt }`
- `Creator = CreatorRef & { entry, data, works: Work[], posts: Post[], workCount, latestWork }`
- `Work`：`{ id, entry, data, creators: CreatorRef[], sortDate }`（`data` = works schema 欄位）
- `Post`：`{ id, entry, data, creators: CreatorRef[] }`
- `SiteEvent`：`{ id, entry, data, timing: { status, daysUntilStart, daysUntilDeadline, deadlinePassed, lastDay } }`

便利函式：`creatorsByListedAt(d)`、`creatorsByWorkCount(d)`、`worksByTool(d, slug)`、`worksByGenre(d, slug)`、`creatorsByTool(d, slug)`、`creatorsByGenre(d, slug)`、`postsByTool(d, slug)`、`siblingWorks(d, work, limit)`、`relatedWorksByTool(d, work, limit)`、`isoDuration(sec)`、`fmtDuration(sec)`、`parseVideoUrl(url)` → `{ provider, id, embedUrl, watchUrl }`。

內文渲染：`import { render } from 'astro:content'; const { Content } = await render(creator.entry);`（creators / posts / events 都可能有 body；works 多半只用 `synopsis` / `note`，資料夠完整的作品可以另寫 body，顯示在 synopsis 與製作手記之間）。

## 4. 元件 props 契約（跨代理共用，簽名不可改）

```astro
<CreatorCard creator={Creator | CreatorRef} variant="row" | "tile" workCount?={number} />
  row : 肖像 56px 左、右邊 .no + 名字(+nameEn) + tagline + 工具 chips（最多 4 個，其餘 +N）
  tile: 肖像 4:5 上、下方 .no / 名字 / tagline（首頁最新收錄創作者／獲獎／KOL 三區 5 格用）
  肖像一律 .frame--portrait；整張卡是一個 <a href={routes.creator(slug)}>

<WorkCard work={Work} showCreators?={boolean=true} loading?="lazy"|"eager" />
  16:9 全彩縮圖(.frame--work) + 獎項狀態角標 + 標題 + 創作者名（多人全列、各自連到創作者頁）+ 年份・類型・時長
  根元素必須是 <article class="card" data-work-card>，內部固定 hook：
    .card__link  .card__figure img  .card__title  .card__creators  .card__meta
  （MoreList 會 clone 第一張當模板）

<AwardWorkCard work={Work} loading?="lazy"|"eager" />
  只給 /works/ 頁首得獎作品專區使用；呼叫端必須保證作品至少有一筆 awards.status = winner。
  桌機為橫式大卡，手機由頁面容器排成可左右捲動的卡片列。

<PostCard post={Post} variant="row" | "stacked" />
  封面 .frame--post + type badge（訪談/教學）+ 標題 + excerpt(2 行截) + 作者・日期・閱讀分鐘 + level

<EventCard event={SiteEvent} variant="row" | "compact" />
  封面 .frame--event + kind badge + 標題 + 日期範圍 + 地點 + 倒數/截止文案（用 events.ts 的 countdownLabel / deadlineLabel）
  compact：無封面，一列式（首頁近期活動 3 筆用）

<VideoFacade work={Work} />
  預設只渲染縮圖 + 播放鈕（<button aria-label="播放 <title>">），點擊才注入 <iframe>（embedUrl）。
  不支援的 provider：顯示「在外站觀看 ↗」連結。點擊時 window.gtag?.('event','video_play',{...})。

<MoreList listKey={string} works={Work[]} />
  只 SSR 前 MORE_INITIAL 張 WorkCard；其餘捲到底 fetch href(`/more/${listKey}/${n}.json`)。
  端點 src/pages/more/[key]/[page].json.ts 用 getImage() 走與 WorkCard 完全相同的轉檔參數。
```

## 5. 檔案歸屬

| 代理 | 擁有的檔案 |
|---|---|
| **creators** | `src/components/CreatorCard.astro`、`src/pages/creators/index.astro`、`src/pages/creator/[slug].astro` |
| **works** | `src/components/WorkCard.astro`、`src/components/VideoFacade.astro`、`src/components/MoreList.astro`、`src/pages/works/index.astro`、`src/pages/work/[slug].astro`、`src/pages/more/[key]/[page].json.ts` |
| **posts** | `src/components/PostCard.astro`、`src/pages/posts/index.astro`、`src/pages/post/[urlSlug].astro` |
| **events** | `src/components/EventCard.astro`、`src/pages/events/index.astro`、`src/pages/event/[slug].astro` |
| **static** | `src/pages/about.astro`、`src/pages/contact.astro`、`src/pages/privacy.astro`、`src/pages/404.astro`、`src/pages/sitemap.astro`、`src/pages/rss.xml.js` |
| **scripts** | `scripts/new-work.mjs`、`scripts/check-integrity.mjs`、`.github/workflows/deploy.yml`、`README.md` |
| **home+index**（第二階段，等前四位完成） | `src/pages/index.astro`、`src/pages/tool/[slug].astro`、`src/pages/genre/[slug].astro` |
| **resources**（2026-11-25 新增） | `src/pages/resources/index.astro`、`src/pages/resource/<slug>.astro`（每個工具一頁手寫）、`src/components/CalcField.astro`、`src/data/resources.mjs`、`src/data/cost-calculator.ts`、`src/scripts/denoise/*`（AI 圖片降噪）、`src/scripts/colormatch/*`（AI 影片色彩對齊；依賴 `mp4box`、`mediabunny`）、`src/assets/resources/<slug>.jpg`（1600×900 封面） |

## 6. Schema（JSON-LD）對照

| 頁 | schema（傳給 BaseLayout `schemas` prop） |
|---|---|
| `/creator/<slug>/` | `Person`（`@id` = creatorId、`name`、`alternateName`(nameEn)、`description`(tagline)、`image`、`url`、`jobTitle`(role join)、`homeLocation`(region)、`knowsAbout`(工具 label[])、`award`(awards 文字[])、`email`(有填才輸出)、`sameAs`[]）＋ `ItemList` of `VideoObject`（該創作者作品，每個 `creator: [{ '@id': creatorId }]`）；`ogType="profile"` |
| `/creators/` | `CollectionPage` + `mainEntity: ItemList` of `Person`（`{ '@type':'Person', '@id', name, url }`） |
| `/work/<slug>/` | `VideoObject`（`name` / `description`(synopsis) / `thumbnailUrl`(absolute) / `uploadDate`(releasedAt ?? `${year}-01-01`) / `duration`(isoDuration) / `embedUrl` / `sameAs`(watchUrl；**不填 contentUrl**，schema.org 定義它是媒體檔本身) / `genre` / `keywords`(工具) / `creator: [{'@type':'Person','@id':…,'name':…}]` / `publisher: {'@id': org}`）；`ogType="video.other"` |
| `/works/` `/tool/` `/genre/` | `CollectionPage` + `ItemList`（url + name） |
| 訪談 | `Article`（headline / description / author(Person or Organization) / datePublished / dateModified / image / publisher / `about: [{ '@id': creatorId }]` / inLanguage zh-Hant-TW / wordCount / timeRequired）＋ FAQPage（`buildFaqSchema`）；`ogType="article"` |
| 教學 | `extractHowToSteps(body).length >= 2` → `HowTo`（name / description / step[] HowToStep{name,text} / tool[] HowToTool{name}）否則 `Article`；FAQPage 照抽 |
| `/event/<slug>/` | `Event`（name / description / startDate / endDate / `eventAttendanceMode`(isOnline ? Online : Offline) / `eventStatus: EventScheduled` / `location`(isOnline ? VirtualLocation{url = officialUrl ?? 活動頁網址} : Place{name, address.addressCountry = `country` ?? TW}) / `organizer`(Organization{name}) / `offers`(fee: 免費→price 0；有數字→price+priceCurrency = `currency` ?? TWD；`url: officialUrl`（有填才輸出），`availability`；fee 缺或抓不到數字→整個不輸出 offers，避免缺價 Offer 被 Search Console 警告) / `image`） |
| `/events/` | `CollectionPage` + `ItemList`（url + name）。**不內嵌 `Event`**：列表頁的精簡版 Event 會被 Search Console「活動」報表逐筆列為缺 location（重大）等欄位，2026-11-29 因此改掉 |
| `/resources/` | `CollectionPage` + `ItemList`（url + name） |
| `/resource/<slug>/` | `WebPage`（name / description / image / datePublished / dateModified；有依據文章時加 `isBasedOn` Article{headline, url}）。**不用 `WebApplication`**：沒有 aggregateRating 或 review 時，Search Console 的「軟體應用程式」報表會列為無效項目 |

## 7. noindex 清單

只有 `/genre/<slug>/`（`!genreIsIndexable(...)` 時）與 `/404` 傳 `noindex`。**其餘全部 index**（含 `/tool/<slug>/`）。

## 8. 驗證方式

從專案根目錄跑 `npm run build`，必須零錯誤。build 後可 `grep -rl 'href="/creators/' dist/` 檢查有沒有漏掉 base（正確的連結會是 `/ai-film-maker-collection/creators/`）。
