---
title: "《女性髮型圖鑑》真人版：實測 48 款髮型＋8 款髮色的英文提示詞"
seoTitle: "女性髮型英文提示詞 48 款＋髮色 8 款｜Nano Banana 3 真人換髮型實測"
excerpt: "像在髮廊翻模特兒型錄：48 款女性髮型、8 款髮色，每款附一段可以直接複製的英文提示詞，上傳人像就能換。用 Nano Banana 3 逐款實測，也寫下瀏海殘留、髮尾剪不平、深髮染不淺這些失敗怎麼解。"
type: column
urlSlug: hairstyle-prompt-catalog
author: "黃宏瑞"
date: "2026-12-23"
cover: ./cover.jpg
coverAlt: "深褐底上由左到右排著五張同一位 AI 模特兒的正面照，都穿黑色 T-shirt，髮型分別是水母頭、羊毛捲、魚骨辮、雙丸子頭，以及染成灰粉色的長捲髮；上方以等寬字寫著「HAIRSTYLE CATALOG・48 CUTS + 8 COLORS」，每張下方標著編號與英文名"
readMin: 16
creators:
  - huang-hung-jui
tools:
  - nano-banana
  - gpt-image
---

## 痛點

2025 年 3 月，我寫過一篇[〈實測32組女角髮型英文提示詞〉](https://vocus.cc/article/67dd1268fd8978000170e14a)，用 Stable Diffusion 畫了 32 種動漫女角的髮型。那時候最大的痛點是沒有知識：腦中有畫面，卻講不出「來那個髮型的英文是什麼」，結果離開學校這麼久了，還查了一整天的英文單字。

現在單字不是問題了，隨便問一個 AI 都查得到。新的痛點是：名字講對了，它還是會剪錯。

我說要魚骨辮，它給我一條普通的三股辮。我說髮尾要切成一條水平線，它給我又尖又薄的髮尾。我說瀏海往中間分開，它完全不動，好像沒聽到。

這不就是去髮廊的感覺嗎？你說「修一點點就好」，設計師點點頭，然後你們兩個人想的根本不是同一件事。

所以這次做了真人版。概念就像在髮廊坐下來，店員遞過來的那本模特兒型錄：48 款髮型，加上附錄 8 款髮色，每一款都附一段可以直接複製的「變更髮型」英文提示詞。

<div class="look-sheet" id="look-index">

![48 款髮型的總覽，每列八張，依編號由 01 精靈短髮排到 48 雙丸子頭](./index-48.webp)

<nav class="look-sheet__map" aria-label="48 款髮型索引"><a href="#look-01" aria-label="01 精靈短髮"></a><a href="#look-02" aria-label="02 剃鬢精靈短髮"></a><a href="#look-03" aria-label="03 Bixie"></a><a href="#look-04" aria-label="04 蘑菇頭"></a><a href="#look-05" aria-label="05 法式鮑伯"></a><a href="#look-06" aria-label="06 一刀切鮑伯"></a><a href="#look-07" aria-label="07 韓系內彎鮑伯"></a><a href="#look-08" aria-label="08 前長後短鮑伯"></a><a href="#look-09" aria-label="09 鎖骨髮"></a><a href="#look-10" aria-label="10 外翹鎖骨髮"></a><a href="#look-11" aria-label="11 狼尾"></a><a href="#look-12" aria-label="12 水母頭"></a><a href="#look-13" aria-label="13 韓系層次長髮"></a><a href="#look-14" aria-label="14 蝴蝶剪"></a><a href="#look-15" aria-label="15 公主切"></a><a href="#look-16" aria-label="16 一刀切長直髮"></a><a href="#look-17" aria-label="17 齊瀏海"></a><a href="#look-18" aria-label="18 空氣瀏海"></a><a href="#look-19" aria-label="19 八字瀏海"></a><a href="#look-20" aria-label="20 法式瀏海"></a><a href="#look-21" aria-label="21 狗啃瀏海"></a><a href="#look-22" aria-label="22 斜瀏海"></a><a href="#look-23" aria-label="23 龍鬚瀏海"></a><a href="#look-24" aria-label="24 中分露額"></a><a href="#look-25" aria-label="25 髮尾C字彎"></a><a href="#look-26" aria-label="26 韓系S型捲"></a><a href="#look-27" aria-label="27 法式慵懶捲"></a><a href="#look-28" aria-label="28 好萊塢大波浪"></a><a href="#look-29" aria-label="29 富貴千金捲"></a><a href="#look-30" aria-label="30 羊毛捲"></a><a href="#look-31" aria-label="31 螺旋捲"></a><a href="#look-32" aria-label="32 手推波"></a><a href="#look-33" aria-label="33 高馬尾"></a><a href="#look-34" aria-label="34 低馬尾"></a><a href="#look-35" aria-label="35 側邊低馬尾"></a><a href="#look-36" aria-label="36 低雙馬尾"></a><a href="#look-37" aria-label="37 公主頭"></a><a href="#look-38" aria-label="38 半丸子頭"></a><a href="#look-39" aria-label="39 丸子頭"></a><a href="#look-40" aria-label="40 泡泡馬尾"></a><a href="#look-41" aria-label="41 側邊麻花辮"></a><a href="#look-42" aria-label="42 雙麻花辮"></a><a href="#look-43" aria-label="43 魚骨辮"></a><a href="#look-44" aria-label="44 拳擊辮"></a><a href="#look-45" aria-label="45 皇冠編髮"></a><a href="#look-46" aria-label="46 低髮髻"></a><a href="#look-47" aria-label="47 法式盤髮"></a><a href="#look-48" aria-label="48 雙丸子頭"></a></nav>
</div>

點總覽圖的任何一格，可以直接跳到那一款。每張照片點一下能放大，提示詞按「複製提示詞」就會整段複製。

<nav class="look-nav" aria-label="分組"><a class="chip" href="#a-短髮0108">A 短髮</a><a class="chip" href="#b-中長髮與長髮0916">B 中長髮與長髮</a><a class="chip" href="#c-瀏海與分線1724">C 瀏海與分線</a><a class="chip" href="#d-燙捲2532">D 燙捲</a><a class="chip" href="#e-綁髮3340">E 綁髮</a><a class="chip" href="#f-編髮與盤髮4148">F 編髮與盤髮</a><a class="chip" href="#附錄髮色c1c8">附錄・髮色</a><a class="chip" href="#總合心得">總合心得</a></nav>

跟舊版比起來，差別大概是這樣：

| | 舊版（動漫） | 這次（真人） |
| --- | --- | --- |
| 模型 | Nova Anime XL，搭配 748cmStyle LoRA | Nano Banana 3 |
| 做法 | 標籤詞從零開始畫，不聽話就加括號提高權重 | 上傳一張人像，用句子描述要改成什麼樣子 |
| 瀏海 | 只用提示詞不太能精準控制 | 8 款分開寫，只動瀏海，其他頭髮不動 |
| 中分 | 要另外掛一個 LoRA | 一段話就能改 |
| 數量 | 32 組髮型 | 48 款髮型＋8 款髮色 |

## 怎麼用這本型錄

1. 準備一張人像，最好是正面、看得到肩膀的。
2. 挑一款髮型，把英文提示詞整段複製，跟照片一起送出。
3. 深色頭髮想換成淺色，請先看最後的附錄，要分兩步做。

每段提示詞的頭尾都差不多：開頭說「只改髮型」，結尾說「頭髮以外都不要動」。真正在講髮型的是中間那一段，想自己調整的話，改中間就好。

### 這些圖是怎麼做的

模特兒是 AI 生成的虛構人物，所以沒有真人被抓來剪 48 次頭髮。

我先幫這位模特兒換上黑色 T-shirt 當底圖（這一步用的是 GPT Image 2.5 Sunburst），免得衣服搶戲。之後 48 款都是從同一張底圖改出來的，模型是 Nano Banana 3，比例 9:16、解析度 2K。

<div class="shots shots--one">

![白底正面人像：黑色及鎖骨直髮、碎碎的斜瀏海，穿黑色圓領 T-shirt](./base.webp "底圖，改髮型之前的樣子")

</div>

其中 08、33、34、37、46、47 這六款，重點都在側面或後腦勺，正面拍等於白做，所以提示詞多了一句轉成側臉。

有件事要先講清楚：提示詞刻意不提模特兒的五官和服裝，理論上換成別的人像也能用，但我目前只在這一位模特兒身上測過。你的照片如果是別的臉型、髮質或角度，結果可能會不一樣。

## A. 短髮（01～08）

短髮最能看出模型敢不敢剪。底圖是長度到鎖骨附近的中長髮，模型只要手軟一點，就會變成「剪短之後過了兩個月」的樣子，舊文的鮑伯頭就是這樣。所以這組的提示詞都會寫清楚：剪到哪裡為止、耳朵和脖子有沒有露出來。

<section class="look" id="look-01">

### 01 精靈短髮（pixie cut）

![正面：黑色超短髮，耳朵和脖子全露，碎瀏海停在額頭中間](./01-pixie-cut.webp)

舊文說留這種髮型的女生感覺不好惹，真人版看起來倒是親切很多。耳朵和脖子全露，瀏海剪碎，停在額頭中間。

```text
Change only the hairstyle in this photo to a classic pixie cut. The hair is very short all over: the sides and back are trimmed close to the head, the ears are fully exposed, and the top is only slightly longer, with soft texture brushed forward. Any existing bangs are recut into a short, piecey fringe that ends in the middle of the forehead. The whole neck is bare and no hair falls below the top of the ears. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-02">

### 02 剃鬢精靈短髮（undercut pixie）

![正面：頂部留長、整片撥向一側，另一側鬢角推得很短，額頭露出](./02-undercut-pixie.webp)

上面留長、兩側推短，舊文說的賽博龐克女角就是這款。頭髮整片撥向一邊，所以正面只看得到一側推短的鬢角，另一側被蓋住了。

```text
Change only the hairstyle in this photo to an undercut pixie. Both sides are buzzed down to a few millimeters from the temples to behind the ears, so the scalp faintly shows through, with a sharp line where the shaved part meets the long top. The top is long and thick, and all of it, including any existing bangs, is swept over to one side in one smooth, voluminous shape. The ears are fully exposed and the neck is bare. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-03">

### 03 Bixie（bixie cut）

![正面：蓬鬆的短髮蓋住上半耳，瀏海撥向一邊，耳後有幾撮碎髮垂到下顎](./03-bixie-cut.webp)

pixie 加 bob，連英文名字都是直接拼起來的。這是整本型錄最難搞的一款，跑了三版，後頸和耳後還是留了一點碎髮，沒有推到提示詞寫的那麼短。

```text
Change only the hairstyle in this photo to a short bixie cut: a pixie with slightly longer, softer sides. The nape and the area behind the ears are clipped very short, like a pixie, so from the front only bare neck is visible below the ears. The sides are short, soft, piecey layers that lie over the top half of the ears and stop there, above the earlobes. The crown is layered and full of airy volume. Any existing bangs are recut into a light, textured fringe swept to one side. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-04">

### 04 蘑菇頭（bowl cut）

![正面：齊眉瀏海往兩側連成一圈圓弧，像倒扣的碗，耳垂和脖子露出](./04-bowl-cut.webp)

舊文的西瓜皮妹妹頭沒剪成功，還留了一截髮尾，這次鍋緣總算出來了。小瑕疵是瀏海中央有一點縫隙，明明提示詞寫了不要有縫。

```text
Change only the hairstyle in this photo to a modern bowl cut. The hair is cut in one continuous rounded line around the head, like the rim of a bowl: it starts as bangs at the eyebrows and runs level across the temples and over the top half of the ears to the back. Any existing bangs are completely recut into a thick, solid curtain of hair from temple to temple, with no gaps and no forehead showing through. The hair above the line is smooth, glossy and full, and the hair below it is cropped short, so the earlobes and the whole neck are bare. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-05">

### 05 法式鮑伯（French bob）

![正面：齊下巴的短髮配齊眉瀏海，髮尾微微往外翹](./05-french-bob.webp)

長度停在嘴角到下巴之間，配齊眉瀏海。提示詞寫的是髮尾微微內彎，圖上卻往外翹，看起來比較隨興，但嚴格來說是沒有照做。

```text
Change only the hairstyle in this photo to a French bob. The hair is short and ends between the mouth and the jawline all the way around, covering the ears, with a slight inward bend and an undone, natural texture. Any existing bangs are completely recut into full, soft bangs that reach the eyebrows. The whole neck is visible. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-06">

### 06 一刀切鮑伯（blunt bob）

![正面：中分直髮在下巴處切成一條水平線，沒有瀏海](./06-blunt-bob.webp)

舊文說平切鮑伯最符合我印象中的鮑伯頭，只是鬢髮有點長。這次鬢髮也一起切齊了，中分、直順、沒有層次，乾淨到有點嚴肅。

```text
Change only the hairstyle in this photo to a blunt bob. The hair is straight and sleek, cut in one sharp horizontal line exactly at the chin, the same length all the way around, with no layers and no curve at the ends. It is parted in the center. There are no bangs: any existing bangs are grown out and blended into the sides, and the forehead is visible. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-07">

### 07 韓系內彎鮑伯（C-curl bob）

![正面：略過下巴的鮑伯頭，髮尾往內收，配輕薄的瀏海](./07-c-curl-bob.webp)

跟上一款長度差不多，差別全在最後那幾公分：髮尾往內收，包住下巴兩側。加上輕薄的瀏海，整個人立刻柔和起來。

```text
Change only the hairstyle in this photo to a Korean C-curl bob. The hair ends just below the chin, and the last few centimeters curve smoothly inward in a C shape, hugging the jaw from both sides. The surface is smooth and shiny, with soft volume at the crown. Any existing bangs are recut into light, wispy bangs that end at the eyebrows. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-08">

### 08 前長後短鮑伯（A-line bob）

![側面：後頸短、往前漸長的鮑伯頭，下緣是一條斜線](./08-a-line-bob.webp)

正面看就是普通的鮑伯頭，要轉成側臉，才看得出後面短、前面長的那條斜線。

```text
Change only the hairstyle in this photo to an A-line bob. The hair is cropped short at the nape and gets steadily longer toward the front, so the bottom edge forms one clean diagonal line from the high nape down to the front tips, which reach just below the chin. It is straight and sleek, with no layers. There are no bangs: any existing bangs are grown out and blended into the sides, and the forehead is visible. Keep the current hair color. Show the same person in side profile, facing left, so that the side and back of the hair are clearly visible. Apart from the hair and this viewing angle, the rest of the photo stays the same. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

[回總覽](#look-index)

## B. 中長髮與長髮（09～16）

長度夠了之後，重點就變成層次。同樣是長髮，從哪裡開始打層次、上下差多少，看起來完全是不同的人。這組有很多流行的名字，像狼尾、水母頭、蝴蝶剪，我沒有賭模型一定聽得懂，直接把「哪裡短、哪裡長、交界在哪裡」寫出來。

<section class="look" id="look-09">

### 09 鎖骨髮（collarbone lob）

![正面：略偏分的直髮，髮尾剛好碰到鎖骨](./09-collarbone-lob.webp)

髮尾剛好碰到鎖骨，沒有層次，略偏分。整本型錄最安全的一款，不知道要剪什麼的時候選它準沒錯。

```text
Change only the hairstyle in this photo to a blunt collarbone-length lob. The hair is straight and smooth, and the ends touch the collarbones in one even horizontal line, with no layers. It is parted slightly off-center. There are no bangs: any existing bangs are grown out and blended into the sides, and the forehead is visible. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-10">

### 10 外翹鎖骨髮（flipped-out lob）

![正面：及肩直髮，髮尾一整圈往外翹，配輕薄的瀏海](./10-flipped-out-lob.webp)

前面都乖乖直的，到最後幾公分突然叛逆，整圈往外翹。

```text
Change only the hairstyle in this photo to a collarbone-length lob with flipped-out ends. The hair is smooth and straight down to the shoulders, then the last few centimeters bend sharply outward and upward all the way around, pointing away from the neck. Any existing bangs are recut into light, wispy bangs that end at the eyebrows. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-11">

### 11 狼尾（wolf cut）

![正面：上半部蓬亂的短層次，耳下變成稀疏的長髮絲垂到鎖骨](./11-wolf-cut.webp)

上半部又短又蓬，耳朵以下突然變薄變長。舊文有一組「睡醒毛躁」，這款看起來也像沒梳頭，差別在這是花錢剪的。

```text
Change only the hairstyle in this photo to a wolf cut. The top and crown are cut into short, choppy, voluminous layers that puff out around the head down to the cheekbones. Below the ears the hair suddenly becomes thin and wispy, with long, uneven strands falling over the front of the shoulders to the collarbones. Any existing bangs are recut into shaggy, uneven bangs that touch the eyebrows and merge into the short side layers. The texture is messy and piecey. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-12">

### 12 水母頭（jellyfish cut）

![正面：齊下巴的厚鮑伯加齊瀏海，下面垂著兩束細長的直髮](./12-jellyfish-cut.webp)

上層是一頂厚厚的鮑伯，下層垂著幾束細長的頭髮，真的就是一隻水母。兩層之間要斷得很乾脆，提示詞用了「像拿尺切的」這個比喻。瀏海中央同樣有一點縫隙。

```text
Change only the hairstyle in this photo to a jellyfish cut with two clearly separate lengths. The upper layer is a thick, rounded, helmet-like bob whose bottom edge is one hard, straight horizontal line at chin level, as if cut with a ruler. Any existing bangs are completely recut into thick, solid, straight bangs that end in one even line at the eyebrows and cover the whole forehead from temple to temple, with no gaps. From underneath the bob, thin, straight, sparse strands fall down over the front of the shoulders to the middle of the chest. There is an abrupt step between the thick short layer and the thin long layer, with no blending. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-13">

### 13 韓系層次長髮（hush cut）

![正面：過胸長髮，下巴以下有很多羽毛狀的薄層次，配空氣瀏海](./13-hush-cut.webp)

可以當成狼尾的乖寶寶版：層次一樣很多，但是又輕又薄，整體貼著頭，不會炸開。

```text
Change only the hairstyle in this photo to a Korean hush cut. The hair is long and falls past the chest, with many thin, feathery layers that start at the chin and get gradually longer. The ends are light, airy and tapered, turning gently inward around the face and outward at the bottom, and the overall shape stays slim and close to the head. Any existing bangs are recut into thin, see-through bangs that merge into the face-framing layers. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-14">

### 14 蝴蝶剪（butterfly cut）

![正面：中分長髮，臉旁的短層次往外翻，像一對翅膀](./14-butterfly-cut.webp)

臉旁的短層次往外翻，像一對張開的翅膀，下面再留著長髮。頭頂也撐得蓬，很像剛從髮廊走出來。

```text
Change only the hairstyle in this photo to a butterfly cut. The hair is long and falls past the chest. Short layers around the face start at the chin and are blown out so they flip away from the face like a pair of open wings, with big volume at the crown and cheeks. The layers underneath stay long and loosely waved, and the difference between the short upper layers and the long lower layers is clearly visible. It is parted in the center, and any existing bangs are blended into the wings, leaving the forehead visible. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-15">

### 15 公主切（hime cut）

![正面：齊眉瀏海、臉頰兩側平剪的鬢髮，加上過胸的長直髮](./15-hime-cut.webp)

舊文用一個詞「Hime Cut」就叫得動，這次我把它拆成三段平口來寫：瀏海、臉旁的鬢髮、後面的長髮。三段都有出來，只是鬢髮的切口有點斜，瀏海中央也還有縫隙。

```text
Change only the hairstyle in this photo to a hime cut. The hair is straight, glossy and very long, falling past the chest, with three blunt lengths. Any existing bangs are completely recut into thick, solid, straight bangs that end in one horizontal line at the eyebrows. On each side of the face, in front of the ears, a wide, flat, dense panel of hair covers the cheek edge and the ear and is cut straight across in one hard horizontal line at the level of the mouth, like the corner of a box, not tapered and not pointed. Behind these panels the rest of the hair stays long and one length. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-16">

### 16 一刀切長直髮（one-length straight hair）

![正面：中分長直髮，髮尾在胸口切成一條水平線](./16-one-length-straight-hair.webp)

聽起來最簡單，結果還是重做了一次。第一版的髮尾又尖又薄，後來改寫成「像拿尺切的」，才變成現在這條水平線。

```text
Change only the hairstyle in this photo to long, one-length straight hair. The hair is perfectly straight and glossy, and every strand stops at the same height in the middle of the chest, forming one hard, straight horizontal edge, as if cut with a ruler. The hair keeps its full thickness down to that edge: the ends are not tapered, not thinned and not curved. There are no layers. It is parted in the center. There are no bangs: any existing bangs are grown out and blended into the sides, and the forehead is visible. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

[回總覽](#look-index)

## C. 瀏海與分線（17～24）

舊文寫過「瀏海是只用提示詞不太能精準控制的髮型細節」，當時只列得出幾種試成功的。這次瀏海自己就佔了一整組。

這八款的提示詞開頭從「只改髮型」換成「只改瀏海」，並且交代其他頭髮的長度和髮尾都不要動。八張圖排在一起看，後面的頭髮幾乎一模一樣，真的只有瀏海在換。

<section class="look" id="look-17">

### 17 齊瀏海（blunt bangs）

![正面：厚實的齊眉瀏海蓋住額頭，及肩直髮](./17-blunt-bangs.webp)

厚實、齊眉，從太陽穴蓋到太陽穴。跟 04、12、15 一樣，中央還是有一點縫隙，看來要這個模型把額頭完全蓋住，它就是有點心軟。

```text
Change only the bangs in this photo to blunt bangs. Any existing bangs are completely recut into thick, straight, full bangs that hang straight down and end in one even horizontal line at the eyebrows, covering the whole forehead from temple to temple with no gaps. The length, ends and texture of the rest of the hair stay exactly the same. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-18">

### 18 空氣瀏海（see-through bangs）

![正面：一層細細的瀏海垂到眉毛，髮絲之間看得到額頭](./18-see-through-bangs.webp)

上一款的瑕疵，到這裡就變成賣點了：細細一層，髮絲之間看得到額頭，縫隙是故意寫進去的。

```text
Change only the bangs in this photo to see-through bangs. Any existing bangs are completely recut into a thin, light layer of fine strands that hang straight down across the middle of the forehead and end at the eyebrows. The strands are evenly spaced with small gaps, so the forehead shows clearly through them. The length, ends and texture of the rest of the hair stay exactly the same. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-19">

### 19 八字瀏海（curtain bangs）

![正面：瀏海從正中分開，往兩側彎到顴骨附近](./19-curtain-bangs.webp)

英文叫 curtain bangs，就是窗簾。從正中間往兩邊拉開，彎過眼尾，收在顴骨附近。

```text
Change only the bangs in this photo to curtain bangs. Any existing bangs are completely recut and parted exactly in the center, so the middle of the forehead is open. From the part, both sides curve outward like a pair of tied-back curtains, passing the outer corners of the eyes and ending at the cheekbones. Left and right sides mirror each other. The length, ends and texture of the rest of the hair stay exactly the same. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-20">

### 20 法式瀏海（French bottleneck bangs）

![正面：額頭中間一小撮短瀏海，兩側漸長往外彎](./20-french-bottleneck-bangs.webp)

中間窄而短，兩側漸漸變長，形狀像酒瓶的瓶頸接到瓶肩。跟八字瀏海很容易搞混，差別在額頭中間有沒有留那一小撮。

```text
Change only the bangs in this photo to French bottleneck bangs, shaped like the neck and shoulders of a bottle. Any existing bangs are completely recut. The center section is narrow, only as wide as the space between the eyebrows, and its short, wispy strands stop above the eyebrows. Right next to it, on both sides, the bangs open up and get longer in a smooth outward curve, framing the eyes and reaching the cheekbones, so the forehead above each eyebrow is partly open. Left and right sides mirror each other. The length, ends and texture of the rest of the hair stay exactly the same. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-21">

### 21 狗啃瀏海（choppy micro bangs）

![正面：參差的超短瀏海停在額頭中間，眉毛上方露出一大截額頭](./21-choppy-micro-bangs.webp)

名字很難聽，但它是故意剪成這樣的。舊文試過「Baby Bangs」，模型聽不懂，只好用「Short Bangs」湊合；這次直接寫停在額頭中間、離眉毛很遠、邊緣參差，就剪出來了。

```text
Change only the bangs in this photo to choppy micro bangs. Any existing bangs are completely recut very short, ending in the middle of the forehead, well above the eyebrows. The edge is deliberately uneven and jagged, with small spiky pieces of different lengths, and a wide strip of bare forehead shows between the bangs and the eyebrows. The length, ends and texture of the rest of the hair stay exactly the same. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-22">

### 22 斜瀏海（side-swept bangs）

![正面：一整片厚瀏海從分線斜斜滑過額頭](./22-side-swept-bangs.webp)

底圖原本就有一撮碎碎的斜瀏海，這款把它收成一整片，從分線斜斜滑過額頭，接到另一側的頭髮。

```text
Change only the bangs in this photo to long side-swept bangs. The hair is parted deeply on one side. Any existing bangs are completely recut into one thick, smooth panel that sweeps from that part diagonally across the forehead, passes over the opposite eyebrow and blends into the side hair at the cheekbone. The lower edge forms one clean diagonal curve. The length, ends and texture of the rest of the hair stay exactly the same. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-23">

### 23 龍鬚瀏海（face-framing tendrils）

![正面：中分露額，臉的兩側各留一縷細髮，長度大約到眼尾](./23-face-framing-tendrils.webp)

頭髮往後收，只在臉的兩側各留一縷。提示詞要它垂到下顎，圖上大概到眼尾就停了，比較像剛長出來的龍鬚。

```text
Change only the bangs in this photo to face-framing tendrils. The hair is parted in the center, any existing bangs are swept back, and all the rest of the hair is tucked behind the ears, leaving the forehead, temples and cheeks open. Only two very thin locks are left loose, one on each side, each no wider than a pencil. They start at the front hairline and fall in a soft curve past the cheeks, ending at the jaw. The length, ends and texture of the rest of the hair stay exactly the same. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-24">

### 24 中分露額（center part, no bangs）

![正面：筆直的中分，額頭和髮際線全露](./24-center-part-no-bangs.webp)

舊文的中分要另外掛 LoRA，要露額頭還得加上髮箍才比較好控制。這次一段話就把中分和露額一起解決了，是我這次最有感的進步。

```text
Change only the bangs in this photo to a clean center part with no bangs. Any existing bangs are grown out to the same length as the rest of the hair. A straight part runs down the exact middle of the head, the hair falls evenly to both sides, and the entire forehead and hairline are visible, with no strands crossing the forehead. The length, ends and texture of the rest of the hair stay exactly the same. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

[回總覽](#look-index)

## D. 燙捲（25～32）

只寫「捲髮」等於沒寫。燙捲的提示詞至少要交代三件事：捲度多粗、從哪裡開始捲、整齊還是凌亂。粗細用身邊的東西來比最快，像是三根手指寬、鉛筆粗。

<section class="look" id="look-25">

### 25 髮尾C字彎（C-curl ends）

![正面：過胸長直髮，只有髮尾往內彎一次](./25-c-curl-ends.webp)

從頭到胸口都是直的，只有最後彎那麼一次。最低調的燙髮，低調到可能沒人發現你燙過。

```text
Change only the hairstyle in this photo to long hair with C-curl ends. The hair falls past the chest and is straight and smooth from the roots to the chest. Only the last section bends inward once in a single, large C-shaped curve, with no other waves anywhere. It has a soft side part. There are no bangs: any existing bangs are grown out and blended into the sides, and the forehead is visible. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-26">

### 26 韓系S型捲（S-wave perm）

![正面：過胸長髮，耳下開始有規律的 S 形大波浪](./26-s-wave-perm.webp)

耳朵以下開始，每三指寬一個彎，規律又有光澤。附錄的 8 款髮色，示範的都是這個髮型。

```text
Change only the hairstyle in this photo to a Korean S-wave perm. The hair is long and falls past the chest. From ear level down, every section bends back and forth in large, soft, regular S-shaped waves about three fingers wide, while the roots stay smooth with slight volume. The hair is glossy and elastic. Any existing bangs are grown out into long pieces that sweep to both sides of the face. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-27">

### 27 法式慵懶捲（tousled French waves）

![正面：及鎖骨的凌亂微捲髮，瀏海從中間分開](./27-tousled-french-waves.webp)

看起來沒整理，其實有在整理。這款重做過一次，因為第一版的瀏海完全沒動，還是底圖那撮斜瀏海。

```text
Change only the hairstyle in this photo to tousled French waves. The hair is collarbone length, with loose, irregular waves as if it dried naturally: some strands are wavy, some are almost straight, and no two bends are the same. It looks light, matte and slightly messy. Any existing bangs are completely recut into long, wavy bangs that part in the center and fall loosely to both sides at cheekbone length, leaving the middle of the forehead open. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-28">

### 28 好萊塢大波浪（Hollywood waves）

![正面：深側分的光澤大波浪，一側塞在耳後，一側順著臉頰垂下](./28-hollywood-waves.webp)

舊文說好像通常都是反派才會有這種大波浪捲髮。這款深側分，一側塞到耳後，一側順著臉頰垂下來，反派氣場正式到位，只差一杯紅酒。

```text
Change only the hairstyle in this photo to vintage Hollywood waves. The hair falls below the shoulders from a deep side part in wide, sculpted, glossy waves whose ridges line up perfectly with each other, like folds in satin. One side is tucked behind the ear and the other side falls forward along the cheek. Any existing bangs are blended into the first wave, and there are no loose strands. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-29">

### 29 富貴千金捲（voluminous blowout curls）

![正面：髮根蓬起的長髮，往外轉的大捲垂到胸口](./29-voluminous-blowout-curls.webp)

如果 28 是反派，這款就是反派家裡最有錢的那位。髮根整個撐高，下巴以下全是往外轉的大捲，光看名字就知道不便宜。

```text
Change only the hairstyle in this photo to voluminous blowout curls. The hair is long and falls past the chest. The roots are lifted high for lots of volume at the crown, and from the chin down the hair is set in big, bouncy barrel curls as wide as a large roller, turning away from the face. The finish is polished and shiny. Any existing bangs are grown out and swept back away from the face, so the forehead is visible. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-30">

### 30 羊毛捲（tight curly perm）

![正面：蓬成一圈的細小捲髮，捲瀏海落在額頭上](./30-tight-curly-perm.webp)

提示詞直接寫「像貴賓狗的毛」。蓬度和捲度都有了，不過頭頂還是偏平順，沒有完全做到從頭皮就開始捲。

```text
Change only the hairstyle in this photo to a very tight, fluffy curly perm, like the coat of a poodle. The hair is chin to shoulder length and made of hundreds of small, round, springy coils, each about as wide as a pencil. The coils start directly at the scalp, so the crown, the hairline and the bangs are covered in the same small coils as the sides: there are no straight roots, no smooth sections, no loose waves and no visible parting. The overall shape is wide, round and cloud-like, with short coils falling over the forehead. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-31">

### 31 螺旋捲（spiral ringlets）

![正面：中分長髮，頭頂平順，往下捲成一束束的螺旋](./31-spiral-ringlets.webp)

一束一束的彈簧。頭頂保持平順，越往下捲得越明顯，到胸口就很有彈簧的樣子了。

```text
Change only the hairstyle in this photo to long spiral ringlets. The hair falls past the chest in separate, well-defined corkscrew curls, each about as thick as a finger, hanging vertically like springs from the temples to the ends, with small gaps between them. The top is smooth and parted in the center. There are no bangs: any existing bangs are grown out and blended into the sides, and the forehead is visible. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-32">

### 32 手推波（finger waves）

![正面：貼著頭皮的 S 形亮面波紋短髮，髮尾收在下顎](./32-finger-waves.webp)

1920 年代的髮型，濕亮的波紋貼著頭皮走。日常大概沒什麼機會用到，要做年代戲的人可以先收著。

```text
Change only the hairstyle in this photo to 1920s finger waves. The hair is short and ends at the jaw. It is molded flat against the head in shiny, sculpted S-shaped ridges that run in parallel from a deep side part, across the side of the forehead and down over the ears. Any existing bangs are molded into the first wave. The finish is sleek and wet-looking, and the ends are tucked into flat curls at the jaw. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

[回總覽](#look-index)

## E. 綁髮（33～40）

綁髮最大的問題是正面看不到。頭髮全綁到後面，正面照就只剩一顆很光滑的頭。解法有兩種：轉成側臉，或是把馬尾拉到肩膀前面。

<section class="look" id="look-33">

### 33 高馬尾（high ponytail）

![側面：頭髮全部往後拉緊，在頭頂後方綁成高馬尾](./33-high-ponytail.webp)

全部往上收到頭頂後方，綁緊，馬尾先微微揚起再垂下來。轉側臉的理由很充分，不然你只會看到額頭。

```text
Change only the hairstyle in this photo to a high ponytail. All the hair is pulled up tight and smooth to the crown of the head and tied with a thin black elastic. The long, full, straight tail rises slightly from the crown and then falls down behind to the shoulder blades. The ears and the nape are bare. There are no bangs: any existing bangs are pulled back with the rest of the hair, and the entire forehead and hairline are visible. Keep the current hair color. Show the same person in side profile, facing left, so that the side and back of the hair are clearly visible. Apart from the hair and this viewing angle, the rest of the photo stays the same. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-34">

### 34 低馬尾（sleek low ponytail）

![側面：梳平的頭髮在後頸綁成一束，直馬尾順著背垂下](./34-sleek-low-ponytail.webp)

把綁的位置移到後頸，中分、梳平，一根亂髮都不留。同樣是一條馬尾，33 看起來要去運動，這款看起來要去開會。

```text
Change only the hairstyle in this photo to a sleek low ponytail. The hair is parted in the center, combed flat and smooth over the head and tied at the nape with a thin black elastic. The long, straight tail hangs down the back to the shoulder blades. The ears are uncovered and no strands are loose. There are no bangs: any existing bangs are pulled back with the rest of the hair, and the entire forehead and hairline are visible. Keep the current hair color. Show the same person in side profile, facing left, so that the side and back of the hair are clearly visible. Apart from the hair and this viewing angle, the rest of the photo stays the same. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-35">

### 35 側邊低馬尾（low side ponytail）

![正面：頭髮收到一側耳下綁起，微捲的馬尾放在肩前](./35-low-side-ponytail.webp)

鬆鬆地收到一側，綁在耳朵下方，馬尾放在肩膀前面。舊文的側邊短馬尾我說現實中沒看過，放低、放長之後就合理多了。

```text
Change only the hairstyle in this photo to a low side ponytail. All the hair is gathered loosely to one side, tied just below the ear with a thin black elastic, and the soft, slightly wavy tail rests over the front of that shoulder down to the chest. The other side of the neck is bare. Any existing bangs are swept softly to the side, and a few fine strands frame the face. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-36">

### 36 低雙馬尾（low pigtails）

![正面：中分後在兩側耳下各綁一束，放在肩前，配輕薄的瀏海](./36-low-pigtails.webp)

舊文說雙長馬尾真人這樣綁的話極尬。所以這次把位置從頭頂兩側移到耳朵下方，再配一點輕薄的瀏海，尷尬程度降到可以出門。

```text
Change only the hairstyle in this photo to low pigtails. The hair is parted in the center from forehead to nape and tied into two equal tails just below the ears with thin black elastics. Both straight, soft tails rest over the front of the shoulders and reach the chest. Any existing bangs are recut into light, wispy bangs that end at the eyebrows. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-37">

### 37 公主頭（half-up, half-down）

![側面：上半部頭髮在後腦綁起，下半部放下到肩膀](./37-half-up-half-down.webp)

跟 15 公主切只差一個字，完全是兩回事：舊文分成「和」跟「洋」，這款是洋的那個。上半部綁起來，下半部放著。

```text
Change only the hairstyle in this photo to a half-up, half-down style. The top half of the hair, from the temples up, is pulled back smoothly with slight volume at the crown and tied at the back of the head with a thin black elastic. The bottom half hangs loose and straight past the shoulders. There are no bangs: any existing bangs are pulled back with the rest of the hair, and the entire forehead and hairline are visible. Keep the current hair color. Show the same person in side profile, facing left, so that the side and back of the hair are clearly visible. Apart from the hair and this viewing angle, the rest of the photo stays the same. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-38">

### 38 半丸子頭（half-up bun）

![正面：頭頂一顆小丸子，其餘頭髮放下到肩膀](./38-half-up-bun.webp)

把公主頭的上半部改捲成一顆小丸子，放到頭頂，正面就看得到了，不用轉頭。

```text
Change only the hairstyle in this photo to a half-up bun. The top section of the hair, from the temples up, is gathered into one small, round, slightly messy bun that sits on top of the head and is clearly visible from the front. The rest of the hair hangs loose to the shoulders. There are no bangs: any existing bangs are pulled back with the rest of the hair, and the entire forehead and hairline are visible. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-39">

### 39 丸子頭（messy top bun）

![正面：全部頭髮在頭頂抓成一顆鬆鬆的大丸子，露出耳朵和脖子](./39-messy-top-bun.webp)

全部頭髮都收上去，抓成一顆鬆鬆的大丸子。要它看起來很隨便，提示詞反而要寫得很仔細，連有幾撮髮尾翹出來都要交代。

```text
Change only the hairstyle in this photo to a messy top bun. All the hair is gathered up into one large, loose, round bun that sits on top of the head and is clearly visible from the front, with soft loops and a few ends sticking out. The ears and the whole neck are bare, and a few fine wisps are loose at the temples. There are no bangs: any existing bangs are pulled back with the rest of the hair, and the entire forehead and hairline are visible. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-40">

### 40 泡泡馬尾（bubble ponytail）

![正面：馬尾拉到肩前，用橡皮筋分成三段圓泡](./40-bubble-ponytail.webp)

一條馬尾分段綁橡皮筋，每段拉鬆成一顆泡泡。提示詞要四到五顆，圖上數得出來的只有三顆，而且不夠圓。

```text
Change only the hairstyle in this photo to a bubble ponytail. All the hair is brushed back smoothly from the forehead, with no bangs, and gathered into one long ponytail that is brought forward over one shoulder so its full length is visible from the front. Thin black elastic bands are tied along the ponytail at even intervals, and the hair between each pair of bands is puffed out into a round bubble, making four or five bubbles from top to bottom, with a short loose tip at the end. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

[回總覽](#look-index)

## F. 編髮與盤髮（41～48）

這組最考驗結構。捲度差一點看不太出來，編法錯了一眼就會被抓到。所以提示詞的重點不在形容它多漂亮，要寫的是怎麼編、從哪裡開始、最後放在哪裡。

<section class="look" id="look-41">

### 41 側邊麻花辮（side braid）

![正面：一條鬆鬆的三股辮放在一側肩前，臉旁留幾絲頭髮](./41-side-braid.webp)

最基本的三股辮，鬆鬆地放在肩膀前面，臉旁再留幾絲頭髮。

```text
Change only the hairstyle in this photo to a side braid. All the hair is swept to one side and woven into one thick, slightly loose three-strand braid that rests over the front of the shoulder and reaches the chest, tied near the end with a thin black elastic. The woven pattern is clearly visible. Any existing bangs are swept to the side and into the braid, and a few soft strands frame the face. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-42">

### 42 雙麻花辮（twin braids）

![正面：中分，兩條三股辮分別放在兩側肩前](./42-twin-braids.webp)

中分，兩條一樣粗。舊文的禁令繼續有效：千萬千萬不可以搭配黑框眼鏡。

```text
Change only the hairstyle in this photo to twin braids. The hair is parted in the center and woven into two equal three-strand braids that start just below the ears, rest over the front of both shoulders and reach the chest, each tied near the end with a thin black elastic. The woven pattern is clearly visible. There are no bangs: any existing bangs are pulled back with the rest of the hair, and the entire forehead and hairline are visible. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-43">

### 43 魚骨辮（fishtail braid）

![正面：一條編紋細密、呈 V 字形的魚骨辮放在肩前](./43-fishtail-braid.webp)

第一版編出來就是普通的三股辮，跟 41 沒兩樣。後來改寫成「像魚骨頭，或是像一支麥穗」，細密的 V 字紋才出現。

```text
Change only the hairstyle in this photo to a fishtail braid. All the hair is swept to one side into one long, flat, wide fishtail braid that rests over the front of the shoulder and reaches the chest, tied near the end with a thin black elastic. The braid is woven from dozens of very narrow strands, each no wider than a shoelace, that slant down from the left and right edges and meet along the center line in small, tightly stacked V shapes, like a fish skeleton or an ear of wheat. It does not have the large, round, chunky links of a three-strand braid. There are no bangs: any existing bangs are pulled back with the rest of the hair, and the entire forehead and hairline are visible. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-44">

### 44 拳擊辮（boxer braids）

![正面：筆直中分，兩條辮子從髮際線貼著頭皮編到耳後，再垂到肩前](./44-boxer-braids.webp)

下半段跟雙麻花辮很像，差別在頭頂：從髮際線就開始貼著頭皮編，一路編到耳後。

```text
Change only the hairstyle in this photo to boxer braids. The hair is split by a straight center part, and each side is braided tightly against the scalp, starting right at the front hairline. The two raised braids run back over the top of the head like ridges, pass behind the ears and continue as two braids that hang over the front of the shoulders. The scalp is visible along the part. There are no bangs: any existing bangs are pulled back with the rest of the hair, and the entire forehead and hairline are visible. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-45">

### 45 皇冠編髮（crown braid）

![正面：一條粗辮子像髮箍一樣繞過頭頂，額頭全露](./45-crown-braid.webp)

一條粗辮子繞過頭頂，像戴了髮箍。這組裡面它最上相，正面就能把編紋看得清清楚楚。

```text
Change only the hairstyle in this photo to a crown braid. All the hair, including the existing bangs, is swept back off the face and woven into one thick three-strand braid that wraps around the head like a headband, crossing over the top of the head just behind the hairline and continuing down behind both ears. There are no bangs: the entire forehead and hairline are visible. The woven pattern of the braid is clearly visible from the front. The ears and neck are uncovered, no hair hangs down, and only a few fine wisps are loose at the temples. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-46">

### 46 低髮髻（low chignon）

![側面：中分梳平的頭髮在後頸盤成一顆圓髻](./46-low-chignon.webp)

中分梳平，在後頸盤成一顆圓髻。它跟 34 低馬尾的前半段幾乎一樣，只差最後有沒有盤起來。

```text
Change only the hairstyle in this photo to a sleek low chignon. The hair is parted in the center, combed smooth over the head and coiled into one neat, round bun that sits at the nape. The ears and the neck are bare and no strands are loose. There are no bangs: any existing bangs are pulled back with the rest of the hair, and the entire forehead and hairline are visible. Keep the current hair color. Show the same person in side profile, facing left, so that the side and back of the hair are clearly visible. Apart from the hair and this viewing angle, the rest of the photo stays the same. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-47">

### 47 法式盤髮（French twist）

![斜後方：頭髮往上收，在後腦捲成一道直立的髮捲](./47-french-twist.webp)

頭髮往後往上收，在後腦捲成一道直立的髮捲，像貝殼。提示詞只請它轉側臉，結果它自己多轉了一點，變成斜後方，不過剛好看得更清楚，算它加分。

```text
Change only the hairstyle in this photo to a French twist. The hair is swept back from the face and up from the nape, then rolled inward into one tall, vertical roll that runs along the back of the head from the nape to the crown, like a seashell, with the ends tucked inside. The surface is smooth, with soft volume on top, and the neck is bare. There are no bangs: any existing bangs are pulled back with the rest of the hair, and the entire forehead and hairline are visible. Keep the current hair color. Show the same person in side profile, facing left, so that the side and back of the hair are clearly visible. Apart from the hair and this viewing angle, the rest of the photo stays the same. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

<section class="look" id="look-48">

### 48 雙丸子頭（space buns）

![正面：中分，頭頂左右各有一顆圓丸子](./48-space-buns.webp)

舊文說雙包頭幾乎要綁定旗袍或漢服。英文叫 space buns，配黑色 T-shirt 看起來也很正常，算是解除綁定了。

```text
Change only the hairstyle in this photo to space buns. The hair is parted in the center and coiled into two neat, round buns of the same size that sit high on the left and right sides of the top of the head, clearly visible from the front. The hair is pulled smoothly up into the buns, and the ears and neck are bare. There are no bangs: any existing bangs are pulled back with the rest of the hair, and the entire forehead and hairline are visible. Keep the current hair color. Change nothing except the hair: the rest of the photo stays exactly as it is in the original. Photorealistic, with fine individual strands and a natural hairline.
```

</section>

[回總覽](#look-index)

## 附錄：髮色（C1～C8）

髮型選好之後，可以再換顏色。做法是先換好髮型，再拿那張圖跑一次髮色提示詞。這 8 款示範的都是 26 韓系S型捲，其他髮型還沒試過。

**深色頭髮要換成淺色，請先漂再染。** 跟現實中的髮廊一樣。黑髮直接改成奶茶棕或冷灰棕，出來都太深，把色碼寫進提示詞也沒用。後來先跑一次 C7 淺金，再拿那張金髮的圖去跑目標顏色，才準。AI 也要漂髮，這我真的沒想到。

下面這兩張用的是同一段奶茶棕提示詞，一個字都沒改，差別只在底圖是黑髮還是淺金：

<div class="shots">

![S 型捲長髮，顏色是偏深的灰棕，髮根接近黑色](./test-c1-from-black.webp "從黑髮直接改，太深")

![正面：S 型捲長髮染成淺米棕色](./c1-milk-tea-brown.webp "先跑 C7 淺金再改")

</div>

<section class="look" id="look-c1">

### C1 奶茶棕（milk tea brown）

![正面：S 型捲長髮染成淺米棕色](./c1-milk-tea-brown.webp)

加了很多奶的那種奶茶。深色頭髮請先跑 C7，再用這段。

```text
Change only the hair color in this photo to milk tea brown, a light beige-brown like milk tea with a lot of milk. The average color of the hair is about #A98F73, with creamy beige reflections around #CDB79C where the light hits and light brown around #7D6650 in the shadows. The color is even from roots to ends, muted and soft, with no orange and no yellow, and no strand stays black or dark brown. The haircut, length, parting and texture of the hair stay exactly the same, strand for strand. Change nothing except the color of the hair on the head: the rest of the photo stays exactly as it is in the original. Photorealistic salon hair color, with natural shine and depth.
```

</section>

<section class="look" id="look-c2">

### C2 冷灰棕（cool ash brown）

![正面：S 型捲長髮染成帶灰調的棕色](./c2-cool-ash-brown.webp)

跟奶茶棕比起來少了一點暖色，多了一層灰。同樣請先跑 C7。

```text
Change only the hair color in this photo to cool ash brown, a medium brown with a smoky grey haze. The average color of the hair is about #7C7067, with silvery grey-beige reflections around #A89D93 where the light hits and cool grey-brown around #4F4742 in the shadows. The color is even from roots to ends, muted and matte, with no red, no orange and no gold, and no strand stays black. The haircut, length, parting and texture of the hair stay exactly the same, strand for strand. Change nothing except the color of the hair on the head: the rest of the photo stays exactly as it is in the original. Photorealistic salon hair color, with natural shine and depth.
```

</section>

<section class="look" id="look-c3">

### C3 藍黑（blue-black）

![正面：S 型捲長髮，暗處是黑色，光照到的地方透出深藍](./c3-blue-black.webp)

往深色走就不用漂，一次到位。陰影裡看是黑的，光照到的地方才會透出深藍。

```text
Change only the hair color in this photo to blue-black: a very dark, inky color that looks black in the shadows and clearly deep navy blue wherever the light hits. The blue reflections are visible along the crown and along the curves of the hair. The color is even from roots to ends and very glossy. The haircut, length, parting and texture of the hair stay exactly the same, strand for strand. Change nothing except the color of the hair on the head: the rest of the photo stays exactly as it is in the original. Photorealistic salon hair color, with natural shine and depth.
```

</section>

<section class="look" id="look-c4">

### C4 手刷漸層（balayage）

![正面：S 型捲長髮，頭頂是深色，耳下開始漸層成焦糖金色](./c4-balayage.webp)

頭頂維持深色，耳朵以下開始刷上焦糖和蜂蜜金，越到髮尾越亮。配上 S 型捲，亮的地方剛好落在彎上。

```text
Change only the hair color in this photo to a hand-painted balayage. The roots and the top of the head stay deep dark brown. From about ear level down, soft vertical brushstrokes of caramel and honey blonde are painted onto the hair, thin and sparse at first, then wider and denser toward the bottom, so the ends are the lightest part. The two colors melt into each other with no horizontal line. The haircut, length, parting and texture of the hair stay exactly the same, strand for strand. Change nothing except the color of the hair on the head: the rest of the photo stays exactly as it is in the original. Photorealistic salon hair color, with natural shine and depth.
```

</section>

<section class="look" id="look-c5">

### C5 臉周挑染（money piece）

![正面：黑色 S 型捲長髮，臉的兩側各有一束焦糖色挑染](./c5-money-piece.webp)

只漂臉旁邊的兩束。提示詞寫的是淺蜂蜜金，出來的顏色比較深，偏焦糖。

```text
Change only the hair color in this photo to a money piece. Only the two front sections that frame the face, one on each side of the parting and each about two fingers wide, are bleached to a light honey blonde from root to tip. They stand out as two bright, continuous streaks running down beside the face. All the rest of the hair stays in its original dark color. The haircut, length, parting and texture of the hair stay exactly the same, strand for strand. Change nothing except the color of the hair on the head: the rest of the photo stays exactly as it is in the original. Photorealistic salon hair color, with natural shine and depth.
```

</section>

<section class="look" id="look-c6">

### C6 耳圈染（earring color）

![正面：黑色 S 型捲長髮，兩側耳朵旁各垂下一道米金色](./c6-earring-color.webp)

只漂耳朵周圍的頭髮，頭頂和瀏海都不動，兩側各垂下一道米金色。

```text
Change only the hair color in this photo to an earring color, the Japanese hidden-highlight style. Only the hair right around and directly behind each ear is bleached to a light beige blonde from root to tip. It shows as one bright vertical band on each side, starting at the ear and running down to the ends, between the darker hair in front of it and the darker hair behind it. The front hairline, the hair beside the forehead, the top of the head and all the rest stay in the original dark color. The haircut, length, parting and texture of the hair stay exactly the same, strand for strand. Change nothing except the color of the hair on the head: the rest of the photo stays exactly as it is in the original. Photorealistic salon hair color, with natural shine and depth.
```

</section>

<section class="look" id="look-c7">

### C7 淺金（light blonde）

![正面：S 型捲長髮染成淺金色](./c7-light-blonde.webp)

整頭淺金。單獨用就是一款髮色，同時也是這本型錄的漂髮劑。分線的地方還留著一點深色髮根，反而滿寫實的。

```text
Change only the hair color in this photo to light blonde: a pale, creamy golden blonde, bleached evenly from roots to ends. The tone is soft and clean, between beige and pale gold, with bright, almost white reflections where the light hits. There are no dark roots, no orange and no brassy yellow. The haircut, length, parting and texture of the hair stay exactly the same, strand for strand. Change nothing except the color of the hair on the head: the rest of the photo stays exactly as it is in the original. Photorealistic salon hair color, with natural shine and depth.
```

</section>

<section class="look" id="look-c8">

### C8 霧粉（dusty pink）

![正面：S 型捲長髮染成偏玫瑰紫的灰粉色](./c8-dusty-pink.webp)

想要的是乾燥玫瑰花瓣那種淺淺的灰粉，出來偏深，比較接近玫瑰紫。這款是從黑髮直接改的，照前面的經驗，先跑 C7 應該會更準，不過我還沒試。

```text
Change only the hair color in this photo to dusty pink. The hair looks as if it was first bleached to pale blonde and then toned pink: the result is a light, powdery, greyish rose pink, like dried pale rose petals. The whole head is clearly light and clearly pink, evenly from roots to ends, with pale pink reflections where the light hits and soft rose in the shadows, never brown, plum or burgundy. The tone is muted, not neon and not bubblegum pink. The haircut, length, parting and texture of the hair stay exactly the same, strand for strand. Change nothing except the color of the hair on the head: the rest of the photo stays exactly as it is in the original. Photorealistic salon hair color, with natural shine and depth.
```

</section>

[回總覽](#look-index)

## 總合心得

舊文的建議是：提示詞沒效就加括號，再不行就換模型。這次沒有括號可以加，能做的就是把句子寫得更具體。以下是這次撞牆撞出來的幾件事。

### 1. 原本的瀏海會賴著不走

底圖有一撮斜瀏海，結果它變成整個過程中最頑固的東西。我請模型編一條皇冠編髮，提示詞也寫了額頭要露出來，編髮編得很漂亮，那撮瀏海還是留在原地。

後來發現，要直接交代原本的瀏海怎麼處理。要換新瀏海，就寫 `any existing bangs are completely recut`（整個重剪）；要露額頭，就寫 `any existing bangs are pulled back`（往後收）。

<div class="shots">

![頭頂繞了一圈粗辮子，額頭前仍留著一撮斜瀏海](./test-45-gpt-v1.webp "45 試作版，只寫露出額頭，瀏海還在（GPT Image 2.5 Sunburst）")

![頭頂繞了一圈粗辮子，瀏海已經收起，額頭全露](./test-45-gpt-v2.webp "45 改寫後，寫明連瀏海一起往後收（GPT Image 2.5 Sunburst）")

![及鎖骨的凌亂微捲髮，額頭前是一撮沒分開的斜瀏海](./test-27-v1.webp "27 第一版，瀏海沒動")

![正面：及鎖骨的凌亂微捲髮，瀏海從中間分開](./27-tousled-french-waves.webp "27 定稿，寫明重剪之後")

</div>

### 2. 具體的比喻，比形容詞有用

「平整」、「細密」、「蓬鬆」這種形容詞，每個人想的都不一樣，模型也是。換成看得到的東西就清楚多了：

- 髮尾剪平：`as if cut with a ruler`（像拿尺切的）
- 羊毛捲：`like the coat of a poodle`（像貴賓狗的毛）
- 魚骨辮：`like a fish skeleton or an ear of wheat`（像魚骨頭或麥穗）

老實說，我改寫的時候不只加了比喻，也順便補了「髮尾不要變薄」、「不要像三股辮那樣一節一節」這類說明，所以功勞不能全部算在比喻頭上。

<div class="shots">

![中分長直髮垂過胸口，髮尾越往下越薄](./test-16-v1.webp "16 第一版，髮尾又尖又薄")

![正面：中分長直髮，髮尾在胸口切成一條水平線](./16-one-length-straight-hair.webp "16 定稿")

![一條普通的三股辮放在一側肩前](./test-43-v1.webp "43 第一版，其實是三股辮")

![正面：一條編紋細密、呈 V 字形的魚骨辮放在肩前](./43-fishtail-braid.webp "43 定稿")

</div>

### 3. 捲髮要寫從頭皮開始捲

沒寫的話，髮根很容易是直的，看起來像燙完三個月沒補。羊毛捲這種整頭都要捲的，要寫明捲度從頭皮開始，頭頂和瀏海也要一起捲。

這招在 GPT Image 2.5 Sunburst 上很有效，在 Nano Banana 3 上只做到一部分，30 羊毛捲的定稿頭頂還是偏平順。

<div class="shots">

![兩側是細小捲髮，頭頂卻是平順的直髮](./test-30-gpt-v1.webp "沒寫從頭皮開始，頭頂是直的（GPT Image 2.5 Sunburst）")

![從頭頂到髮尾全是細小捲髮，輪廓又圓又蓬](./test-30-gpt-v2.webp "寫了之後（GPT Image 2.5 Sunburst）")

</div>

### 4. 馬尾和辮子要放到肩膀前面

正面照看不到後腦勺，這是物理問題，不是模型的問題。寫一句 `rests over the front of the shoulder`，辮子就會乖乖出現在畫面裡。真的只能從後面看的髮型，就轉側臉。

### 5. 深髮換淺色，先漂再染

附錄講過了，這裡再提醒一次。給色碼沒用，換一張淺金色的底圖才有用。

### 兩個模型，剪法不一樣

一開始我拿六款髮型，同一段提示詞分別跑 GPT Image 2.5 Sunburst 和 Nano Banana 3，想看哪個比較會剪：

<div class="shots shots--wide">

![六組左右對照，左邊是 GPT Image 2.5 Sunburst，右邊是 Nano Banana 3，依序是 Bixie、水母頭、法式瀏海、羊毛捲、泡泡馬尾、皇冠編髮](./gpt-image-vs-nano-banana.webp "兩邊用的都是試作階段的提示詞。03、12、20、30 後來又改寫過，所以跟前面型錄裡的提示詞和定稿不同。")

</div>

| | GPT Image 2.5 Sunburst | Nano Banana 3 |
| --- | --- | --- |
| 照提示詞剪出形狀 | 比較聽話，水母頭的切口、羊毛捲的頭頂都更到位 | 有時候會手軟 |
| 髮絲質感 | 稍微粗一點 | 比較細緻 |
| 一張的價格 | 約 US$0.13 | 約 US$0.06 |

最後選 Nano Banana 3 做完整本，因為髮絲比較好看，價格又不到一半。

不過這個比較不太公平，要講清楚：六款各只看了一張，樣本很少；而且其中四款（12、20、30、45）的提示詞，是我看著 GPT 第一版的失敗改出來的，等於 GPT 先看過考古題。所以這個結果對 Nano Banana 3 略微不利，當作參考就好。

### 剪壞的比例

48 款裡，有 38 款在 Nano Banana 3 上第一張就定稿，另外 10 款要改寫提示詞再跑，Bixie 還跑到第三張。連同髮色和重做的部分，Nano Banana 3 總共跑了 74 張，用一張約 0.06 美元估算，大概 4.4 美元。在現實生活中，這個預算大概只夠我站在髮廊門口看型錄。

### 還沒剪好的地方

型錄裡有提到的瑕疵，統一列在這裡：

| 款式 | 跟提示詞的落差 |
| --- | --- |
| 03 Bixie | 後頸和耳後還有碎髮 |
| 04 蘑菇頭、12 水母頭、15 公主切、17 齊瀏海 | 厚瀏海的中央有一點縫隙 |
| 05 法式鮑伯 | 髮尾寫內彎，結果往外翹 |
| 23 龍鬚瀏海 | 比描述的短，沒有垂到下顎 |
| 30 羊毛捲 | 頭頂偏平順，沒有完全從頭皮捲起 |
| 40 泡泡馬尾 | 圓泡偏少，只有三顆 |
| C5 臉周挑染 | 比描述的深，偏焦糖色 |
| C8 霧粉 | 比描述的深，偏玫瑰紫 |

另外還有兩個限制：

- 全部的髮型只在同一位模特兒身上測過，換人之後準不準，還不知道。
- 髮色只在 26 韓系S型捲這一款上試過。

當然，女性髮型千千百百種，這 48 款也只是一本型錄的份量，希望對大家有幫助。如果你拿去用在別的人像上，不管是成功還是剪壞，都歡迎跟我說。

想看動漫版的話，舊文在這裡：[Stable Diffusion繪圖從零開始 (5) 實測32組女角髮型英文提示詞](https://vocus.cc/article/67dd1268fd8978000170e14a)。

以上是本篇全部的內容，謝謝您的觀賞。
