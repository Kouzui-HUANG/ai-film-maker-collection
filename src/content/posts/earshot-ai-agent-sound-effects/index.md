---
title: "讓 AI Agent 幫影片配音效：開源專案 earshot 怎麼裝、怎麼用"
seoTitle: "earshot 教學與實測｜用 Claude Code 做免費可商用音效：MCP 安裝、環境音與擬音用法、33 個音效試聽結果"
excerpt: "earshot 是免費的開源工具，讓 Claude Code 這類 AI agent 用一句話做出音效檔，可以商用，不必標示出處。我裝起來聽了 33 個成品：六種環境音全部能用，爆炸、低沉重擊和動物叫聲沒有一個達到可用。本文附試聽、安裝方法，以及一場雨夜戲從聲音清單到混音的做法。"
type: column
urlSlug: earshot-ai-agent-sound-effects
author: "黃宏瑞"
date: "2026-12-31"
cover: ./cover.jpg
coverAlt: "深褐底的聲音時間軸：左上角一行指令「> make the sound for this scene」，下方大字 EARSHOT，右上角以靛藍色標著 18 / 33 與 USABLE BY EAR；下半部五條音軌由上到下是 RAIN、THUNDER、STEPS、KNOCK、DOOR，雨聲的波形從頭鋪到尾，其他聲音各自出現在不同的秒數，敲門那一軌是靛藍色"
readMin: 9
tools:
  - claude
---

AI 短片剪到最後，常常會剩下一排沒有聲音的鏡頭。影片模型就算會自己生成聲音，每個鏡頭也是各生各的，同一場雨剪在一起，雨聲可能每換一個鏡頭就變一次。這時候需要的是一條從頭鋪到尾的雨聲，再加上幾個腳步、一聲關門。

去音效網站找當然可以，只是要搜尋、試聽、看授權、下載、改檔名，每個聲音重來一次。用開源專案 [earshot](https://github.com/Leonxlnx/earshot)，可以改成直接對 AI agent 說：「幫這場戲做 60 秒的窗邊雨聲。」幾秒之後，資料夾裡就多了一個 WAV 檔。

我把它裝進 Claude Code，做了 33 個音效，逐一聽過。環境音可以放心交給它；擬音有好有壞，要挑；爆炸、低沉重擊和動物叫聲，我聽到的都還不能用，建議先找別的來源。每個檔案也都要自己聽過，因為幫你做音效的 agent 聽不見。

> 本文測試的是 earshot 1.0.0（2026 年 12 月 31 日的最新版本），在一台 M3 的 Mac 上執行。試聽只有我一個人，沒有遮住名稱，可用與否是我自己的標準。第三節的六段音效都是 earshot 直接輸出後轉成 MP3，沒有另外修過；第一節的雨夜原本偏小聲，我把整體音量提高了 10 分貝，並壓住最大聲的瞬間。

## 一、一場 19 秒的雨夜

<figure class="sfx">
<ul>
<li class="is-wide"><b>雨夜，有人來敲門</b><small>19 秒：窗邊的雨、遠方的雷、踩過碎石的腳步、敲門三下、門關上</small><audio controls preload="none" aria-label="試聽：雨夜，有人來敲門" src="/media/posts/earshot-ai-agent-sound-effects/scene.mp3"></audio></li>
</ul>
<figcaption>五種聲音都由 earshot 做出來，起點和音量由 Claude 安排，沒有用到剪輯軟體，也沒有下載任何素材。</figcaption>
</figure>

這段聲音是 Claude 呼叫 earshot 排出來的，改到第三版定案。雨聲從頭鋪到尾，雷聲在第 1 秒進來，腳步從第 7.5 秒開始，敲門在第 12.6 秒，門在將近第 17 秒關上。

## 二、earshot 是什麼

earshot 由開發者 Leon Lin 在 2026 年 10 月公開，程式碼採 MIT 授權，11 月推出 1.0 版。它可以當成一般的指令工具，也可以透過 [MCP](/post/ai-agent-101-api-cli-mcp/) 接到 Claude Code 這類 agent，讓 agent 自己去呼叫。

它的音效來源和常見的兩種做法不同：

| 做法 | 聲音從哪裡來 | 要留意的事 |
|---|---|---|
| 音效素材庫 | 別人錄好的檔案 | 每個檔案的授權可能不同，長度固定 |
| AI 音效生成模型 | 模型依提示詞生成 | 商用條款依各家規定，有的要付費，有的要在自己的電腦跑模型 |
| earshot | 程式依目錄裡的設計當場算出來 | 目錄裡沒有的聲音就做不好 |

目錄裡目前有 922 個設計。其中 309 個寫實的聲音，是從 692 段公有領域的錄音學來的：它把每段錄音拆成 56 個頻段，每 2 毫秒記一次音量，只留下這些數字，需要時再算出一個新的版本。其他設計有的把這些聲音疊在一起，有的用真實樂器的單音，有的純粹用公式寫成。

對做影片的人來說，有三點很實用：

- **不需要顯示卡，也不必連線**：做音效時只用處理器，基本安裝約 300 MB。在我的電腦上，透過 MCP 做一個音效不到一秒。
- **可以商用**：依專案的授權說明，做出來的聲音屬於做的人，商用也可以，不必標示出處。
- **可以重做**：同一個版本的 earshot，用同一個設計、同一個種子編號，每次算出來的檔案完全相同。檔案遺失時，照編號再做一次就好。

## 三、33 個音效的試聽結果

我聽完把每個音效分成三級：可用、普通、不行。結果是 18 個可用、5 個普通、10 個不行。其中 31 個是正常的需求：

| 類別 | 可用 | 普通 | 不行 |
|---|---|---|---|
| 環境音（6） | 窗邊的雨、遠方的雷、叢林夜晚、營火、城市街道、山上的風 | | |
| 擬音（11） | 碎石腳步、關門、敲門、玻璃破碎、出拳、心跳、相機快門 | 拔劍 | 布料摩擦、機械鍵盤、掌聲 |
| 轉場與提示（8） | 快速揮過、緊張漸強、單音提示、雙音提示 | 字卡出現 | 低沉重擊、巨大爆炸、輕柔的「啵」 |
| 動物、鑼缽與魔法（6） | 頌缽 | 熊吼、貓頭鷹、鑼 | 狼嚎、魔法 |

另外兩個是故意出的難題：一個是中文指令（試了兩句，得到同一個聲音），一個是目錄裡沒有的鬼魂低語。兩個都不行，原因在第六節。

<figure class="sfx">
<ul>
<li><b>窗邊的雨</b><small>可用・rain/window・10 秒</small><audio controls preload="none" aria-label="試聽：窗邊的雨" src="/media/posts/earshot-ai-agent-sound-effects/rain.mp3"></audio></li>
<li><b>碎石路上的腳步</b><small>可用・step/pebbles・3.5 秒</small><audio controls preload="none" aria-label="試聽：碎石路上的腳步" src="/media/posts/earshot-ai-agent-sound-effects/footsteps.mp3"></audio></li>
<li><b>敲門</b><small>可用・door/knock・0.9 秒</small><audio controls preload="none" aria-label="試聽：敲門" src="/media/posts/earshot-ai-agent-sound-effects/knock.mp3"></audio></li>
<li><b>緊張漸強</b><small>可用・rise/tension・4.5 秒</small><audio controls preload="none" aria-label="試聽：緊張漸強" src="/media/posts/earshot-ai-agent-sound-effects/riser.mp3"></audio></li>
<li class="is-bad"><b>巨大爆炸</b><small>不行・explosion/huge・4 秒</small><audio controls preload="none" aria-label="試聽：巨大爆炸" src="/media/posts/earshot-ai-agent-sound-effects/explosion.mp3"></audio></li>
<li class="is-bad"><b>狼嚎</b><small>不行・wolf/howl・4.4 秒</small><audio controls preload="none" aria-label="試聽：狼嚎" src="/media/posts/earshot-ai-agent-sound-effects/wolf.mp3"></audio></li>
</ul>
<figcaption>前四個我會直接用在影片裡，後兩個不會。英文是目錄裡的設計編號。</figcaption>
</figure>

環境音全部過關，我認為和它在影片裡的位置有關。雨聲、風聲本來就在背景，觀眾不會盯著某一滴雨聽。單次的聲音沒有這種寬容，11 個擬音只過了 7 個；爆炸和狼嚎更是整個畫面都在等它，一點不像就會出戲。

有人會問：音效網站上免費的錄音那麼多，為什麼要用會失敗的工具？對爆炸和動物來說，這個質疑成立，直接去找真實錄音比較快。環境音的情況不同，要的是「剛好 60 秒、頭尾接得起來、授權單純」的檔案，用錄音得自己剪接循環點，用 earshot 只要把秒數說出來。

這個結果只代表我聽過的部分。我聽的是每個需求的第一個答案，或是我指定的一個設計；922 個設計只聽了 33 個。例如爆炸在目錄裡還有其他版本，不滿意時可以請 agent 換一個再聽。

## 四、安裝

你需要一個能執行指令的 agent（本文用 Claude Code），以及安裝 Python 工具用的 [uv](https://docs.astral.sh/uv/)。不熟終端機的話，把下面兩行貼給 Claude Code，請它先說明每一行會做什麼，再替你執行；電腦裡沒有 uv，也請它一起裝好。

```bash
uv tool install "earshot[mcp] @ git+https://github.com/Leonxlnx/earshot@613c86743cc912c1dbbbf7a8c54ac472184b5b05"
```

```bash
claude mcp add earshot --scope user -- earshot mcp
```

第一行安裝 earshot，最後那串從 `@613c` 開始的編號，把版本鎖定在我測試的這一版；想用最新版，刪掉這串編號就好。第二行把它登記到 Claude Code，之後在每個專案都能用。只裝了 Claude 桌面版的電腦，終端機可能會說找不到 `claude`，這時請 Claude Code 自己登記。

登記完重新開一個對話，對 Claude 說「用 earshot 做一個敲門聲，存到桌面」，桌面上出現檔案就是成功了。第一次會比較慢，因為程式要先在你的電腦上編譯。

安裝時注意兩件事：

- **從 GitHub 裝，不要直接 `pip install earshot`**：Python 官方套件庫上同名的 `earshot` 是別人的另一個專案。
- **這是很新的專案**：從公開到現在不到三個月，仍在頻繁修改。工作用的電腦建議鎖定版本，確認新版沒有問題再更新。

想移除時執行 `claude mcp remove earshot -s user`，再執行 `uv tool uninstall earshot`。

## 五、用在一支影片裡

### 1. 先列聲音清單，再開始做

把分鏡表或剪好的時間碼交給 agent，請它先列清單，不要急著產出檔案：

```text
讀這份分鏡表，把每場戲需要的聲音列成一張表：
環境音、擬音、轉場各一欄，標上開始的秒數和長度。
先不要做音效，等我確認。
```

這張表決定了後面要做多少聲音，也讓你先刪掉不需要的。一場戲通常只要一條環境音，加上兩三個和動作對得上的擬音。

### 2. 一次交代一場戲

清單確認之後，再請它開始做：

```text
用 earshot 做第三場的聲音，一個聲音存一個 WAV，放進「音效/第三場」。
earshot 看不懂中文，請先翻成英文再送出。
- 窗邊的雨，60 秒，要能循環
- 遠方的雷，做 3 個版本
- 碎石路上的腳步，7 步
- 敲門三下
做完列一張表：設計編號、種子編號、長度、最大聲在第幾秒。
如果 earshot 說沒有這個聲音、只給了最接近的，請停下來告訴我。
```

最後兩行最好每次都寫。設計編號和種子編號讓你之後能做出一模一樣的檔案；「最大聲在第幾秒」可以拿來對畫面，例如關門聲最響的地方在檔案的第 1 秒，要對準門關上的那一格，檔案就提早 1 秒開始。

### 3. 環境音做得比畫面長

環境音的長度可以指定，最長 120 秒，做出來的檔案頭尾相接，要更長就在剪輯軟體裡重複。每種聲音有自己的最短循環長度，例如山上的風要 12 秒以上才接得起來，低於這個長度它會在回覆裡說明。

拍台灣的故事要多留意地點。earshot 的城市街道是從一段倫敦街頭的錄音學來的，叢林夜晚也來自某一段特定的錄音。鋪在台北的巷口，聽起來可能就少了機車。這種場景用手機去現場錄一分鐘，會比任何工具都準。

### 4. 排進剪輯軟體

earshot 做出來的是 48 kHz 立體聲的 WAV，這是影片常用的規格，直接拉進 DaVinci Resolve 或 Premiere Pro 就能用。環境音放一軌，擬音放一軌，之後調音量比較方便。

想先聽大概的感覺，也可以請 agent 直接把整場疊成一個檔案，像第一節那段雨夜。這適合拿來做粗剪，或是給配樂、音效師當參考。正式混音時還是分軌，因為疊在一起之後就沒辦法單獨調某一個聲音。

## 六、三個會踩到的地方

**中文指令會得到不相干的聲音。** 我直接輸入「木門關上的聲音」和「遠方的雷聲」，兩次都得到同一個 0.09 秒的悶響。earshot 的文字判讀靠一份英文詞表，另外支援部分德文。平常用中文和 agent 說話沒有問題，請它翻成英文再送就好。

**沒有的聲音，它會拿最接近的代替。** 我要「黑暗山中詭異的鬼魂低語」，得到的是一個人的嘆氣聲。回覆裡有寫這是猜的，但檔案照樣存進資料夾，agent 沒有轉告，你就不會知道。作者自己用 220 句沒調校過的需求測試，第一個選項就選對的比例是 69.1%。所以每次都要看它選了哪個設計，選錯就把編號直接指定給它。

**回報 clean 只表示檔案沒有技術問題。** earshot 每次都會檢查爆音、破音、尾巴有沒有被切斷，沒問題就寫上 clean。第一節那段雨夜，前兩版也都是 clean，但第一版的關門聲和雨聲一樣大，幾乎被蓋住，腳步聲也只有一步。Claude 是量了每半秒的音量才發現的。音量可以量，好不好聽量不出來：33 個音效全部通過檢查，還是有 10 個不能用。

earshot 另外有一組「聆聽」功能，要下載兩個模型（約 1.1 GB），讓模型替 agent 判斷聲音像什麼。我沒有裝這一組，所以無法評價；作者在文件裡寫明，模型打的分數和他自己聽的結果對不上。

所以分工可以這樣定：找聲音、算長度、命名、排進時間軸，交給 agent；每個檔案按下播放，決定留或不留，由你來做。

## 常見問題

**earshot 做的音效可以用在商業影片嗎？**

**答**：可以。專案的授權說明寫明，做出來的聲音屬於做的人，任何用途都可以，包含商用，也不必標示出處。它學習的錄音來自 CC0 或明確放棄著作權的公有領域來源，每一段的出處都列在專案裡。

**會把我的檔案上傳到網路嗎？**

**答**：做音效的過程都在你的電腦上，不會上傳。唯一的例外是一個選用的評論功能，會把音檔送到 Google 的 Gemini，要有金鑰並且明確同意才會執行，用不到就不要設定。你和 agent 的對話內容，則照原本使用的 AI 服務規定處理。

**不用 Claude Code 可以嗎？**

**答**：可以。支援 MCP 的 agent，把啟動指令設成 `earshot mcp` 就能接上；也可以自己在終端機輸入 `earshot make "rain on a window" -o rain.wav`。本文只測過 Claude Code 和終端機。

**可以做配樂、對白或旁白嗎？**

**答**：不行。earshot 只做音效，不做歌曲、說話和歌聲。配樂和配音要用其他工具。

**想要 MP3，為什麼做不出來？**

**答**：WAV 和 FLAC 可以直接輸出，MP3、OGG、M4A 要先安裝 ffmpeg。剪輯用 WAV 就好，環境音更不建議存成 MP3，因為循環時接點可能出現空隙。

---

### 資料來源

- earshot：[GitHub 專案頁與說明文件](https://github.com/Leonxlnx/earshot)、[能力與限制](https://github.com/Leonxlnx/earshot/blob/main/docs/LIMITS.md)、[驗證數據](https://github.com/Leonxlnx/earshot/blob/main/docs/VALIDATION.md)（2026-12-31 擷取，版本 613c867）
- 錄音出處：[寫實音效](https://github.com/Leonxlnx/earshot/blob/main/earshot/data/resyn/CREDITS.md)、[環境音](https://github.com/Leonxlnx/earshot/blob/main/earshot/data/textures/CREDITS.md)
- 官方示範：[earshot 試聽網站](https://leonxlnx.github.io/earshot-site/)，可以先聽過目錄裡的聲音再決定要不要安裝
- 本站實測：33 個音效的試聽評分，2026-12-31
