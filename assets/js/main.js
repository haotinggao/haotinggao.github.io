{
  // Email: assembled here so the address is not in the HTML source.
  const em = document.getElementById('email');
  if (em) {
    const addr = em.dataset.u + '@' + em.dataset.d;
    em.textContent = addr;
    em.href = 'mailto:' + addr;
  }

  // Research diagram: select a circle or overlap to show what it covers.
  const dataEl = document.getElementById('venn-data');
  const cap = document.getElementById('venn-cap');
  if (dataEl && cap) {
    const regions = JSON.parse(dataEl.textContent);
    const parts = [...document.querySelectorAll('.venn .r')];
    const title = document.getElementById('vc-title');
    const text = document.getElementById('vc-text');
    const topics = document.getElementById('vc-topics');
    const show = (key) => {
      const r = regions[key];
      if (!r) return;
      parts.forEach((el) => {
        const on = el.dataset.r === key;
        el.classList.toggle('on', on);
        el.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      title.textContent = r.title;
      text.textContent = r.text;
      topics.replaceChildren(...(r.topics || []).map((t) => {
        const li = document.createElement('li');
        li.textContent = t;
        return li;
      }));
    };
    parts.forEach((el) => {
      const key = el.dataset.r;
      el.addEventListener('mouseenter', () => show(key));
      el.addEventListener('focus', () => show(key));
      el.addEventListener('click', () => show(key));
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(key); }
      });
    });
    show('center');
  }

  // BibTeX copy buttons.
  document.querySelectorAll('.bib .copy').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const code = btn.parentElement.querySelector('code').textContent;
      try {
        await navigator.clipboard.writeText(code);
        btn.textContent = 'Copied';
      } catch {
        btn.textContent = 'Select and copy';
      }
      setTimeout(() => { btn.textContent = 'Copy'; }, 1800);
    });
  });
}

// Keep image links functional even without dialog support.
if (window.HTMLDialogElement) {
  const viewer = document.createElement('dialog');
  viewer.className = 'viewer';
  viewer.setAttribute('aria-labelledby', 'viewer-title');
  viewer.innerHTML = `<header><strong id="viewer-title"></strong>
    <a target="_blank" rel="noopener">Full size ↗</a>
    <button class="btn" type="button">Close</button></header><img alt="">`;
  document.body.append(viewer);
  viewer.querySelector('button').onclick = () => viewer.close();
  viewer.onclick = event => {
    if (event.target === viewer) viewer.close();
  };
  document.querySelectorAll('a.zoom').forEach(link => {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const img = viewer.querySelector('img');
      img.src = link.href;
      img.alt = link.dataset.caption || link.querySelector('img')?.alt || link.getAttribute('aria-label');
      viewer.querySelector('strong').textContent = img.alt;
      viewer.querySelector('a').href = link.href;
      viewer.showModal();
    });
  });
}

// Paper covers: the "gaze focus" spotlight and ring follow the pointer.
document.querySelectorAll('.thumb').forEach(thumb => {
  thumb.addEventListener('pointermove', event => {
    const r = thumb.getBoundingClientRect();
    thumb.style.setProperty('--gx', `${((event.clientX - r.left) / r.width * 100).toFixed(1)}%`);
    thumb.style.setProperty('--gy', `${((event.clientY - r.top) / r.height * 100).toFixed(1)}%`);
  });
});

// Silent looping clips: XR Lab cards (tap to pause) and paper covers such as the JoDLA temple orbit.
// They play only while on screen, retry a broken download, and start over if they ever stop at the end.
const loopers = document.querySelectorAll('.xr-card .clip, .thumb video.loop');
if (loopers.length) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still || !('IntersectionObserver' in window)) {
    document.querySelectorAll('.xr-card .clip').forEach(v => { v.controls = true; v.loop = true; });
  } else {
    const wanted = v => v.dataset.inView === '1' && !v.classList.contains('paused');
    const run = v => { if (wanted(v) && v.paused) v.play().catch(() => {}); };
    const seen = new IntersectionObserver(entries => {
      entries.forEach(({ target: v, isIntersecting }) => {
        v.dataset.inView = isIntersecting ? '1' : '';
        isIntersecting ? run(v) : v.pause();
      });
    }, { threshold: 0.35 });
    loopers.forEach(v => {
      v.loop = true;
      seen.observe(v);
      let tries = 0;
      v.addEventListener('error', () => {
        if (tries++ >= 3) return;
        const src = v.getAttribute('src').split('?')[0];
        setTimeout(() => { v.src = `${src}?retry=${tries}`; v.load(); run(v); }, 400 * tries);
      });
      v.addEventListener('ended', () => { v.currentTime = 0; run(v); });
      if (v.classList.contains('clip')) {
        v.addEventListener('click', () => {
          v.classList.toggle('paused', !v.paused);
          v.paused ? v.play().catch(() => {}) : v.pause();
        });
      }
    });
    // Some browsers stop a loop without firing "ended"; nudge any on-screen clip that should be playing.
    setInterval(() => loopers.forEach(run), 2000);
  }
}
