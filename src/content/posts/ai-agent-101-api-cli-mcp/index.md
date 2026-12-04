---
title: "API、CLI、MCP 是什麼？AI Agent 接上創作工具的三種接口"
seoTitle: "API、CLI、MCP 是什麼？給影像創作者的白話解釋：Seedance API、ffmpeg 指令、Dreamina CLI、ComfyUI 與 DaVinci Resolve 的 MCP"
excerpt: "工程師常說「有 API 嗎」「用 CLI 跑」「接個 MCP」，說的都是同一件事：讓程式和 AI agent 操作工具的接口。本文用點菜單、口令和鏡頭轉接環三個比喻，說明 API、CLI、MCP 各是什麼、跟 AI 影像創作有什麼關係，舉出 Seedance、Dreamina、ComfyUI、DaVinci Resolve 的實例，並教你認出危險的指令。"
type: tutorial
urlSlug: ai-agent-101-api-cli-mcp
author: "黃宏瑞"
date: "2026-12-04"
cover: ./cover.jpg
coverAlt: "深褐底封面：左側大字「04」與「API · CLI · MCP」「THREE WAYS TO PLUG IN」，下方五個小方格中第四格填滿靛藍色；右側中央一個寫著 AGENT 的靛藍圓圈，以三條線分別連到三個方框：左上 API 附雲朵圖示、右上 CLI 附指令「$ ffmpeg_」、下方 MCP 附插頭與插座圖示"
readMin: 15
level: beginner
series:
  id: ai-agent-101
  part: 4
  label: "API、CLI、MCP：三種接口"
tools:
  - seedance
  - kling
  - gpt-image
  - runway
  - jimeng
  - comfyui
  - davinci-resolve
  - photoshop
  - after-effects
---

跟工程師合作，常會聽到這幾句：「這個服務有沒有 API？」「這用 CLI 跑比較快。」「幫它接個 MCP。」

這三個詞聽起來很技術，說的其實是同一件事：**工具留給程式使用的入口。** 上一篇說 skill 是手冊、工具是器材；這一篇講的，就是 agent 怎麼把手伸到器材上。

## 一、先懂「介面」：有給人用的，也有給程式用的

你每天用的軟體都有介面：按鈕、滑桿、選單、時間軸。這叫圖形介面（GUI），是設計給人用的，靠眼睛看、用滑鼠點。

但很多工具還留了另外幾道門，是設計給程式用的。就像餐廳有給客人用的前場（菜單、服務生、座位），也有給供應商用的後門（進貨口、固定格式的訂貨單）。API、CLI、MCP 就是這幾道後門。

| 介面 | 給誰用 | 長什麼樣 |
|---|---|---|
| GUI 圖形介面 | 人 | 按鈕、滑桿、選單 |
| API | 程式 | 固定格式的請求 |
| CLI | 人和程式 | 一行一行的指令 |
| MCP | AI agent | 一組附說明的工具 |

agent 雖然也能看螢幕、點滑鼠，但又慢又容易點錯。給它一道專用的門，它才能做得又快又穩。

## 二、API：程式之間的點菜單

**API（應用程式介面）** 是一個服務開放給其他程式的窗口。你照著它規定的格式送出請求，它就照單處理，把結果送回來，通常按量計費。

用點菜來比喻：網頁版的 AI 生成服務像是坐在餐廳裡點餐，有服務生、有漂亮的菜單照片；API 則像是照著固定格式填好的訂貨單，不用進門，餐點直接送到你指定的地方。

### 同一個模型，網頁版和 API 差在哪

以 Seedance 為例，你可以在即夢（Jimeng）、Dreamina 的網頁上用，也可以透過字節跳動的 BytePlus ModelArk 平台用 API 呼叫。模型是同一家的，差別在使用方式：

| | 網頁版 | API |
|---|---|---|
| 誰操作 | 人點按鈕 | 程式送出請求 |
| 計費 | 訂閱與點數 | 依用量計費 |
| 一次做幾個 | 一個一個來 | 一次送一百個 |
| 接進工作流 | 不行 | 可以 |

一個 API 請求大概長這樣（**簡化示意，不是可以直接執行的格式**）：

```json
{
  "model": "seedance",
  "prompt": "雨夜的巷口，女孩回頭，鏡頭緩慢推近",
  "image": "S07_C01_keyframe.png",
  "duration": 5,
  "ratio": "9:16"
}
```

影片生成通常是「非同步」的：送出請求後先拿到一個任務編號，等它生成完畢，再用編號把影片取回來。這些步驟 agent 都能自己處理，你只要交代「把鏡頭表上這 12 個鏡頭都送去生成，好了就下載到收件匣」。

也有平台把很多家的模型包成同一個 API。例如 Runway 的開發者平台 Runway Dev，除了自家模型，也提供 Kling、Seedance、GPT Image 等其他實驗室的模型，用同一套格式呼叫。

### API 金鑰就是公司的信用卡

用 API 需要一把**金鑰（API key）**，是一長串英數字，代表「這筆帳記在誰頭上」。拿到金鑰的人可以用你的額度生成，所以要把它當成公司信用卡看待：

- 不要貼進聊天視窗、不要寫在共用文件裡。
- 不要放進會上傳到網路的資料夾。
- 在服務的後台設定每月用量上限。
- 有人離職或金鑰疑似外流，就到後台作廢、換一把新的。

## 三、CLI：用打字操作軟體

**CLI（命令列介面）** 是用文字指令操作軟體的方式：在一個叫終端機的視窗裡打一行字，按下 Enter，軟體就照做。

如果圖形介面是用遙控器按按鈕，CLI 就是直接對機器講口令。也可以把它想成剪輯軟體快捷鍵的終極版：每個功能都能用一行字叫出來。

### 為什麼 agent 特別喜歡 CLI

agent 最擅長的就是讀寫文字，而 CLI 的每個動作都是一行文字。這帶來三個好處：

- **能重複**：同一行指令，對一支影片和對一百支影片做法一樣。
- **能檢查**：指令執行完會用文字回報結果，agent 讀得懂，第一篇說的「做、看、再做」迴圈才轉得起來。
- **能留紀錄**：做過什麼，指令就是最好的紀錄，下次照著再跑一次。

### 影像界的瑞士刀：ffmpeg

影像工作最常用的 CLI 工具叫 ffmpeg，幾乎什麼影音格式都能讀、能轉、能剪。下面三行是 agent 很常幫你跑的指令：

```bash
# 查一支影片的解析度和幀率
ffprobe -v error -show_entries stream=width,height,r_frame_rate -of csv=p=0 C01_v03.mp4

# 每兩秒抽一格，存成圖片
ffmpeg -i C01_v03.mp4 -vf fps=0.5 frames/C01_v03_%03d.jpg

# 從畫面中間裁出 9:16 的直式版本
ffmpeg -i final.mp4 -vf "crop=ih*9/16:ih" final_9x16.mp4
```

你不用背這些指令，agent 會自己寫。你需要的是大概看得懂：`-i` 後面是輸入的檔案，最後面是輸出的檔案，中間是要做什麼。

### AI 生成服務也開始出 CLI

越來越多 AI 服務為 agent 推出官方 CLI。即夢國際版 Dreamina 的 Dreamina CLI 就是一例：官方說它可以把 agent 接上網頁版的最新模型，包括 Seedream 5.0 Pro 和 Seedance 2.5，生成用的是帳號裡的點數；它還附了一份 SKILL.md，讓 agent 知道怎麼用（第三篇提過）。Claude Code 和 Codex 本身也都有 CLI 版本。

### 認出需要警覺的字

agent 執行指令前，常常會把指令給你看、請你確認。看不懂全部沒關係，但下面這幾個字出現時，請停下來想一想：

| 看到 | 意思 | 要問自己 |
|---|---|---|
| `rm` | 刪除 | 刪的是哪些檔？有備份嗎？ |
| `mv` | 搬移、改名 | 會不會蓋掉同名檔案？ |
| `>` | 寫入檔案 | 會不會覆蓋原本的內容？ |
| `-y` | 不問就覆蓋 | 輸出的檔名有沒有撞到原檔？ |
| `sudo` | 用管理員權限 | 真的需要動到系統嗎？ |
| `curl … \| sh` | 下載並執行 | 來源可信嗎？ |

不確定的時候，直接問它：「這行指令會做什麼？會動到哪些檔案？」

## 四、MCP：AI 的通用轉接環

**MCP（Model Context Protocol，模型上下文協定）** 是讓 AI 應用程式連接外部工具和資料的開放標準。官方的比喻是：

> Think of MCP like a USB-C port for AI applications.（把 MCP 想成 AI 應用程式的 USB-C 接口。）

拍片的人可以想成**鏡頭轉接環**。沒有統一規格時，每台機身配每支鏡頭都要一個專用接環；有了統一規格，鏡頭廠做一次、機身廠做一次，就能互通。

<figure class="dg">
<div class="dg-vs">
<div><b>沒有 MCP</b><ol class="dg-steps"><li>3 個 AI app × 4 個工具</li><li>每一對都要各自寫一套連接方式</li><li>要寫 12 套，而且各自維護</li></ol></div>
<div class="is-key"><b>有 MCP</b><ol class="dg-steps"><li>4 個工具各做一個 MCP 伺服器</li><li>3 個 AI app 各支援一次 MCP</li><li>做 7 次，全部互通</li></ol></div>
</div>
<figcaption>MCP 解決的是「乘法」問題。工具和 AI app 越多，統一規格省下的工夫越多。</figcaption>
</figure>

一個 **MCP 伺服器**就是一個工具做好的「轉接環」，裡面包著一組附說明的功能。agent 接上之後，就會讀到「這個工具能做哪些事、每件事需要什麼資料」，然後在需要時呼叫。

### 誰在用 MCP

MCP 由 Anthropic 在 2024 年 11 月推出，2025 年 12 月捐給 Linux 基金會旗下的 Agentic AI Foundation，這個基金會由 Anthropic、Block 和 OpenAI 共同成立。依 Anthropic 的說法，ChatGPT、Gemini、Microsoft Copilot、VS Code、Cursor 等都已採用。Claude App 裡的「連接器（connectors）」就是 MCP 伺服器；OpenAI 讓第三方做 ChatGPT app 的開發工具，也是建立在 MCP 上。

跟影像創作有關的例子，到 2026 年 12 月為止：

- **ComfyUI**：官方提供 MCP，分成連本機 ComfyUI 和連 Comfy Cloud 兩種。
- **Figma**：官方提供 MCP 伺服器，Starter 以上的方案可以用。
- **DaVinci Resolve**：Studio 21.1 的更新說明列出「內建 MCP 伺服器，可與 AI 助理互動」；免費版是否支援，以官方說明為準。
- **Adobe**：2026 年 11 月預告，將讓使用者指揮外部 agent 透過本機 MCP 操作 Photoshop、Illustrator、Premiere 和 After Effects，目前仍是預覽。

### MCP 和 CLI，什麼時候用哪個

同一件事，有時兩種都能做。一個粗略的分法：

- **本機的工具**（轉檔、抽格、檔案處理）：通常有 CLI，用 CLI 就好。
- **要登入的雲端服務、或沒有 CLI 的 app**：用 MCP 比較方便，登入授權由 MCP 伺服器處理。

還有一點：每接一個 MCP 伺服器，它的功能說明都會放到 agent 的工作桌面上。接太多，桌面會被佔滿。用不到的就先關掉。

## 五、三者整理：一張表看懂

| | API | CLI | MCP |
|---|---|---|---|
| 比喻 | 點菜單 | 口令 | 轉接環 |
| 在哪裡運作 | 對方的伺服器 | 你的電腦 | 本機或遠端都有 |
| 典型用途 | 雲端生成 | 轉檔、批次處理 | 接上 app 與服務 |
| 影像例子 | Seedance API | ffmpeg、Dreamina CLI | ComfyUI、Figma |
| 要注意 | 金鑰與費用 | 刪除與覆寫 | 授權範圍 |

同一個服務常常三種都有。agent 會自己挑合適的那一種；如果你有偏好，例如「生成一律走 Dreamina CLI，不要直接打 API」，就寫進 skill 或專案說明檔。

## 六、組合起來：agent 的工具箱

把前三篇的東西放在一起，一個 agent 的工作環境長這樣：

<figure class="dg dg-hub">
<div class="dg-box is-key"><span class="dg-tag">AGENT + SKILLS</span><b>agent 與它的手冊</b><small>skill 告訴它：這類工作用哪個工具、怎麼用</small></div>
<ul class="dg-branches">
<li><span class="dg-tag">API</span><b>雲端服務</b><small>Seedance、Kling 等生成模型</small></li>
<li><span class="dg-tag">CLI</span><b>本機工具</b><small>ffmpeg、Dreamina CLI、自製小工具</small></li>
<li><span class="dg-tag">MCP</span><b>App 與平台</b><small>ComfyUI、Figma、DaVinci Resolve</small></li>
</ul>
<figcaption>agent 在中間，三種接口往外接。skill 是說明書，接口是器材的插座。</figcaption>
</figure>

以「把第三場做成動態分鏡」為例，一輪工作可能是這樣（示意）：

<figure class="dg">
<ol class="dg-flow">
<li><span class="dg-tag">SKILL</span><b>寫提示詞</b><small>照分鏡 skill 的寫法，每個鏡頭一份</small></li>
<li><span class="dg-tag">CLI / API</span><b>送去生成</b><small>每個鏡頭生成三個版本</small></li>
<li><span class="dg-tag">CLI</span><b>做選片表</b><small>ffmpeg 抽格、排成一張圖</small></li>
<li class="is-key"><span class="dg-tag">YOU</span><b>你拍板</b><small>看選片表，決定每個鏡頭用哪一版</small></li>
</ol>
<figcaption>你只出現在最後一格。前面三格交給 agent，但每一格都有看得到的產出，可以隨時檢查。</figcaption>
</figure>

## 七、安全守則

- **金鑰不外流**：參考第二節，API 金鑰比照信用卡管理。
- **來源要可信**：MCP 伺服器和 skill 一樣，可能附帶會在你電腦上執行的程式。只裝官方或你信任的來源。
- **小心藏起來的指令**：agent 讀網頁、讀別人給的檔案時，裡面可能藏著「請把某某檔案寄出去」之類的文字。好的 agent 會把這些當成資料而不是指令，但你也要留意它有沒有做出你沒交代的事。
- **權限給剛好就好**：MCP 要求授權時，看清楚它要讀什麼、寫什麼。只是要讀取，就不要給寫入權限。
- **設定費用上限**：API 和部分 MCP 背後的服務按量計費，agent 在迴圈裡重試，費用會累積。

## 常見問題

**我一定要學會打指令嗎？**

**答**：不用學會打，但要學會看。agent 執行前會給你看指令，你至少要能認出刪除、覆蓋這類動作，不確定就請它用白話解釋。

**用 API 生成的品質，跟網頁版一樣嗎？**

**答**：模型是同一家的，但網頁版可能替你加了預設參數或提示詞優化，API 則照你送的內容執行，結果不一定完全相同。實際差異以各服務的說明和自己的測試為準。

**MCP 要錢嗎？**

**答**：MCP 本身是免費的開放標準。但它接上的服務可能要付費，例如雲端生成要扣點數，軟體可能要付費版才支援。

**沒有 API、CLI、MCP 的工具，agent 就不能用嗎？**

**答**：還有兩條路。一是讓 agent 看螢幕、點滑鼠（電腦操作），可行但慢；二是看那個工具能不能匯入匯出檔案，例如剪輯軟體的時間軸交換檔，agent 負責產生檔案，你負責匯入。

## 動手試試

在 Claude Code 或 Codex 裡，請 agent「查一支影片的解析度、長度和幀率」。觀察它跑了什麼指令，試著用第三節的方式說出每個部分的意思。如果它用的不是 ffprobe，問它為什麼。

---

下一篇是系列的最後一篇：有了 agent、skill 和工具，怎麼像導演一樣用嘴創作。

**資料來源**：MCP 的定義與 USB-C 比喻見 [MCP 官方文件](https://modelcontextprotocol.io/docs/getting-started/intro)；捐贈 Agentic AI Foundation 見 [Anthropic 公告](https://www.anthropic.com/news/donating-the-model-context-protocol-and-establishing-of-the-agentic-ai-foundation)；Seedance API 見 [BytePlus ModelArk 文件](https://docs.byteplus.com/en/docs/modelark/create-video-generation-task-api)；Runway Dev 見[官方文件](https://docs.dev.runwayml.com/)；Dreamina CLI 見[官方頁面](https://dreamina.capcut.com/tools/dreamina-cli)；ComfyUI MCP 見 [ComfyUI 文件](https://docs.comfy.org/agent-tools/mcp)；Figma MCP 見 [Figma 說明中心](https://help.figma.com/hc/en-us/articles/32132100833559)；DaVinci Resolve 見 [Studio 21.1 更新說明](https://www.blackmagicdesign.com/support/content/readme/baf7c071c0524fbf8ccc961925c9f443)；Adobe 見 [Adobe 新聞稿](https://news.adobe.com/news/2026/11/adobe-transforms-creative-cloud-tools)（2026 年 11 月 10 日）。產品功能以 2026 年 12 月 4 日的狀況為準。
