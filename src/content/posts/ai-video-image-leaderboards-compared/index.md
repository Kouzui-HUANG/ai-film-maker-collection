---
title: "同一個模型，五張排行榜五種名次：arena.ai 以外的 AI 影片與圖片排行榜"
seoTitle: "AI 影片、圖片模型排行榜有哪些｜Artificial Analysis、OpenArt Arena、LibTV Arena、Design Arena 與 arena.ai 比較：誰投票、考什麼、怎麼讀"
excerpt: "想知道哪個 AI 影片模型最好，arena.ai 不是唯一的排行榜。本文比較 Artificial Analysis、OpenArt Arena、LibTV Arena、Design Arena 與 arena.ai 五張榜：評審是誰、題目怎麼出、收了哪些模型，以及同一個模型為什麼在不同榜上差了好幾名。"
type: column
urlSlug: ai-video-image-leaderboards-compared
author: "黃宏瑞"
date: "2026-12-21"
cover: ./cover.jpg
coverAlt: "深褐底上的名次走勢圖：五條直欄由左到右標著 ARENA、AA、DESIGN、LIBTV、OPENART，左側刻度從 #01 到 #20；幾條灰色折線在欄與欄之間上下交錯，一條靛藍色粗線的圓圈依序標著 5、4、13、2、1，在 DESIGN 那一欄掉到谷底、再爬回最上方。上方以大字寫著「SAME MODEL · FIVE BOARDS」，底部左邊是「IMAGE-TO-VIDEO RANKS · 2026.12.21」，右邊以靛藍色寫著「RANK DEPENDS ON THE JUDGE」"
readMin: 11
tools:
  - seedance
  - kling
  - wan
  - hailuo
  - pixverse
  - veo
  - vidu
  - gpt-image
  - nano-banana
  - seedream
---

2026 年 12 月 21 日這一天，我把五張影片模型排行榜並排打開。

Kling 4.0 在 arena.ai 的圖生影片榜排第 3，在 LibTV Arena 的參考生影片榜，是 8 個模型裡的第 7。HappyWan 在 Artificial Analysis 的圖生影片榜和 LibTV 的總榜都排第 1，在 arena.ai 的圖生影片榜卻進不了前 10。Seedance 2.5 在 OpenArt Arena 的影片總榜第 1，到了 Design Arena 的圖生影片榜掉到第 13。

這些都不是哪張榜算錯了。五張榜的評審不同、題目不同、收的模型也不同，各自回答的是不一樣的問題。本站在 9 月寫過〈[用 arena.ai 排行榜挑 AI 影片模型](/post/arena-ai-video-leaderboard/)〉，講的是 arena.ai 的分數怎麼讀。這篇把範圍放大到 arena.ai 以外的排行榜：每張榜是誰在投票、考什麼題、適合拿來看什麼，以及把它們放在一起時，該怎麼讀出有用的訊息。

> 本文的名次與分數都在 2026 年 12 月 21 日擷取；頁面另外標了資料日期的（arena.ai 標 12 月 16 日、Design Arena 標 12 月 21 日），表格裡會註明。排行榜每週都在變，你讀到時數字一定已經不同，本文的重點是每張榜的讀法。價格是各榜自己標示的價格，金額除特別註明外為美元。

## 一、五張榜，三種評審

先用一張表看五張榜的差別：

| 排行榜 | 經營者 | 誰的票算分 | 題目從哪來 |
| --- | --- | --- | --- |
| [arena.ai](https://arena.ai/leaderboard) | Arena（前身 LMArena） | 網站使用者，只算匿名時投的票 | 使用者自己輸入 |
| [Design Arena](https://www.designarena.ai/leaderboard) | Intelligence 公司 | 網站使用者 | 使用者實際輸入的題目 |
| [Artificial Analysis](https://artificialanalysis.ai/video/leaderboard/image-to-video) | 獨立評測公司 | 付費評審小組 | 自編題庫，影片每榜約 1,000 題 |
| [OpenArt Arena](https://openart.ai/arena) | 創作平台 OpenArt | 創作專家委員會與 tastemakers | 真實創作案例 |
| [LibTV Arena](https://www.libtv.com/arena) | LiblibAI 旗下的 LibTV | 約 200 位影視、廣告、動漫創作者 | 400 道創作者參與設計的考題 |

五張榜的基本做法都一樣：同一個題目交給兩個匿名模型，評審看完兩個結果選一個，再把大量兩兩對決的勝負換算成一條分數軸。前四張榜的方法說明都寫明用的是 Bradley-Terry 模型；LibTV 公布了總分、信賴區間與勝率，但沒有寫出統計方法。

真正的差別在「誰投票」。照評審分，可以分成三類：

1. **公開投票**：arena.ai 和 Design Arena。誰都能上網站投票，題目也是使用者自己打的。票數最多，但投票的人和題目都沒有篩選。
2. **付費評審**：Artificial Analysis。它有一個公開的競技場可以玩，但現行版本的計分只採用付費評審小組的票，公開競技場的票不算分。
3. **專業創作者**：OpenArt Arena 和 LibTV Arena。評審是篩選過的創作者，題目來自實際的創作需求，但評審人數與收錄的模型都少得多。

這三類評審的差別，會直接反映在名次上，第七節會回頭談。下面先一張一張看。

## 二、Artificial Analysis：付費評審、題庫不公開

[Artificial Analysis](https://artificialanalysis.ai/) 是一家獨立評測公司，本業是評測語言模型，圖片與影片是後來加上的。它的影片評測分成文生影片、圖生影片、影片編輯三張榜，每張又分「有聲音」與「沒聲音」兩個版本；圖片則有文生圖與圖片編輯。

依它的[影片評測方法說明](https://artificialanalysis.ai/video/methodology)，幾個關鍵設計是：

- **評審是付費小組**，公開競技場的票不計分。每一輪評審都會做品質檢查，沒通過的整輪作廢。
- **題庫約 1,000 題**，其中約 95% 不會出現在公開競技場。題目平均分配在「用途」（廣告、電商、真人電影、動畫與遊戲、社群內容等）和「能力」（物理、人體動作、運鏡、多鏡頭敘事、對白與對嘴等）的每一種組合上。
- **輸出條件統一**：每題生成一支 10 秒、16:9 的影片，能做 1080p 的就用 1080p；一律轉成 H.264、位元率上限 10 Mbps，有聲版本把音量拉到同一個水準。
- **分數有錨點**：影片榜把 Kling 3.0 1080p（Pro）固定在 1,000 分，圖片榜把 FLUX.2 [dev] 固定在 1,000 分；每個分數都附 95% 信賴區間，總榜另外用模擬算出「名次範圍」。

圖生影片榜（有聲音）的前八名：

| # | 名次範圍 | 模型 | Elo | 每分鐘價格 |
| --- | --- | --- | --- | --- |
| 1 | 1–3 | HappyWan | 1186±16 | $12.00 |
| 2 | 1–3 | PixVerse V7 | 1186±13 | $8.45 |
| 3 | 1–3 | Muse Video 2（720p） | 1185±13 | $4.80 |
| 4 | 4–7 | Dreamina Seedance 2.5 | 1158±12 | $34.12 |
| 5 | 4–7 | MAGI-2 | 1156±12 | $4.80 |
| 6 | 4–8 | Bach 1.0 Pro | 1151±13 | $7.20 |
| 7 | 5–9 | Utopai X | 1149±12 | 無 API |
| 8 | 6–12 | Boreal-H3 | 1140±14 | $2.42 |

前三名的名次範圍都是 1–3，意思是這三個模型分不出高下，第一名只是印出來的順序。同一天的文生影片榜（有聲音）就不一樣了：Muse Video 2 以 1260±13 領先第二名 PixVerse V7 約 50 分，名次範圍只有「1」，是真的拉開了。

這張榜適合拿來看兩件事。第一，它可以切換到單一用途或單一能力，例如只看「真人電影」或只看「運鏡」。第二，它把每分鐘的價格放在分數旁邊：Seedance 2.5 在圖生影片榜只落後前三名約 30 分，價格卻是 Muse Video 2 的七倍。

它的盲點在評審：方法說明只寫是付費小組，沒有交代評審的背景組成。這些人在意的東西，未必就是做敘事短片的人在意的東西。

## 三、OpenArt Arena：專家依用途分榜

[OpenArt Arena](https://openart.ai/arena) 是創作平台 OpenArt 在 2026 年 9 月推出的排行榜，自稱「以專家為主的評測」。它和其他榜最大的不同是**依用途分榜**：

- **影片**：總榜，加上廣告、電影、動畫、動態設計四個產業榜，與影片編輯、對嘴兩個能力榜。
- **圖片**：總榜，加上電商、電影、平面設計三個產業榜，與圖片編輯能力榜。

依它的[方法說明](https://openart.ai/arena/methodology)，評審每次只針對一個指定的標準投票，例如「哪一支比較遵守提示詞」或「哪一支的物理和動作比較可信」，沒有平手選項，也不問「整體比較喜歡哪支」。影片的通用標準有五項：提示詞遵循、主觀美感、物理與動作、一致性、聲音品質，各產業榜再加上自己的標準。評審分兩級，創作專家委員會的票算三倍，tastemakers 算一倍。所有模型的輸出都由 OpenArt 團隊用同一份需求生成，廠商不能自己送件、挑片或重新生成。

影片各榜的前三名：

| 榜 | 第 1 名 | 第 2 名 | 第 3 名 | 收錄數 |
| --- | --- | --- | --- | --- |
| 總榜 | Seedance 2.5（1,125） | Wan 3.0（1,047） | Seedance 2.0（1,044） | 10 |
| 廣告 | Seedance 2.5（1,072） | Wan 3.0（1,043） | Seedance 2.0（1,031） | 10 |
| 電影 | Seedance 2.5（1,132） | Seedance 2.0（1,080） | Wan 3.0（1,039） | 10 |
| 動畫 | Seedance 2.5（1,077） | Seedance 2.0（1,054） | Wan 3.0（1,039） | 10 |
| 動態設計 | Seedance 2.5（1,097） | Seedance 2.0（1,038） | Wan 3.0（1,030） | 10 |
| 影片編輯 | Wan 3.0（1,080） | Seedance 2.5（1,079） | Google Omni Flash（1,068） | 6 |
| 對嘴 | Seedance 2.5（1,123） | Seedance 2.0（1,060） | Seedance 2.0 Mini（1,054） | 5 |

Seedance 2.5 拿下七張榜裡的六張；影片編輯榜的 Wan 3.0 只多 1 分，等於並列。MiniMax H3 在每一張影片榜都剛好是 1,000 分，因為它是影片榜的錨點模型；圖片榜的錨點是 Grok Imagine 2.0。

這張榜最貼近接案的實際需求，但要注意三件事：

- **收錄的模型少**：影片總榜只有 10 個模型。10 月推出的 Kling 4.0，和 12 月才推出的 Muse Video 2、HappyWan、PixVerse V7 都還沒上榜，Kling 只有 3.0 Omni。
- **圖片榜落後一代**：圖片總榜第 1 名是 Seedream 5.0 Pro，接著是 GPT Image 2、Nano Banana Pro，GPT Image 2.5／2.6 與 Nano Banana 3 都還沒收進來。
- **經營者也賣這些模型**：OpenArt 本身就是提供這些模型付費生成的平台。它的方法說明對廠商一視同仁，但讀者心裡要有這層背景。

## 四、LibTV Arena：華語創作者的分項盲測

[LibTV Arena](https://www.libtv.com/arena) 是最新的一張榜，12 月 14 日才開始公開試營運。經營者 LibTV 是中國 AI 創作社群 LiblibAI（哩布哩布）2026 年 3 月推出的 AI 影片創作平台。

依[愛范兒的報導](https://www.ifanr.com/1700917)，LibTV 找了約 200 位影視、廣告、動漫創作者當評審，準備了 400 道由第一線創作者參與設計的考題。每位評審隨機分到 20 題；看影片之前，系統會先列出提示詞、參考素材與這一題要注意的考點。報導裡舉的一題，是要用一鏡到底拍一支 15 秒的東方美學短片，從紙質隧道、朱砂錦鯉一路轉場到紙頁山河，還要守住分鏡時間、宣紙材質和暖米色調。LibTV 自己不做影片模型，參賽模型都透過各廠商的原生 API 接入；一般使用者也能投票，但只當榜單的參考。

它把評分拆成十個分項：畫質與美感、提示詞遵循、運動物理、畫面一致性、參考保持、表演效果、聲音效果、特效動畫品質（VFX）、紋理與真實感、鏡頭與運鏡。榜單也分成總榜、文生影片、參考生影片三張：

| 模型 | 總榜 | 文生影片 | 參考生影片 | 每秒牌價（人民幣） |
| --- | --- | --- | --- | --- |
| HappyWan | 1 | 4 | 1 | 0.6 元 |
| Seedance 2.5 | 2 | 2 | 2 | 1.51 元 |
| MAGI-2 | 3 | 5 | 4 | 0.5 元 |
| Seedance 2.0 | 4 | 3 | 5 | 0.99 元 |
| PixVerse V7 | 5 | 9 | 3 | 0.58 元 |
| Wan 3.0 | 6 | 6 | 6 | 0.6 元 |
| Kling 4.0 | 7 | 8 | 7 | 1 元 |
| MiniMax H3 | 8 | 7 | 8 | 0.61 元 |
| Kling V4.5 Preview | — | 1 | — | 1 元 |

這張表最值得看的是 PixVerse V7：文生影片榜墊底，參考生影片榜第 3。HappyWan 的落差更大，愛范兒報導時（累計 2,343 票）它在文生影片榜的勝率只有 41.2%、排最後一名，在參考生影片榜卻以 71.7% 的勝率排第一；到 12 月 21 日累計 3,956 票時，它在文生影片榜回到第 4。同一個評審團，只是換了任務，名次就能從頭翻到尾。

要注意的地方：

- **只收中國模型**：Muse Video 2、Gemini Omni、Veo、Sora 都不在榜上。
- **票數還少**：有效票 3,956 張，文生影片榜的信賴區間多在 ±46 到 ±63 分之間；第 1、2 名的區間重疊，第 3 到第 7 名也疊成一團。
- **經營者的利害關係**：牌價那一欄就是 LibTV 自己的售價。總榜第 1 名的 HappyWan 和第 3 名的 MAGI-2，也都是在 LibTV 首發的模型。不過 HappyWan 在 Artificial Analysis 的圖生影片榜同樣並列第 1，它的名次不只是主場優勢。

## 五、arena.ai 與 Design Arena：兩張公開投票的大榜

[arena.ai](https://arena.ai/leaderboard) 是票數最多的一張。它的前身是做語言模型盲測起家的 LMArena，2026 年 1 月改名為 Arena，理由是評測範圍早就不只語言模型。頁面標示 12 月 16 日的資料裡，圖生影片榜有 52 個模型、累計約 285 萬票，文生影片榜約 105 萬票，文生圖榜有 90 個模型、約 740 萬票。

| # | 圖生影片 | 分數 | 文生影片 | 分數 |
| --- | --- | --- | --- | --- |
| 1 | Muse Video 2 | 1,580 | Muse Video 2 | 1,595 |
| 2 | Gemini Omni 1.2 Flash | 1,508 | Gemini Omni 1.2 Flash | 1,539 |
| 3 | Kling 4.0 | 1,497 | Gemini Omni 1.1 Flash | 1,513 |
| 4 | MiniMax H3 | 1,493 | Gemini Omni Flash | 1,511 |
| 5 | Seedance 2.5（720p） | 1,489 | Kling 4.0 | 1,507 |

分數怎麼換算成勝率、信賴區間怎麼看，前一篇〈[用 arena.ai 排行榜挑 AI 影片模型](/post/arena-ai-video-leaderboard/)〉有完整說明，這裡不重複。

[Design Arena](https://www.designarena.ai/leaderboard) 由一家叫 Intelligence 的公司經營，原本以網頁與程式設計的盲測出名，後來把圖片、圖片編輯、參考生圖、影片、圖生影片、多圖生影片、影片編輯都加了進來。它的分數從 1,200 分起算，表格另外列出勝率、對戰場數與生成時間。12 月 21 日更新的圖生影片榜前五名是 Muse Video 2（1,426）、Kling 4.5 Preview（1,415）、FLUX 3.1 Video Quality（1,362）、Kling 4.0（1,362）、MiniMax H3 Max（1,361）。

Design Arena 有一個細節值得注意：它的「組織」欄有時寫的不是模型開發商，而是 Fal 這類推論服務商。同一個模型透過不同的服務端點生成，結果與速度都可能不同，所以 MiniMax H3（MiniMax 官方，第 11 名）和 MiniMax H3 Max（Fal，第 5 名）是分開計分的兩筆。

這兩張公開投票的榜，題目都是訪客自己打的，投票也是看完就選，沒有指定要看哪些地方。它們反映的是大眾看第一眼的偏好，而且票數最多。

## 六、不靠人投票的評測

除了競技場，還有一類是用程式打分的評測標準，常出現在模型論文與發表文裡：

- **[VBench](https://vchitect.github.io/VBench-2.0-project)**：影片生成最常被引用的自動評測。2025 年的 VBench-2.0 把重點從畫質轉到「合不合理」，分成人體真實度、可控性、創造力、物理、常識 5 大類、18 個細項。
- **[Physics-IQ](https://github.com/google-deepmind/physics-IQ-benchmark)**：由 Google DeepMind 等研究者提出，用真實拍攝的物理實驗影片當考題，看模型接續的畫面合不合物理；後來又推出修正題目瑕疵的 Verified 版本。
- **SuperCLUE**：中國的評測機構，用中文題目評測。據[快科技的報導](https://tech.ifeng.com/c/8sA1XqAKZcY)，它 2026 年 4 月的中文圖生影片榜改成自動化評測，13 個模型裡 PixVerse V6 以 76.00 分排第一，Seedance 2.0、Vidu Q3 Pro 緊追在後，Veo 3.1 排第五；分項上，MiniMax 的 Hailuo 2.3 拿下寫實風格第一。
- **圖片**：GenEval、T2I-CompBench 這類標準，檢查的是物件數量、顏色有沒有放對、空間關係這些「做對了沒」的問題，不評美感。

這類評測的好處是同一套尺可以重複量，適合追蹤某一項能力的長期進步。但分數是程式算的，和人看了覺得好不好，不一定一致。

## 七、同一個模型，名次為什麼差這麼多

把五張榜裡最接近「先做圖、再轉影片」這個流程的榜放在一起（arena.ai、AA、Design Arena 取圖生影片榜，LibTV 取參考生影片榜，AA 為有聲版本）：

| 模型 | arena.ai | AA | Design Arena | LibTV | OpenArt 總榜 |
| --- | --- | --- | --- | --- | --- |
| Muse Video 2 | 1 | 3 | 1 | 未收錄 | 未收錄 |
| Kling 4.0 | 3 | 10 | 4 | 7／8 | 未收錄 |
| MiniMax H3 | 4 | 11 | 11 | 8／8 | 7（錨點） |
| Seedance 2.5 | 5 | 4 | 13 | 2 | 1 |
| Wan 3.0 | 7 | 20 | 10 | 6 | 2 |
| HappyWan | — | 1 | — | 1 | 未收錄 |
| PixVerse V7 | — | 2 | — | 3 | 未收錄 |

OpenArt 沒有單獨的圖生影片榜，這裡放的是混合所有案例的影片總榜。arena.ai 與 Design Arena 只讀到前 10 與前 15 名，「—」只表示不在這個範圍內。造成落差的原因，大致有五個：

### 1. 誰在投票

最明顯的模式是 Seedance 2.5 和 Kling 4.0 的對照。Seedance 2.5 在兩張專業創作者評審的榜上排第 1、第 2，在公開投票的 Design Arena 排第 13；Kling 4.0 正好相反，在 arena.ai 和 Design Arena 排第 3、第 4，在 LibTV 是 8 個模型裡的第 7。

一般訪客看兩支影片時，容易被動態大、畫面亮眼的那支吸引；專業評審拿著考點清單，看的是有沒有守住分鏡、參考圖和美術風格。兩種偏好都是真的，只是代表不同的使用者。

### 2. 考什麼題

Artificial Analysis 把題目平均分配到各種用途與能力；LibTV 的題目是華語創作者寫的完整需求，常常附參考素材與分鏡時間；arena.ai 和 Design Arena 則是訪客想到什麼就打什麼。LibTV 自己的三張榜就證明了任務的影響有多大：PixVerse V7 和 HappyWan 一換任務，名次就從榜尾跳到榜首附近。

### 3. 收了哪些模型

LibTV 只收中國模型，OpenArt 還沒收 12 月的新模型。一個模型在某張榜上沒有排名，可能只是沒參賽，不代表它比較差。Muse Video 2 在三張有收錄它的榜上都排前三，但在 LibTV 和 OpenArt 上根本沒有出場。

### 4. 測的是哪個版本、哪個設定

arena.ai 榜上的 Seedance 2.5 寫明是 720p 版本，Artificial Analysis 則盡量用 1080p 生成。圖片榜也有同樣的問題：arena.ai 的文生圖榜由 GPT-Image-2.5 Sunburst 排第 1，2.6 Sunburst 排第 2；Artificial Analysis 卻是 2.6 Sunburst 第 1、2.5 Sunburst 第 3。仔細看會發現，arena.ai 測的 2.6 是 Medium 品質設定，Artificial Analysis 測的是 max。名字一樣的模型，設定不同就是不同的東西。兩代 GPT Image 的差別，可以參考本站的〈[GPT Image 2.6 跟 2.5 差在哪？](/post/gpt-image-2-6-vs-2-5/)〉。

### 5. 名次裡有很多平手

Artificial Analysis 圖生影片榜的前三名名次範圍都是 1–3；OpenArt 影片編輯榜的第 1、第 2 名只差 1 分；LibTV 文生影片榜的信賴區間寬到 ±63 分。把這些並列硬排成一、二、三，看起來就像有很大的差距。

另外還有一層背景：OpenArt 和 LibTV 都是賣模型生成服務的平台，LibTV 的榜首 HappyWan 和第 3 名 MAGI-2 也是在它那裡首發的。廠商也會在發表前，用代號把模型放上公開競技場測試，Google 的 Nano Banana 這個名字，原本就是它的圖片模型在 LMArena 匿名測試時用的代號。這些都不代表榜單作假，但讀榜時值得放在心上。

### 圖片榜的分歧比較小

相較於影片，圖片模型的名次分歧小很多。arena.ai 和 Artificial Analysis 的文生圖榜，前四名都是 GPT Image 的不同版本，MAI-Image-2.7 與 Nano Banana 3 也都排在前八名內。差異主要出在收錄範圍：OpenArt 的圖片總榜由 Seedream 5.0 Pro 排第 1，但它收的還是上一代模型；同一系列的 Seedream 5.5 在 Artificial Analysis 只排第 17。

## 八、給創作者的讀榜順序

1. **先找對應你流程的榜。** 多數人是先做圖、再轉影片，該看的是圖生影片或參考生影片榜，不是討論度最高的文生影片榜。
2. **把並列的圈成一組。** 看 Artificial Analysis 的名次範圍，或其他榜的信賴區間，重疊的就當成同一級。
3. **看分項，不只看總分。** 要做對嘴，看 OpenArt 的對嘴榜，或 Artificial Analysis 的對白與對嘴分類；在意表演與運鏡，看 LibTV 的分項。
4. **確認版本與價格。** 榜上測的解析度、品質設定、服務端點，未必是你實際付費用的那一個；Artificial Analysis 的每分鐘價格和 LibTV 的每秒牌價，都可以拿來估成本。
5. **至少對照兩種評審。** 公開投票和專業評審的榜上都排在前段的模型，才值得優先試。只在一種榜上表現好的，就要問它好在哪裡、是不是你需要的。
6. **最後用自己的素材測。** 排行榜只能幫你縮小範圍。前一篇文章的[三題自測](/post/arena-ai-video-leaderboard/)（一致性、調性、修補），比任何一張榜都更接近你的片。

## 常見問題

**哪一張排行榜最準？**

**答**：沒有哪一張最準，只有問題不同。想知道大眾看第一眼的偏好、要票數最多的比較，看 arena.ai 和 Design Arena；想看依用途與能力拆開、條件統一的比較，看 Artificial Analysis；想看專業創作者在實際需求下的評價，看 OpenArt 和 LibTV，但要記得它們收的模型少、經營者也賣這些模型。

**不同排行榜的分數可以互相比較嗎？**

**答**：不行。每張榜的起算點與錨點都不同：Artificial Analysis 的影片榜把 Kling 3.0 1080p（Pro）固定在 1,000 分，OpenArt 的影片榜以 MiniMax H3 為 1,000 分，Design Arena 從 1,200 分起算。同一張榜裡的分數差才有意義，跨榜只能比名次，而且要先確認兩張榜收的模型差不多。

**圖片模型也有這麼大的落差嗎？**

**答**：小很多。12 月的兩張大型文生圖榜，前四名都是 GPT Image 的不同版本。圖片榜上要注意的是版本與設定：同樣叫 GPT Image 2.6 Sunburst，Medium 和 max 兩種品質設定在不同榜上的名次就不一樣。

---

### 資料來源

- arena.ai：[Image to Video](https://arena.ai/leaderboard/image-to-video)、[Text to Video](https://arena.ai/leaderboard/text-to-video)、[Text to Image](https://arena.ai/leaderboard/text-to-image) 排行榜（2026-12-21 擷取，頁面標示資料日期 2026-12-16）；[LMArena is now Arena](https://arena.ai/blog/lmarena-is-now-arena/)
- Artificial Analysis：[圖生影片排行榜](https://artificialanalysis.ai/video/leaderboard/image-to-video)、[文生影片排行榜](https://artificialanalysis.ai/video/leaderboard/text-to-video)、[文生圖排行榜](https://artificialanalysis.ai/text-to-image/arena/leaderboard-text)（2026-12-21 擷取）；[影片評測方法](https://artificialanalysis.ai/video/methodology)、[圖片評測方法](https://artificialanalysis.ai/image/methodology)
- OpenArt Arena：[排行榜](https://openart.ai/arena)（2026-12-21 擷取，v1.0）、[方法說明](https://openart.ai/arena/methodology)、[What is OpenArt Arena](https://openart.ai/blog/what-is-openart-arena/)
- LibTV Arena：[排行榜](https://www.libtv.com/arena)（2026-12-21 擷取，有效票 3,956 張）；愛范兒〈[誰才是最好用的 AI 視頻模型？LibTV Arena 盲測 8 大模型](https://www.ifanr.com/1700917)〉（2026-12-14）；界面新聞〈[LibTV 上線即爆](https://www.jiemian.com/article/14139889.html)〉
- Design Arena：[影片排行榜](https://www.designarena.ai/leaderboard/video)、[圖生影片排行榜](https://www.designarena.ai/leaderboard/image-to-video)（頁面標示更新於 2026-12-21）
- 自動評測：[VBench-2.0](https://vchitect.github.io/VBench-2.0-project)（[論文](https://arxiv.org/abs/2503.21755)）、[Physics-IQ](https://github.com/google-deepmind/physics-IQ-benchmark)、快科技〈[圖生視頻 4 月中文測評榜單發布](https://tech.ifeng.com/c/8sA1XqAKZcY)〉（2026-04-08）
