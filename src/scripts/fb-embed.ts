/**
 * 內文的 Facebook 影片（.fb-embed，樣式在 global.css）
 *
 * 和 .yt-short、作品頁 VideoFacade 一樣：預設只有本站的影片截圖、文字與播放鈕，
 * 點擊才注入 Facebook 嵌入播放器（plugins/video.php），不預先載入 Facebook 的程式碼。
 * 截圖會調暗墊底，讀者常會直接點畫面，所以整個畫面都能點；鍵盤操作走播放鈕（它的 click 會冒泡到畫面）。
 * Facebook 的播放器不理會 autoplay 參數（2026-12 實測），載入後讀者要再按一次它的播放鍵。
 * class 不用 fb-video：那是 Facebook SDK（XFBML）會自動解析的名稱，日後頁面若載入 SDK 會撞名。
 *
 * 載入過程：Facebook 的播放器第一次載入常要好幾秒，直接換上會有一段黑框，讀者以為沒反應。
 * 所以點擊後先保留截圖與集數，播放鈕換成三個點、提示改成「正在載入」，播放器透明疊在最上層，
 * 等 iframe 的 load 事件再淡入（2026-12 實測：load 時 Facebook 已畫好播放鍵，縮圖約半秒內出現；
 * 片頭是黑畫面的影片，Facebook 的縮圖本來就是黑的）。超過 SLOW_MS 還沒載完，提示改成可以點下方連結。
 *
 * 寫法（寫在 markdown 的 raw HTML，區塊內不能有空行）：
 *   <figure class="fb-embed" data-fb="https://www.facebook.com/reel/<id>/" data-title="片名">
 *     <div class="fb-embed__screen">
 *       <img class="fb-embed__poster" src="/media/events/<slug>/ep01.jpg" alt="影片畫面：…" width="1280" height="720" loading="lazy" decoding="async">
 *       <span class="fb-embed__ep">EP01</span><span class="fb-embed__meta">創作者</span>
 *       <button type="button" class="fb-embed__play" aria-label="載入…的 Facebook 播放器">…</button>
 *       <span class="fb-embed__hint" aria-hidden="true">點擊載入 Facebook 播放器</span>
 *     </div>
 *     <figcaption>…<a href="同一個網址">在 Facebook 觀看</a></figcaption>
 *   </figure>
 *
 * 只接受 https://www.facebook.com/ 的公開影片或 Reel 網址；畫面固定橫式 16:9。
 * 頁面要自己 import 並呼叫 initFbVideos（目前是活動頁），點擊時發 GA4 video_play { ...gaParams, provider }。
 */

const SLOW_MS = 12000; // 這麼久還沒載完，提示讀者可以改點下方的「在 Facebook 觀看」
const SETTLE_MS = 300; // load 之後再等一下，讓 Facebook 把縮圖畫出來
const FADE_MS = 220; // 播放器淡入的時間（和 global.css 的 --dur-short 一致），淡入後才移除底下的截圖與按鈕

export function initFbVideos(gaParams: Record<string, string>): void {
  document.querySelectorAll<HTMLElement>('.prose .fb-embed[data-fb]').forEach((fig) => {
    const screen = fig.querySelector<HTMLElement>('.fb-embed__screen');
    const btn = fig.querySelector<HTMLButtonElement>('.fb-embed__play');
    const hint = fig.querySelector<HTMLElement>('.fb-embed__hint');
    let href: URL;
    try {
      href = new URL(fig.dataset.fb ?? '');
    } catch {
      return;
    }
    if (href.protocol !== 'https:' || href.hostname !== 'www.facebook.com' || !screen || !btn) return;

    screen.addEventListener(
      'click',
      () => {
        // Facebook 依 width 參數排版播放器，給它實際寬度，畫面才會剛好填滿 16:9 的框
        const width = Math.max(320, Math.round(screen.clientWidth));
        const src = new URL('https://www.facebook.com/plugins/video.php');
        src.searchParams.set('href', href.toString());
        src.searchParams.set('show_text', 'false');
        src.searchParams.set('width', String(width));
        src.searchParams.set('height', String(Math.round((width * 9) / 16)));

        const iframe = document.createElement('iframe');
        iframe.src = src.toString();
        iframe.title = fig.dataset.title ?? 'Facebook 影片';
        iframe.allow = 'autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share';
        iframe.allowFullscreen = true;
        iframe.setAttribute('scrolling', 'no');
        iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');

        // 載入中：播放鈕換成三個點（按鈕留著，鍵盤焦點才不會掉），提示改字
        const title = fig.dataset.title;
        const dots = document.createElement('span');
        dots.className = 'fb-embed__dots';
        dots.setAttribute('aria-hidden', 'true');
        dots.append(document.createElement('span'), document.createElement('span'), document.createElement('span'));
        btn.replaceChildren(dots);
        btn.setAttribute('aria-disabled', 'true');
        btn.setAttribute('aria-label', title ? `正在載入${title}的 Facebook 播放器` : '正在載入 Facebook 播放器');
        if (hint) hint.textContent = '正在載入 Facebook 播放器';
        screen.classList.add('is-loading');
        screen.setAttribute('aria-busy', 'true');
        const slow = window.setTimeout(() => {
          if (hint) hint.textContent = '載入較久，也可以點下方連結';
        }, SLOW_MS);

        iframe.addEventListener(
          'load',
          () => {
            window.clearTimeout(slow);
            window.setTimeout(() => {
              screen.classList.remove('is-loading'); // 播放器淡入
              screen.removeAttribute('aria-busy');
              window.setTimeout(() => {
                // 播放鈕要移除了，焦點原本在它身上就交給播放器（WCAG 2.4.3）；讀者可能已經捲走，不捲動頁面
                const hadFocus = screen.contains(document.activeElement);
                // 不能用 replaceChildren：iframe 一離開 DOM 就會重新載入，所以只移除其他元素
                for (const el of Array.from(screen.children)) if (el !== iframe) el.remove();
                if (hadFocus) iframe.focus({ preventScroll: true });
              }, FADE_MS);
            }, SETTLE_MS);
          },
          { once: true },
        );
        screen.append(iframe);

        (window as any).gtag?.('event', 'video_play', { ...gaParams, provider: 'facebook' });
      },
      { once: true },
    );
  });
}
