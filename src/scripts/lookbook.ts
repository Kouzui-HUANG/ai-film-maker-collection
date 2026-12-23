/**
 * 型錄版面的互動（文章頁，內文有 .look 或 .shots 時才由 post/[urlSlug].astro 動態載入）
 *
 * - 放大檢視：點照片開 <dialog>，沿用縮圖的 srcset、換成大圖的 sizes，所以大圖在打開時才下載；
 *   同一篇的 .look 可以用按鈕或左右鍵切換，.shots 只在同一組對照圖裡切換
 * - 複製提示詞：複製整段 <pre>，和手機上有沒有展開無關
 * - DOM 由 astro.config.mjs 的 rehypeLooks 產生，樣式在 src/styles/lookbook.css
 */
export function setupLookbook(root: HTMLElement) {
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = '') => {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  };

  /* ── 放大檢視 ── */
  const box = make('dialog', 'look-box');
  const stage = make('div', 'look-box__stage');
  const bar = make('div', 'look-box__bar');
  const name = make('p', 'look-box__name');
  const count = make('span', 'look-box__count');
  const prev = make('button', 'btn btn--ghost', '上一張');
  const next = make('button', 'btn btn--ghost', '下一張');
  const close = make('button', 'btn', '關閉');
  [prev, next, close].forEach((b) => (b.type = 'button'));
  name.id = 'look-box-name';
  name.setAttribute('aria-live', 'polite');
  box.setAttribute('aria-labelledby', name.id);
  bar.append(name, prev, count, next, close);
  box.append(stage, bar);
  document.body.append(box);

  let group: HTMLButtonElement[] = [];
  let at = 0;

  const show = (i: number) => {
    at = (i + group.length) % group.length;
    const button = group[at];
    const figure = button.closest('figure')!;
    const thumb = figure.querySelector('img')!;
    const big = new Image();
    const ratio = thumb.width && thumb.height ? Number(thumb.getAttribute('width')) / Number(thumb.getAttribute('height')) : 1;
    big.alt = thumb.alt;
    // sizes 要在 srcset 之前設好，否則瀏覽器會先照 100vw 挑一次檔案
    big.sizes = `min(100vw, calc(82vh * ${ratio.toFixed(4)}))`;
    big.width = Number(thumb.getAttribute('width'));
    big.height = Number(thumb.getAttribute('height'));
    big.srcset = thumb.srcset;
    big.src = thumb.src;
    stage.replaceChildren(big);
    name.textContent =
      figure.closest('.look')?.querySelector('h3')?.textContent ?? figure.querySelector('figcaption')?.textContent ?? '';
    count.textContent = `${at + 1}／${group.length}`;
    const single = group.length < 2;
    prev.hidden = next.hidden = count.hidden = single;
  };

  root.addEventListener('click', (e) => {
    const button = (e.target as Element).closest<HTMLButtonElement>('.look__zoom');
    if (!button) return;
    const scope = button.closest('.shots');
    group = [...(scope ?? root).querySelectorAll<HTMLButtonElement>(scope ? '.look__zoom' : '.look .look__zoom')];
    show(group.indexOf(button));
    box.showModal();
  });

  prev.addEventListener('click', () => show(at - 1));
  next.addEventListener('click', () => show(at + 1));
  close.addEventListener('click', () => box.close());
  stage.addEventListener('click', () => box.close());
  box.addEventListener('keydown', (e) => {
    if (group.length < 2) return;
    if (e.key === 'ArrowLeft') show(at - 1);
    if (e.key === 'ArrowRight') show(at + 1);
  });
  // 關掉時回到最後看的那一款，不必自己捲回去找
  box.addEventListener('close', () => {
    stage.replaceChildren();
    const last = group[at];
    last?.focus({ preventScroll: true });
    last?.closest('figure')?.scrollIntoView({ block: 'nearest', behavior: 'instant' as ScrollBehavior });
  });

  /* ── 複製與展開 ── */
  const copyText = async (text: string) => {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    const area = make('textarea', 'visually-hidden');
    area.value = text;
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    if (!ok) throw new Error('copy failed');
  };

  root.addEventListener('click', async (e) => {
    const button = (e.target as Element).closest<HTMLButtonElement>('.look__copy, .look__more');
    const prompt = button?.closest<HTMLElement>('.look__prompt');
    if (!button || !prompt) return;

    if (button.classList.contains('look__more')) {
      const open = prompt.classList.toggle('is-open');
      button.textContent = open ? '收合' : '展開全文';
      button.setAttribute('aria-expanded', String(open));
      return;
    }
    try {
      await copyText(prompt.querySelector('pre')!.textContent ?? '');
      button.textContent = '已複製';
    } catch {
      button.textContent = '複製失敗，請手動選取';
      prompt.classList.add('is-open');
    }
    window.setTimeout(() => (button.textContent = '複製提示詞'), 2000);
  });
}
