# posts/ — 專欄、訪談與教學（一篇一資料夾）

```
posts/<slug>/
├── index.md     # frontmatter 見 src/content.config.ts 的 posts schema
└── cover.jpg    # 封面，建議 1600×900；grayscale(0.5)，hover 回全彩
```

- `type: interview`（→ Article schema + about 指回 Person）、`type: tutorial`（→ HowTo 或 Article）或 `type: column`（專欄：平台、產業動態等編輯部長文 → Article + mentions 指回 Person；影展與比賽仍寫進 events 內文）
- 路由用 `urlSlug`，資料夾名建議與之相同
- 訪談對象、專欄提到的收錄創作者填 `creators`；教學涉及的工具填 `tools`（受控詞彙）
- FAQ 版式（自動抽成 FAQPage schema）：`## 常見問題` 之下，`**問句？**` 接 `**答**：答覆`（冒號在粗體外；`**答：**答覆` 會以字面星號渲染）
- HowTo 版式（教學文自動抽成 HowTo schema）：`## 操作步驟` 之下，`### Step 1：xxx` 各步驟
- 系列文章：frontmatter 寫 `series: { id, part, label }`，id 先在 `src/data/series.mjs` 登記（含 total 篇數）；文章頁會在封面下排出系列目錄、內文後接「下一篇」，同一天刊出的同系列文章在列表上依篇次排。第一個系列是 `ai-agent-101`
- 圖解：內文可用 raw HTML 的 `<figure class="dg">` 畫流程、分層、對照、放射圖（`.dg-flow`／`.dg-nest`／`.dg-vs`／`.dg-hub`／`.dg-cards`，說明在 `src/styles/global.css` 的「文章圖解」段落），手機自動改直排；HTML 區塊內不能有空行，文字要寫在同一行
- 試聽：內文可用 raw HTML 的 `<figure class="sfx">` 並排短音檔（寫法在 `src/styles/global.css` 的「文章試聽」段落），音檔放 `public/media/posts/<slug>/`，`<audio>` 要有 `aria-label`，`preload="none"`；區塊內不能有空行。首例：`earshot-ai-agent-sound-effects`。
- 型錄版面（圖很多、每張圖附一段可複製的提示詞；首例 `hairstyle-prompt-catalog`）：每一款包在 `<section class="look" id="look-01">` 裡，依序寫 `### 標題`、`![alt](./圖.webp)`、一段說明、` ```text ` 提示詞；對照圖包在 `<div class="shots">`（單張小圖加 `shots--one`、單張滿版加 `shots--wide`），圖說寫在圖片 title。包裹的標籤自成一行、前後各空一行。分檔、放大鈕、複製鈕由 `astro.config.mjs` 的 `rehypeLooks` 在建置時補上，樣式在 `src/styles/lookbook.css`，互動在 `src/scripts/lookbook.ts`（有用到的文章才下載）。原圖先縮到寬 1080 的 webp 再放進資料夾，不要直接放原稿 JPG
- 示範資料已於 2026-09-13 全數移除；目前尚無文章（`/posts/` 會顯示空狀態）
- alt 欄位（portraitAlt / thumbAlt / coverAlt）須描述實際圖片；換掉佔位圖時一併改寫
- 中文之間不留半形空格；子標題／單元用「・」或「：」
