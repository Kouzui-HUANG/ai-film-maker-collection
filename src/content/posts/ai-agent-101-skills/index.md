---
title: "Skill 是什麼？把團隊的提示詞功力寫成 AI 的工作手冊"
seoTitle: "AI Agent 的 Skill（SKILL.md）是什麼？AI 影像創作為什麼需要 skill：漸進式揭露、寫法與 32 個影像 skill 的實例"
excerpt: "每次都要重新教 AI「我們的圖生影提示詞怎麼寫」，而且每個人教的都不一樣，這就是 skill 要解決的問題。skill 是一個資料夾，裡面放著給 AI 看的工作手冊，AI 平常只讀書背，用到時才翻開。本文用片場的作業手冊來比喻 skill，拆解我們為商業 AI 影片課程寫的 32 個 skill，並說明怎麼寫出第一個 skill。"
type: tutorial
urlSlug: ai-agent-101-skills
author: "黃宏瑞"
date: "2026-12-04"
cover: ./cover.jpg
coverAlt: "深褐底封面：左側大字「03」與「SKILLS」「MANUALS FOR THE MACHINE」，下方五個小方格中第三格填滿靛藍色；右側是一排立在書架上的七本書，書背直寫 PORTRAIT、SCENE、I2V、T2V、STORYBOARD、LYRICS、VOICE，其中 I2V 那本以靛藍框標出、被抽高一截，上方標著 SKILL.md"
readMin: 15
level: beginner
series:
  id: ai-agent-101
  part: 3
  label: "Skill：AI 的工作手冊"
tools:
  - claude
  - codex
  - chatgpt
  - hailuo
  - seedance
  - kling
  - midjourney
  - suno
---

新人第一天上工，你不會只跟他說「幫我寫圖生影的提示詞」。你會告訴他我們的寫法：模型已經看到第一張畫面了，別再描述一次，用一句話帶過；字數要花在動作、運鏡和光影的變化上；每次給兩個方向，一個收斂、一個奔放；英文寫完要附中文，方便導演看。

AI 也一樣。問題是 AI 不會記得，每開一次新對話就得重講一次。更麻煩的是，十個同事會用十種講法，交代出去的結果也會有十種水準。

**skill 就是把這段交代寫成檔案，讓 AI 需要時自己去翻。**

## 一、skill 是一個資料夾，裡面是一本工作手冊

skill 的結構很簡單：一個資料夾，裡面一定有一個叫 `SKILL.md` 的文字檔，另外視需要再放附錄、工具和範本。

```text
prompt-master-image-to-video/      ← 一個 skill = 一個資料夾
├── SKILL.md                       ← 手冊本體：角色、步驟、輸出格式
├── references/
│   └── dynamics-library.md        ← 附錄：運鏡詞彙、完整範例
└── docs/
    └── SKILL_zh-TW.md             ← 給人看的中文版（AI 不讀）
```

`SKILL.md` 的開頭有兩行最重要的資訊（原檔是英文，這裡用中文意譯）：

```yaml
---
name: prompt-master-image-to-video
description: 圖生影（i2v）的動態提示詞專家。收到一張圖，產出方案 A（收斂）與方案 B（奔放）兩組提示詞……當使用者提到「圖生影」「i2v」時使用；只說「動態生成」時不要用。
---
```

這兩行就像書背上的書名和簡介。AI 隨時看得到所有 skill 的書背，再依照你交代的工作，判斷要不要把哪一本拿下來翻。

除了手冊和附錄，skill 還可以帶兩種東西：

- **scripts/（工具）**：可以執行的小程式，例如「把影片抽格做成選片表」的腳本。手冊裡寫「需要選片表時，執行這支腳本」，AI 就會照做，不用每次重新寫一遍。
- **assets/（範本素材）**：字卡範本、浮水印、品牌色票這類固定素材。

用片場來比喻：如果 AI 是新來的助理，**skill 就是各部門的作業手冊**。美術組有美術組的、剪接組有剪接組的，助理接到哪一類工作，就翻哪一本。

## 二、為什麼不一次全部讀完？漸進式揭露

你可能會想：既然手冊寫好了，為什麼不讓 AI 一開始就全部讀完？

因為 AI 的「工作桌面」有限。AI 一次能處理的內容有上限，這叫 context window（上下文視窗）。桌上堆太多東西，它會變慢、變貴，也比較容易分心漏看。所以 skill 的設計是一層一層打開，官方的說法叫**漸進式揭露（progressive disclosure）**：

<figure class="dg">
<ol class="dg-flow">
<li><span class="dg-tag">LEVEL 1</span><b>書背：每次都看</b><small>所有 skill 的 name 與 description，一開始就放在 AI 的桌上。每本只佔幾行。</small></li>
<li class="is-key"><span class="dg-tag">LEVEL 2</span><b>手冊：用到才讀</b><small>工作對上某個 skill 時，才把那份 SKILL.md 整本讀進來。</small></li>
<li><span class="dg-tag">LEVEL 3</span><b>附錄：需要才翻</b><small>references、scripts 裡的東西，讀到手冊指示時才打開。</small></li>
</ol>
<figcaption>漸進式揭露的三層。裝了 32 個 skill，平常桌上也只放 32 段簡介；真正讀進來的，只有這次工作用得到的那一本。</figcaption>
</figure>

以我們的圖生影 skill 為例：手冊本體 60 行，附錄的運鏡詞彙與範例 138 行。AI 平常只看兩行簡介；接到圖生影的工作才讀那 60 行；需要完整範例時，才去翻那 138 行。

## 三、skill 跟提示詞、專案說明檔有什麼不同

初學者最容易混淆的是下面這幾種「給 AI 的指示」。用片場的東西來對照：

| 名稱 | 片場比喻 | 什麼時候生效 |
|---|---|---|
| 一次性提示詞 | 現場口頭交代 | 只有這一次 |
| 專案說明檔 | 劇組通告與守則 | 這個專案裡每次都讀 |
| skill | 各部門作業手冊 | 對上那類工作才翻 |
| 工具（CLI、MCP） | 器材 | 手冊叫它用時才用 |

**專案說明檔**是放在專案資料夾裡、agent 每次開工都會先讀的檔案。Claude Code 用的是 `CLAUDE.md`，Codex 等工具用的是 `AGENTS.md`。適合寫「這個專案永遠要知道的事」，例如這部片的片名、交片規格、命名規則、哪些資料夾不能動。

**skill** 寫的則是「某一類工作的做法」，跨專案都能用。圖生影提示詞的寫法不會因為換了一部片就改變，所以適合寫成 skill，而不是寫進某個專案的說明檔。

**工具**是 agent 實際能操作的東西，例如轉檔軟體、生成服務的接口。第四篇會專門講。skill 和工具常常搭配：skill 是說明書，工具是器材。

## 四、為什麼 AI 影像創作特別需要 skill

寫程式的人用 skill，是為了讓 AI 遵守團隊的程式規範。AI 影像創作者需要 skill 的理由，至少有五個：

1. **每個模型的提示詞結構都不一樣。** Seedance、Kling、Hailuo（海螺）、Midjourney、Suno 各有偏好的寫法，有的吃長段落，有的吃關鍵字，有的有字數上限。沒有人記得住全部，但 skill 可以。
2. **風格要一致。** 十個同事寫出十種提示詞，成片的鏡頭語言就會東拼西湊。把公司的寫法寫成 skill，等於讓每個人都用同一套分鏡語彙。
3. **經驗要能傳承。** 踩過的坑寫進 skill，新人第一天就繼承了。例如我們的圖生影 skill 裡有一條：模型已經「看見」這張圖當第一幀，不要重複描述畫面，把字花在隨時間發生的變化上。這是試了很多次才得到的教訓。
4. **減少來回。** skill 可以規定 AI 什麼時候該先問、什麼時候直接給。分鏡 skill 遇到交代不清的指令，會先給三、四個選項請你挑；文生影 skill 則被設定成不提問、直接補完細節。哪種適合，看工作性質決定。
5. **可以交接、可以改版。** skill 是純文字檔，能放進雲端硬碟分享，也能用版本控制記錄每次修改。誰改了哪一條、為什麼改，都查得到。

## 五、案例：我們為商業 AI 影片課程寫的 32 個 skill

我們把課程裡用到的 skill 整理成一個公開專案 [biz-ai-video-course](https://github.com/Kouzui-HUANG/biz-ai-video-course)，共 32 個，涵蓋提示詞工程、劇本與影音創作。分類如下：

| 分類 | 數量 | 例子 |
|---|---|---|
| skill 管理工具 | 3 | 建立、精簡、翻譯 skill |
| 角色與劇本 | 4 | 角色聖經、劇本醫生 |
| 圖像提示詞・人物 | 8 | 肖像、三視圖、彩妝 |
| 圖像提示詞・場景與編輯 | 5 | 場景四視角、九宮格分鏡 |
| 影音與聲音提示詞 | 8 | 文生影、圖生影、作詞 |
| 造型 | 1 | 角色服裝 |
| 內容寫作與社群 | 2 | 專欄改寫、社群排版 |
| 開發工具 | 1 | 推送到 GitHub |

挑三個地方細看。

### 拆開一本手冊：圖生影 skill

圖生影 skill（`prompt-master-image-to-video`）的手冊本體分成五段，幾乎就是一份給新人的作業說明：

<figure class="dg">
<ul class="dg-cards">
<li><span class="dg-tag">ROLE</span><b>你是誰</b><small>專精圖生影模型的視覺動態架構師。</small></li>
<li><span class="dg-tag">BOUNDARY</span><b>你不做什麼</b><small>只寫提示詞文字，不生成圖片、影片，不動檔案。</small></li>
<li class="is-key"><span class="dg-tag">FORMULA</span><b>怎麼想</b><small>第一幀錨定＋主體動態＋運鏡＋美學氛圍的演變。</small></li>
<li><span class="dg-tag">STRATEGY</span><b>給幾個方案</b><small>方案 A 收斂細膩、方案 B 高能奔放，不能只是同一個構想的兩種版本。</small></li>
<li><span class="dg-tag">OUTPUT</span><b>交什麼格式</b><small>英文段落（禁止條列）、中文翻譯、三項結構摘要。</small></li>
</ul>
<figcaption>圖生影 skill 的手冊結構。附錄 references/dynamics-library.md 另外收了運鏡矩陣、動態詞彙與完整範例。</figcaption>
</figure>

其中「怎麼想」那段寫成了一條公式：

> 提示詞 ＝ 第一幀錨定 ＋ 主體動態 ＋ 運鏡 ＋ 美學氛圍的演變

這條公式就是資深創作者腦中的思考順序。寫成 skill 之後，新人和 AI 都能照著這個順序想。

### 三本手冊會打架：description 決定 AI 拿哪一本

影音類有三個 skill 很容易混淆：泛用的「動態生成」、文生影、圖生影。如果簡介寫得模糊，你說「幫我寫這張圖的動態提示詞」，AI 可能拿錯手冊。

我們的解法是在每個 skill 的 description 裡，同時寫清楚「什麼時候用」與「什麼時候不要用」：

| 你說 | AI 拿的手冊 | 交出來的東西 |
|---|---|---|
| 動態、動態生成 | 動態連續性（預設） | 一段含音軌的 YAML |
| 文生影、t2v | 文生影 | 單鏡頭＋多鏡頭兩套腳本 |
| 圖生影、i2v | 圖生影 | 方案 A、B 兩組提示詞 |

文生影 skill 的 description 裡就寫著：聽到「動態」「動態生成」不要觸發，那屬於動態連續性 skill。**skill 越多，「不要用」那一半就越重要。** 這是裝到第二、三十個 skill 之後才學到的。

### 讓 skill 寫 skill：管理工具三件組

這 32 個 skill 裡有三個是「管理 skill 的 skill」：`skill-creator` 負責建立新 skill，完成後自動交給 `skill-optimizer` 精簡內容，把手冊本體壓在一兩百行內、細節移到附錄，最後交給 `skill-translator` 產生中文版，放進 `docs/` 資料夾。

這套流程有個設計：**手冊本體用英文寫，中文版只給人看。** 中文版的檔案開頭就註明「此文件為人類閱讀用翻譯版本，AI 運行時不會載入此檔案」。這是我們的選擇，理由是這些 skill 的產出最後多半要送進以英文提示詞為主的影片與圖像模型；不同團隊可以有不同做法，用中文寫 skill 一樣能運作。

## 六、skill 不只用來寫提示詞

上面的例子都是「產出文字」的 skill，但 skill 也可以指揮工具做事。

我們內部有一個把長片剪成 YouTube Shorts 的 skill。手冊裡寫的是剪接師的判斷準則：什麼樣的片段適合當 Shorts、每支 20 到 40 秒、開頭不能是黑畫面或半句話、標題怎麼下。實際的切點對齊、直式構圖、上字幕、輸出，則交給一支本機的轉檔工具。**手冊負責判斷，工具負責手工。**

AI 生成服務也開始自己提供 skill。即夢國際版 Dreamina 推出了官方 CLI（第四篇會解釋 CLI），並附上一份 SKILL.md，說明它是給 Codex、Claude Code 這類外部 agent 使用的。裝上之後，你可以直接跟 agent 說「用 Seedance 把這張圖做成五秒的影片」，它會照著 Dreamina 寫好的手冊去操作。

這也說明了 skill 的另一個特性：**它是跨平台的格式。** Anthropic 在 2025 年 10 月推出 skill，同年 12 月把格式公開成開放標準，2026 年 10 月再捐給 Linux 基金會旗下的 Agentic AI Foundation。依 Anthropic 的說法，ChatGPT、GitHub Copilot、VS Code 等超過 70 個 agent 平台都已支援。同一份 skill，在 Claude Code 和 Codex 裡都能用。

## 七、怎麼寫出你的第一個 skill

### 從「你已經交代三次的事」開始

不用一開始就想寫一套完整的手冊。找一件你已經跟 AI 交代過三次以上、而且每次講法都差不多的事，那就是最好的第一個 skill。例如：

- 我們的鏡頭表欄位與格式
- 某個影片模型的提示詞寫法
- 交片前要檢查的十個項目
- 客戶回饋整理成修改清單的格式

### 讓 AI 幫你寫

最簡單的方法是：先用對話把一件事做好，做完後對 agent 說「把我們剛剛的做法整理成一個 skill」。它會把你的要求、修正過的地方、最後的輸出格式整理成手冊。你再讀一遍，把不對的地方改掉。

### 手冊的骨架

一份好用的 SKILL.md，大概包含這幾段：

1. **name 與 description**：做什麼、什麼時候用、什麼時候不要用。
2. **角色與邊界**：你是誰、你不做什麼。
3. **步驟**：照順序寫，一步一件事。
4. **輸出格式**：最好附一個完整範例。
5. **常見錯誤**：我們踩過的坑。

### 用真實案例測試

寫完之後，拿三個真實的工作試試看，檢查兩件事：AI 有沒有拿對手冊？拿到之後有沒有照做？沒拿對，就改 description；沒照做，就改手冊內文。

### 放在哪裡

在 Claude Code 裡，skill 放在專案的 `.claude/skills/` 資料夾，只有這個專案能用；放在個人目錄的 `~/.claude/skills/`，所有專案都能用。Claude 的 App 可以在設定裡上傳 skill。其他平台的放法各有不同，請參考各自的說明文件。

## 常見問題

**不會寫程式也能寫 skill 嗎？**

**答**：可以。SKILL.md 是一般的文字檔，用條列和段落寫清楚就好。只有要附帶 scripts 工具時才牽涉到程式，而那部分也可以請 agent 幫你寫。

**skill 和 ChatGPT 的 GPTs 有什麼不同？**

**答**：GPTs 是一個包好角色設定的聊天機器人，你得先選它才能用。skill 是放在 agent 書架上的手冊，agent 會依工作內容自己挑；一次工作還能同時用上好幾本，也能附帶可執行的工具。

**skill 越多越好嗎？**

**答**：不一定。數量多了，簡介容易互相重疊，AI 就會拿錯手冊。我們的經驗是每增加一個相近的 skill，就要回頭檢查其他 skill 的「什麼時候不要用」有沒有寫清楚。

**網路上別人寫好的 skill 可以直接裝嗎？**

**答**：可以，但要先讀過。skill 可以附帶腳本，裝了等於允許它在你的電腦上執行程式。只裝來源可信的 skill，裝之前把 SKILL.md 和 scripts 資料夾看一遍。

## 動手試試

寫下一件你最常交代給 AI 的工作，照第七節的骨架寫成一份 SKILL.md 草稿，放到 agent 讀得到的位置。再交代一次同樣的工作，看它有沒有拿對手冊、有沒有照做，沒有的話就回頭改 description 或內文。

---

下一篇講 API、CLI、MCP：skill 裡提到的「工具」，到底是怎麼接上 agent 的。

**資料來源**：skill 的格式與漸進式揭露見 Anthropic〈[Equipping agents for the real world with Agent Skills](https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills)〉；開放標準見 [agentskills.io](https://agentskills.io/home)；捐贈 Agentic AI Foundation 與 70 個平台的說法見 [Anthropic 公告](https://www.anthropic.com/news/donating-agent-skills-to-the-agentic-ai-foundation)（2026 年 10 月 22 日）；Dreamina CLI 見[官方頁面](https://dreamina.capcut.com/tools/dreamina-cli)。案例的 skill 內容取自 [biz-ai-video-course](https://github.com/Kouzui-HUANG/biz-ai-video-course)。產品功能以 2026 年 12 月 4 日的狀況為準。
