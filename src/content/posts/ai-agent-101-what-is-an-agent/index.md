---
title: "AI Agent 是什麼？從只會聊天到會動手：模型、harness，以及 Claude Code、Codex 的差別"
seoTitle: "AI Agent 是什麼？harness 是什麼？Claude 和 Claude Code、ChatGPT 和 Codex 差在哪：給影像創作者的白話入門"
excerpt: "多數影像人對 AI 的印象，還停在「一個很會聊天的對話框」。但這兩年 AI 最大的變化是 agent：它不只回答，還會自己動手把事做完。本文用馬具和攝影機 rig 比喻，拆解「模型＋harness＝agent」，說明 Claude 和 Claude Code、ChatGPT 和 Codex 差在哪，以及 agent 在 AI 影像製程裡負責哪些事。"
type: tutorial
urlSlug: ai-agent-101-what-is-an-agent
author: "黃宏瑞"
date: "2026-12-04"
cover: ./cover.jpg
coverAlt: "深褐底封面：左側大字「01」與「MODEL + HARNESS」「= AGENT」，下方五個小方格中第一格填滿靛藍色；右側是三層套疊的方框，最外層標 INTERFACE，中間一層靛藍虛線框標 HARNESS，四邊各有一個小圓點並標著 TOOLS、LOOP、MEMORY、RULES，最內層的實線方框寫著 MODEL，旁邊一道弧形箭頭"
readMin: 15
level: beginner
series:
  id: ai-agent-101
  part: 1
  label: "AI Agent 是什麼？harness 又是什麼？"
tools:
  - claude
  - chatgpt
  - codex
---

多數影像人對 AI 的印象，還停在「一個很會聊天的對話框」：問它問題、請它改文案、幫忙想提示詞。

但 AI 在 2025 到 2026 年間，從「會聊天」變成了「會做事」。這個變化大多發生在工程師的圈子裡，很少有人用影像人的語言講過。

而 AI 影像的製作，從來不是「生成素材、剪成作品」這麼簡單。中間有大量的細節：鏡頭表、提示詞、上百個生成版本的整理、規格檢查、各種中繼小工具，以及和 AI agent 分工合作的部分。會不會用 agent，決定了這些細節是你一件件手動處理，還是交代出去，自己專心做創作上的判斷。

## 一、會講和會做：聊天 AI 與 AI agent

先看一個最常見的情境。你想把一個資料夾裡 40 支影片的長度和解析度整理成表格。

用聊天 AI，它會告訴你「可以用某某軟體查看影片資訊，步驟如下……」，然後你照著做，一支一支查、一格一格填。遇到問題，再回去問。

用 agent，你說一句「幫我把 footage 資料夾裡影片的長度和解析度做成表格」，它就自己去打開資料夾、查每支影片、把表格做出來，最後告訴你檔案放在哪裡，順便提醒你有兩支影片的幀率跟其他的不一樣。

<figure class="dg">
<div class="dg-vs">
<div><b>聊天 AI：電話另一頭的顧問</b><ol class="dg-steps"><li>你問問題</li><li>它回答「你可以這樣做」</li><li>你複製貼上，自己動手</li><li>出錯了，回去再問</li></ol></div>
<div class="is-key"><b>AI agent：進到工作室的助理</b><ol class="dg-steps"><li>你交代目標</li><li>它擬定做法，自己動手</li><li>它檢查結果，不對就修</li><li>它回報成果和注意事項</li></ol></div>
</div>
<figcaption>差別不在聰不聰明，而在誰動手。聊天 AI 給建議，agent 把事做完。</figcaption>
</figure>

**agent（代理）** 這個詞的意思就是「代替你去辦事的人」，像經紀人、代理商。AI agent 就是能代替你把一件事從頭做到尾的 AI。

## 二、拆開 agent：模型＋harness

agent 由兩個部分組成。

### 模型：會想，但沒有手

**模型（model）** 是 AI 的大腦，例如 Anthropic 的 Claude 系列、OpenAI 的 GPT 系列。它很會讀、很會想、很會寫，也看得懂圖片。

但模型本身只會一件事：收到一段內容，回覆一段內容。它不能打開你的資料夾，不能執行轉檔，不能存檔。就算它知道該怎麼做，也只能「說」出來。

### Harness：讓大腦接上手腳的那一套

**harness** 的原意是「馬具」，也就是套在馬身上的挽具和韁繩。一匹好馬力氣再大，也要套上挽具、接上車、拉上韁繩，才會變成一輛能載貨、能被駕馭的馬車。

AI 的 harness 是包在模型外面的那一套程式。Claude Code 的官方文件是這樣定義的：harness 是把語言模型變成能幹的 agent 的那套工具、上下文管理和執行環境，並直接說「Claude Code is the harness; Claude is the model inside it.」（Claude Code 是 harness，Claude 是裡面的模型。）

harness 主要提供四樣東西：

<figure class="dg">
<div class="dg-nest">
<span class="dg-tag">INTERFACE</span><b>介面：你跟它說話的地方</b><small>桌面 app、終端機、網頁、編輯器的外掛</small>
<div class="dg-nest">
<span class="dg-tag">HARNESS</span><b>Harness：手腳與工作規則</b><small>同一顆大腦，換一套 harness，能做的事就完全不同</small>
<ul class="dg-chips"><li><b>工具</b>讀寫檔案、執行指令、上網</li><li><b>記憶</b>專案說明檔、對話紀錄</li><li><b>權限</b>哪些事要先問過你</li><li><b>迴圈</b>做、看結果、再做，直到完成</li></ul>
<div class="dg-nest is-key">
<span class="dg-tag">MODEL</span><b>模型：大腦</b><small>Claude、GPT 等。負責理解、判斷、決定下一步。</small>
</div>
</div>
</div>
<figcaption>agent 的三層結構。你看到的是最外層的介面，真正讓它「會做事」的是中間那層 harness。</figcaption>
</figure>

### 用攝影機來理解

如果你是拍片的人，可以這樣想：模型是感光元件，harness 是機身和 rig。

同一顆感光元件，裝在手機裡和裝在電影機的 rig 上，能拍的東西完全不同。電影機有專業的鏡頭接環、監看、跟焦、錄製格式、穩定器，感光元件的能力才完全發揮出來。

AI 也一樣。**同一個 Claude 模型，在網頁聊天裡和在 Claude Code 裡，能做的事完全不同。** 差別不在大腦，在 harness。

### Agent 的迴圈：做、看、再做

harness 最關鍵的功能是那個迴圈。回到開頭的例子，agent 實際的工作過程大概是這樣（簡化版）：

| 輪 | 它想 | 它做 | 它看到 |
|---|---|---|---|
| 1 | 先看有哪些檔案 | 列出資料夾 | 40 支影片 |
| 2 | 要讀影片資訊 | 用查詢工具讀 | 37 支成功、3 支失敗 |
| 3 | 失敗的檔名有空白 | 換個寫法重讀 | 全部成功 |
| 4 | 整理成表 | 寫出 specs.csv | 40 筆，數量對 |
| 5 | 有異常要提醒 | 回報給你 | 兩支是 25 fps |

<figure class="dg">
<ol class="dg-flow">
<li><span class="dg-tag">THINK</span><b>想</b><small>判斷下一步該做什麼</small></li>
<li><span class="dg-tag">ACT</span><b>做</b><small>用工具動手</small></li>
<li><span class="dg-tag">OBSERVE</span><b>看</b><small>讀取執行的結果</small></li>
<li class="is-key"><span class="dg-tag">CHECK</span><b>判斷</b><small>完成了嗎？出錯了嗎？</small></li>
</ol>
<div class="dg-loopback"><span>↺ 還沒完成，就帶著結果再來一輪</span></div>
<figcaption>agent 迴圈。第三輪遇到錯誤，它沒有停下來問你，而是自己換了做法。聊天 AI 做不到這件事，因為它看不到執行的結果。</figcaption>
</figure>

整理成一個公式：

> **agent ＝ 模型 ＋ harness**，在迴圈裡把你交代的目標做完。

## 三、Claude 和 Claude Code、ChatGPT 和 Codex 差在哪

理解了「模型＋harness」，這個問題就好回答了：**同一家公司、同一批模型，套上不同的 harness，變成不同的產品。**

| 產品 | 出品 | 主要定位 | 能動你電腦的檔案嗎 |
|---|---|---|---|
| Claude（App） | Anthropic | 對話與一般工作 | 付費版桌面 app 可，限你指定的資料夾 |
| Claude Code | Anthropic | 在電腦上做事的 agent | 可以，這是本業 |
| ChatGPT | OpenAI | 對話與一般工作 | 桌面 app 可使用本機檔案 |
| Codex | OpenAI | 寫程式的 agent | 可以，這是本業 |

幾個補充：

- **聊天 app 也在長出 agent 能力。** OpenAI 在 2026 年 7 月推出 ChatGPT Work，把 Codex 的技術帶進 ChatGPT，讓它能跨 app 和檔案做事，原本的「代理模式」（agent mode）已經停用。Anthropic 則在 2026 年 9 月把原本獨立的 Cowork（把 Claude Code 的做事能力帶到非程式工作）和聊天合併成同一個 Claude。所以兩者的界線正在變模糊。
- **「Code」系列仍然是最完整的 harness。** Claude Code 和 Codex 是為「在電腦上做事」打造的：讀寫檔案、執行指令、串接各種工具、做版本控制，這些是它們的本業。素材管線、批次處理、做小工具，都是用它們。本系列的例子以我們製程裡主要使用的 Claude Code 為主，Codex 的概念大同小異。
- **Codex 這個名字有過兩個意思。** 2021 年 OpenAI 也有一個叫 Codex 的模型。現在說的 Codex 是 agent 產品。OpenAI 的說明中心是這樣分工的：一般工作在 ChatGPT 裡用 Chat 或 Work，寫軟體再切到 Codex。不過 OpenAI 也提到，Codex 雖然起家於寫程式，已經有超過一百萬人拿它做軟體開發以外的工作。

### 為什麼名字裡有「Code」，影像人也該用？

Claude Code 名字裡的「Code」讓很多人以為只有工程師能用。但想想工程師的工作是什麼：**一堆檔案，加上一堆工具。** 讀檔、改檔、執行工具、檢查結果、存版本。

AI 影像的工作也是如此：一堆素材檔，加上一堆工具（轉檔、抽格、生成服務、剪輯軟體）。為工程師打造的 harness，剛好也是最適合處理影像素材的 harness。

至於要不要寫程式？不用。你用中文交代，它在背後寫它需要的程式。這是第五篇「用嘴創作」的主題。

## 四、在一家 AI 影像公司裡，agent 做什麼

以我們的製程來說，從劇本到交片，agent 參與的位置大概是這樣：

<figure class="dg dg--wide">
<ol class="dg-flow">
<li><span class="dg-tag">PRE</span><b>前期</b><small>拆鏡頭表、整理設定與參考</small></li>
<li class="is-key"><span class="dg-tag">PROMPT</span><b>提示詞</b><small>依公司寫法批次產出</small></li>
<li><span class="dg-tag">GENERATE</span><b>生成</b><small>人選模型、看結果、做取捨</small></li>
<li class="is-key"><span class="dg-tag">WRANGLE</span><b>素材整理</b><small>改名、分類、查規格、選片表</small></li>
<li><span class="dg-tag">EDIT</span><b>剪輯</b><small>人剪，agent 排粗剪、做檢查</small></li>
<li class="is-key"><span class="dg-tag">DELIVER</span><b>交付</b><small>多版本輸出、出片檢查</small></li>
</ol>
<figcaption>亮框的是 agent 主要接手的環節。創意判斷留給人，重複又費時的場務交給 agent。</figcaption>
</figure>

接下來四篇，就是把這張圖拆開來講：

<figure class="dg">
<ul class="dg-cards">
<li><span class="dg-tag">PART 02</span><b><a href="/post/ai-agent-101-local-agent-media/">本機 agent 與素材管理、剪輯</a></b><small>為什麼 agent 要裝在自己的電腦上，它能接手哪些素材工作。</small></li>
<li><span class="dg-tag">PART 03</span><b><a href="/post/ai-agent-101-skills/">Skill：AI 的工作手冊</a></b><small>把團隊的提示詞功力與做法寫成手冊，讓每個人交代出去的水準一致。</small></li>
<li><span class="dg-tag">PART 04</span><b><a href="/post/ai-agent-101-api-cli-mcp/">API、CLI、MCP：三種接口</a></b><small>agent 怎麼接上生成服務、轉檔軟體和雲端工具。</small></li>
<li><span class="dg-tag">PART 05</span><b><a href="/post/ai-agent-101-vibe-creating/">用嘴創作：vibe creating</a></b><small>像導演一樣指揮 agent：工作單、notes、驗收、存檔。</small></li>
</ul>
</figure>

## 五、開始用：方案與安裝

想自己試試看，需要準備以下環境（方案與價格以 2026 年 12 月 4 日為準，之後可能調整）：

- **Claude Code**：需要 Claude 的 Pro 方案（每月 20 美元）以上，免費版不含 Claude Code。下載 Claude 桌面 app（macOS、Windows），登入後切到 Code 分頁就能使用，不需要開終端機。
- **Codex**：包含在 ChatGPT 的桌面 app 裡。免費版與 Go 方案可以在桌面 app 試用，但額度有限；Plus 方案（每月 20 美元）起，網頁、終端機、編輯器外掛都能用。

## 常見問題

**免費版 ChatGPT 不夠用嗎？**

**答**：拿來聊天、問問題夠用。但要讓 AI 直接處理你電腦裡的素材、反覆執行工具、把整件事做完，就需要 agent。免費方案通常有額度限制，或不含完整的 agent 功能。

**agent 會不會自己亂做事？**

**答**：harness 裡有權限設定，可以規定哪些動作要先問過你，例如刪除檔案、執行有風險的指令。剛開始用時，建議保留這些確認，熟悉之後再慢慢放手。第二篇會講素材相關的安全守則。

**agent 會取代剪接師、美術嗎？**

**答**：它接手的是重複、費時、不需要美感判斷的場務：改名、查規格、整理、批次輸出。什麼鏡頭好、節奏對不對、畫面美不美，還是要由人判斷。會用 agent 的創作者，能把更多時間留給這些判斷。

**Claude 跟 ChatGPT 哪個比較好？**

**答**：兩家都在快速更新，各有擅長，彼此的功能也越來越接近。比起選邊站，更重要的是理解 agent 的運作方式：這套觀念在兩邊都通用。

---

**資料來源**：harness 的定義見 [Claude Code 官方術語表](https://code.claude.com/docs/en/glossary)；OpenAI 對 Codex harness 的說明見〈[Unlocking the Codex harness](https://openai.com/index/unlocking-the-codex-harness)〉（2026 年 2 月 4 日）；ChatGPT Work 見 [OpenAI 公告](https://openai.com/index/chatgpt-for-your-most-ambitious-work)（2026 年 7 月 9 日）；Cowork 與聊天合併見 [Claude 官方部落格](https://claude.com/blog/cowork-is-now-claude)（2026 年 9 月 16 日）；方案與價格見 [Claude](https://claude.com/pricing) 與 [Codex](https://learn.chatgpt.com/docs/pricing) 的價格頁。產品功能與價格以 2026 年 12 月 4 日的狀況為準。
