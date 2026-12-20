// Page-flipping portfolio book for /landscape/, built on StPageFlip (assets/vendor/page-flip, MIT).
// Each board is two book pages (left and right half), so an open spread shows one whole board.
(() => {
  const wrap = document.getElementById('book-wrap');
  const el = document.getElementById('flipbook');
  const dataEl = document.getElementById('book-data');
  if (!wrap || !el || !dataEl || !window.St) return;

  const boards = JSON.parse(dataEl.textContent);
  const total = boards.length;
  const pages = [...el.querySelectorAll('.bpage')];
  const imgs = pages.map(p => p.querySelector('img'));
  const prevBtn = wrap.querySelector('.prev');
  const nextBtn = wrap.querySelector('.next');
  const count = document.getElementById('book-count');
  const thumbs = document.getElementById('book-thumbs');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  [wrap, document.getElementById('book-bar'), thumbs].forEach(x => { x.hidden = false; });

  // Load the visible pages and a few ahead/behind so a turn never reveals a blank page.
  const warm = idx => {
    for (let i = idx - 4; i <= idx + 7; i++) {
      const im = imgs[i];
      if (im && !im.getAttribute('src')) im.src = im.dataset.src;
    }
  };

  const m = location.hash.match(/^#page-(\d+)$/);
  const startBoard = m ? Math.max(1, Math.min(total, +m[1])) : 1;
  warm((startBoard - 1) * 2);

  const pf = new St.PageFlip(el, {
    width: 600,
    height: 854, // one half-board: 1200 x 1708
    size: 'stretch',
    minWidth: 240,
    maxWidth: 1100,
    minHeight: 340,
    maxHeight: 1566,
    showCover: false,
    usePortrait: true,
    drawShadow: true,
    maxShadowOpacity: 0.45,
    flippingTime: reduce ? 1 : 850,
    mobileScrollSupport: true,
    startPage: (startBoard - 1) * 2,
  });

  const boardOf = idx => Math.floor(idx / 2) + 1;

  function update(idx) {
    const board = boardOf(idx);
    warm(idx);
    count.textContent = `Board ${board} of ${total} · ${boards[board - 1]}`;
    prevBtn.disabled = idx <= 0;
    nextBtn.disabled = pf.getOrientation() === 'portrait' ? idx >= pages.length - 1 : board >= total;

    thumbs.querySelectorAll('button').forEach(b => {
      if (+b.dataset.board === board) {
        b.setAttribute('aria-current', 'page');
        const strip = thumbs.getBoundingClientRect();
        const r = b.getBoundingClientRect();
        thumbs.scrollBy({ left: r.left - strip.left - (strip.width - r.width) / 2, behavior: reduce ? 'auto' : 'smooth' });
      } else {
        b.removeAttribute('aria-current');
      }
    });
    history.replaceState(null, '', board === 1 ? location.pathname : `#page-${board}`);
  }

  pf.on('init', e => update(e.data.page));
  pf.on('flip', e => update(e.data));
  pf.on('changeOrientation', () => update(pf.getCurrentPageIndex()));
  pf.on('changeState', e => { if (e.data === 'user_fold' || e.data === 'fold_corner') warm(pf.getCurrentPageIndex()); });
  pf.loadFromHTML(pages);

  const goBoard = board => {
    const target = (Math.max(1, Math.min(total, board)) - 1) * 2;
    const cur = pf.getCurrentPageIndex();
    if (boardOf(cur) === boardOf(target)) return;
    warm(target);
    // Animate a neighbouring turn; jump straight to distant boards.
    if (Math.abs(boardOf(cur) - boardOf(target)) === 1 && !reduce) pf.flip(target);
    else { pf.turnToPage(target); update(target); }
  };

  prevBtn.addEventListener('click', () => pf.flipPrev());
  nextBtn.addEventListener('click', () => pf.flipNext());
  thumbs.addEventListener('click', e => {
    const b = e.target.closest('button[data-board]');
    if (!b) return;
    goBoard(+b.dataset.board);
    if (wrap.getBoundingClientRect().top < 0) wrap.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  });

  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest('input, textarea, select, [contenteditable]') || document.querySelector('dialog[open]')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); pf.flipNext(); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); pf.flipPrev(); }
  });

})();
