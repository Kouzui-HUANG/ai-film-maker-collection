# 巡檢表

圖鑑的主動蒐集清單：每週、每月、每季要去哪裡看什麼，看到的東西更新到站上哪裡，以及各來源怎麼讀。

- 最後整理：2026-12-20
- 同目錄的檔案：`youtube-channels.json`（要追的 YouTube 頻道）、`youtube-feeds.opml`（同一份清單的 RSS，可匯入 Feedly、Inoreader、NetNewsWire）
- 自動化：`npm run watch:youtube`（新片比對）、`node scripts/check-audience.mjs`（YouTube 訂閱數）

## 收不收的判斷

一則資訊至少符合下面兩項才收：

1. **有截止日，或讀者看完要做決定**：報名、調整預算、換工具。
2. **能存成站上的固定欄位**：creators、works、events、`src/data/contests.mjs`、工具頁、算力成本試算器。
3. **台灣讀者在別處不容易拿到**：外語、中國平台、要登入才看得到，或要交叉查證才敢信。

不收的：

- 泛 AI 產業新聞（融資、晶片、模型跑分），除非直接影響工具的價格或能不能用。
- 沒證實的爆料、平台自己公布的熱度數字、只有自述沒有佐證的成績。
- 創作者沒公開的個人資訊（例如從網址推測的本名）、私人社團裡的內容。
- 有版權的報告全文（券商報告只當線索）。

上稿前的查證（沿用既有準則）：

- 經濟日報、工商時報的「商情」稿和 new-reporter、chinatrends 這類稿件是業者付費的新聞稿，要找主辦方或本人佐證。
- 台灣媒體轉述中國的數字常把出處寫錯，要追回陸媒或官方原文。
- 中國平台的繁中頁是機器翻譯，以簡中為準。
- 活動頁會邊辦邊改，寫完要再抓一次比對。
- 平台收錄不等於本人作品；同一位創作者的多篇貼文要逐篇確認講的是哪部片。
- 新作品要有工具佐證才建 work（說明欄、hashtag、平台的工具標記）；用推定的，note 要寫清楚依據、註明未經本人確認。

## 每週

| 項目 | 去哪裡看 | 更新到 |
|---|---|---|
| 收錄者的新作品 | `npm run watch:youtube` | works、creators 內文 |
| 沒有 YouTube 的收錄者 | Evelyn Lin（FB `ilovekongfu`）、Exuan（IG `exuan_design.ai`）、李菁元（FB `li.j.yuan.5`），人工看 | works、creators 內文 |
| 比賽徵件與截止日 | 下方〈比賽來源〉 | events |
| 已刊出活動的回訪 | 下方〈回訪排程〉 | events、creators 的 awards、contests.mjs |
| 工具價格、規格、停用公告 | 下方〈工具官方來源〉 | 工具頁、算力成本試算器、相關教學與專欄 |

比賽每筆固定抓這些欄位：截止日、首獎現金（換算台幣，對照獲獎肯定的 2 萬門檻）、台灣人能不能參加（中國平台常要大陸手機號）、是否只能用主辦方的工具、作品授權條款、評審名單（站主或幻五是評審、贊助方時要加利益揭露）。

## 每月

| 項目 | 去哪裡看 | 更新到 |
|---|---|---|
| 補助與徵案 | 影視及流行音樂產業局（bamid.gov.tw）、文策院（taicca.tw）、國藝會（ncafroc.org.tw）、各縣市影視委員會、公視徵案、短劇平台徵稿 | events（目前沒有補助類的 kind，第一筆出現時再決定要不要新增） |
| 新創作者探勘 | 比賽入圍與得獎名單裡的台灣名字、AIGC 創作接龍的參與者、YAOYO 等平台的精選、推薦收錄表單的回覆試算表 | creators（候選） |
| 排行榜快照 | arena.ai 的 image-to-video、video-edit 榜 | `posts/arena-ai-video-leaderboard`（補 `updated`） |
| 平台政策 | YouTube、Meta、TikTok 的 AI 內容標示與營利規定；金魚、芭樂、愛播歌等短劇平台的授權條款與分潤 | posts 專欄 |
| 法規 | 經濟部智慧財產局的著作權函釋、人工智慧基本法的子法、歐盟 AI Act 與中國的 AI 生成內容標示規定、影展與奧斯卡對 AI 的規則 | posts 專欄 |

## 每季

| 項目 | 去哪裡看 | 更新到 |
|---|---|---|
| 社群人數 | `node scripts/check-audience.mjs`（YouTube 自動）；IG、FB、Threads 人工 | creators 的 audience、社群影響力標章 |
| 停更檢查 | `watch:youtube` 報告裡「超過 180 天沒有新片」那一段 | 內部標記，首頁推薦可考慮略過 |
| 帳號改名或失效 | `watch:youtube` 報告裡「頻道不存在」和「清單檢查」兩段 | creators 的 sameAs 與內文連結 |
| 產業報告 | 券商報告、官方統計、上市櫃公司法說 | posts 專欄（只當線索，數字追原始出處） |
| 比賽登記表 | 新增得獎紀錄的那一屆首獎現金 | contests.mjs |

## 每年

年度回顧：當年的獲獎總表（creators 的 awards）、工具使用統計（works 的 tools）、新收錄名單。

## 回訪排程

| 時間 | 項目 | 要做的事 |
|---|---|---|
| 已過期 | Nuvvi 供稿文的 Discord 邀請（`discord.gg/5U8zUkTgY`） | 2026-12-18 到期，12-20 查 Discord API 回「Invite is expired」。等對方給永久連結後換掉文內那一處 |
| 回放上線後 | 2026 SD AI 年會（12-19 已辦） | 用 aiarttw.com 的 `/courses/ann` 回放章節確認實際講者 |
| 2026-12-23 之後 | 許天祥（No.003）《小幽靈的聖誕節》正片 | 預告的說明欄寫 12-23 上映；正片出來後看說明欄有沒有工具，有就建作品頁 |
| 結果公布後 | 葉議方（No.018）《KEViN》 | 標 `#ElevenCreativeCompetitionVol2`，但查不到叫 Vol.2 的官方頁面；最接近的 ElevenLabs「The Year of More」11-30 截止，影片 12-01 才上傳。確認是哪一場、有沒有得獎，再決定要不要建頁（工具可依比賽規定標 ElevenLabs） |
| 2027-01-01 | 芭樂短劇 AI 短劇創作者大賽公布結果 | 補結果 |
| 2027-01-19、02-27 | 金魚 AI 短劇大獎賽決賽名單、名次 | 補結果；iframe 的版號會變，先抓外殼 |
| 2027-06-30 | 《推理》短劇改編獎截止 | 站主是評審與贊助方，只補主辦資訊與結果 |
| 每月 | arena 排行榜 | 快照 |
| 待公布 | AIGC 創作接龍第二回 | 新增 events |
| 待本人提供 | 小非《禿鷹》、Tonyaigirls〈cut-clean〉的工具 | 補 tools、改 note |

## 比賽來源

- **台灣**：Ztor（ztor.com）、孵科未來（focofuture.com）、鳥巢 AI 藝術平台（aiarttw.com/activities）、金魚短劇、芭樂短劇（guavashorts.com/contest）、AIPOGER 愛播歌（比賽頁在 `/events/<名稱>`，不在 sitemap）、GMI Cloud、臺北生成藝術節、獎金獵人（bhuntr.com，彙整站）
- **國際**：FilmFreeway（搜 AI 類別）、Runway AI Film Festival、Curious Refuge、Project Odyssey、Higgsfield、Artiver、Sparknify Human vs. AI Film Festival、AI Film Festival Japan（aifilm.jp）、Token AI Film Festival
- **中國平台**：即夢／Dreamina、可靈、RunningHub、愛奇藝

## 工具官方來源

- **OpenAI**：developers.openai.com 的網址後面加 `.md` 就拿到 markdown（`changelog.md`、`guides/image-generation.md`）；系統卡在 deploymentsafety.openai.com
- **Seedance（BytePlus）**：`docs.byteplus.com/docs/en/modelark/<頁面>.md` 可直接 curl
- **Runway**：docs.dev.runwayml.com
- **Dreamina**：`dreamina-canvas model <模型> --type video --format json` 看伺服器端的檔案限制；點數價格看官方的 Pricing 文
- **可靈、海螺、Vidu、PixVerse、Veo／Flow、Suno**：各家官方的 changelog 與定價頁
- **排行榜**：arena.ai

## 來源讀取速查

| 來源 | 讀法 | 注意 |
|---|---|---|
| YouTube 頻道 | curl 頻道頁；資料在 `<script id="yt-initial-data">` 或 `var ytInitialData =`，兩種格式都會出現。影片在 `lockupViewModel`，Shorts 分頁是 `shortsLockupViewModel`（沒有日期） | RSS（`feeds/videos.xml?channel_id=`）常回 503。改讀「全部上傳」播放清單 `playlist?list=UU<channel ID 去掉開頭 UC>`：長片和 Shorts 都在、最新 100 支、英文介面有「3d ago」和片長 |
| YouTube 單支影片 | oEmbed 測能不能嵌入、拿 `author_url`；watch 頁的 `ytInitialPlayerResponse` 要做大括號配對，不能用貪婪 regex | |
| YouTube 搜尋 | curl `results?search_query=<片名>` 的 ytInitialData | 收錄前用作品名（含英日文片名）搜一次 |
| YouTube 訂閱數 | curl `<頻道>/about`（英文介面）抓 `"10.8K subscribers"` | |
| Facebook | 未登入只看得到最新 5〜6 篇、Reels 10 支。逐支開 `/reel/<id>/`；觀看數改開 `/watch/?v=<id>`；發布日用 `creation_time`；自動字幕在 HTML 的 `"transcript"`；能不能嵌入就 curl `plugins/video.php?href=` | share 連結 curl 會回 400 |
| Instagram | 未登入會跳登入頁；用已登入的 Chrome 讀 `og:description` | 不要用 web_profile_info API |
| Threads | 常回 429 | 一次只開一頁 |
| X | `api.fxtwitter.com/<handle>/status/<id>`；回覆串用 `/2/conversation/<id>` | |
| FilmFreeway | WebFetch 回 403，用瀏覽器 | 規則和官網常不一致，取較嚴格的 |
| INSIDE | curl 和瀏覽器都被 Cloudflare 擋 | 靠搜尋摘要，或請站主自己開 |
| 天下雜誌 | curl 403，瀏覽器的 get_page_text 讀得到 | |
| 孵科未來、Sparknify、自由時報娛樂版、aipoger.com | curl 可讀 | |
| aiarttw.com | SPA，用瀏覽器 | 側欄要等載入完 |
| Ztor | longlist 點開 modal 才有全文；member 頁用瀏覽器 | |
| 金魚短劇 | 活動頁是 iframe 外殼，先 `grep -o 'ai-drama-contest/v[0-9]*'` 再抓 cloudfront 上的 index.html | 舊版號的檔案還在，兩版 diff 最快看出改了什麼 |
| 芭樂短劇 | `/contest` 要用瀏覽器 | 首頁「熱度」是隨機數字，不引用 |
| Curious Refuge 決選名單 | Elfsight 小工具，瀏覽器捲到元件、等幾秒再讀 | |
| Dreamina 活動 | 活動頁時間依瀏覽器時區顯示；規則在共用的 Lark 文件 | 只讀，不點提交 |
| 飛書 wiki | 虛擬捲動，點左側目錄跳段再讀 | |
| 公司登記 | 經濟部商工登記 open data API（data.gcis.nat.gov.tw） | |
| 創作者自架站 | 先試 `/llms-full.txt`、`/sitemap.xml` | 是自述材料，要交叉驗證 |

## YouTube 頻道清單怎麼維護

- `youtube-channels.json` 的 `kind`：`main` 是創作者 sameAs 上的頻道；`works` 是作品實際上傳、但不在 sameAs 的頻道（工作室、品牌頻道）；`shared` 是多位創作者共用、也會放別人影片的頻道（例如孵科未來學院）。
- 新收錄創作者時，把 sameAs 的頻道加進來。channel ID 是頻道頁 HTML 裡的 `"externalId":"UC…"`。忘了加的話，`npm run watch:youtube` 的「清單檢查」會列出來。
- 改完 json 後跑 `npm run watch:youtube -- --opml` 重新產生 OPML。
- 報告每個頻道預設最多列 5 支新片（雪月風花這類一週上傳幾十支的頻道會很長），`--max 0` 全部列出；`--days 8` 改看最近 8 天。
- 孵科未來學院（共用頻道）會放比賽的參賽作品，順便可以找新創作者。
