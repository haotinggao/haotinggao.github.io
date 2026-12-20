{
  // Email: assembled here so the address is not in the HTML source.
  const em = document.getElementById('email');
  if (em) {
    const addr = em.dataset.u + '@' + em.dataset.d;
    em.textContent = addr;
    em.href = 'mailto:' + addr;
  }

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Three-stage mark morph shared by the nav logo and the centre of the research diagram:
  // Venn (s = 0) → Gather (1) → People (2). A cycle melts People straight into the Venn,
  // pauses, grows into Gather, pauses, and becomes People again.
  const shapes0 = document.querySelector('.brand .mark');
  const makeMorph = (!shapes0 || still) ? null : (() => {
    const nums = (d) => d.match(/-?\d*\.?\d+/g).map(Number);
    const tpl = shapes0.dataset.g.replace(/-?\d*\.?\d+/g, '#');
    const V = nums(shapes0.dataset.v), G = nums(shapes0.dataset.g), P = nums(shapes0.dataset.p);
    const ease = (x) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    const lerp = (A, B, e) => { let n = 0; return tpl.replace(/#/g, () => { const v = A[n] + (B[n] - A[n]) * e; n++; return v.toFixed(2); }); };
    return (groups) => {
      const units = groups.map((g) => ({ g, path: g.querySelector('path'), head: g.querySelector('circle') }));
      let s = 2, back = 0, hold = 0, raf = 0, last = 0, busy = false;
      const draw = () => {
        let d, r = 0, cx = 62, cy = 28, op = 1;
        if (back > 0) { const e = ease(back); d = lerp(P, V, e); op = 1 - .18 * e; r = 12 * Math.max(0, 1 - e * 1.6); cx = 60; cy = 23; }
        else if (s <= 1) { const e = ease(s); d = lerp(V, G, e); op = .82 + .18 * e; }
        else { const e = ease(s - 1); d = lerp(G, P, e); r = 12 * Math.min(1, e * 1.25); cx = 62 - 2 * e; cy = 28 - 5 * e; }
        units.forEach(({ g, path, head }) => {
          path.setAttribute('d', d);
          g.setAttribute('fill-opacity', op.toFixed(2));
          head.setAttribute('r', r.toFixed(2)); head.setAttribute('cx', cx.toFixed(2)); head.setAttribute('cy', cy.toFixed(2));
        });
      };
      const step = (now) => {
        const ms = last ? now - last : 0, dt = ms / 480; last = now;   // 0.48 s per stage
        if (hold > 0) hold -= ms;                                         // brief rest on the Venn and on Gather
        else if (back > 0 && back < 1) back = Math.min(1, back + dt * 1.3);
        else if (back >= 1) { back = 0; s = 0; hold = 180; }
        else { const was = s; s = Math.min(2, s + dt); if (was < 1 && s >= 1) { s = 1; hold = 180; } }
        draw();
        if (back > 0 || s < 2 || hold > 0) raf = requestAnimationFrame(step); else { raf = 0; last = 0; busy = false; }
      };
      return {
        play(fromVenn) {
          if (busy) return;   // let a cycle finish before starting another
          busy = true;
          if (fromVenn) { back = 0; s = 0; hold = 180; } else { back = 0.0001; }
          if (!raf) raf = requestAnimationFrame(step);
        },
        setVenn() { back = 0; s = 0; draw(); },
      };
    };
  })();

  // Research diagram: the index on the right and the diagram stay in step.
  // Hovering previews a region; clicking (or a key press) keeps it selected.
  const vennData = document.getElementById('venn-data');
  const venn = document.getElementById('venn');
  if (vennData && venn) {
    const regions = JSON.parse(vennData.textContent);
    const pubs = JSON.parse(document.getElementById('venn-pubs').textContent);
    const svg = venn.querySelector('svg');
    const shapes = [...svg.querySelectorAll('.r')];
    const labels = [...svg.querySelectorAll('[data-l]')];
    const items = [...venn.querySelectorAll('.vi')];
    const text = document.getElementById('vc-text');
    const papers = document.getElementById('vc-papers');
    let locked = 'center', shown = null, touched = false, tour = null;
    const core = makeMorph && svg.querySelector('.core') ? makeMorph([...svg.querySelectorAll('.core > g')]) : null;
    let armed = false, measuring = false;   // no animation until the diagram has been on screen
    const show = (key) => {
      const r = regions[key];
      if (!r || key === shown) return;
      shown = key;
      if (key === 'center' && core && armed && !measuring) core.play();
      svg.dataset.sel = key;
      shapes.forEach((el) => el.classList.toggle('on', el.dataset.r === key));
      labels.forEach((el) => el.classList.toggle('on', key.split('_').includes(el.dataset.l)));
      items.forEach((el) => {
        el.classList.toggle('on', el.dataset.r === key);
        el.setAttribute('aria-pressed', el.dataset.r === locked ? 'true' : 'false');
      });
      text.textContent = r.text;
      const list = (r.papers || []).map((id) => pubs[id]).filter(Boolean);
      papers.replaceChildren(...(list.length ? [document.createTextNode('Papers: ')] : []),
        ...list.flatMap((pp, i) => [Object.assign(document.createElement('a'), { href: pp.url, textContent: pp.label, title: pp.title }),
          ...(i < list.length - 1 ? [document.createTextNode(' · ')] : [])]));
      venn.querySelector('.venn-cap').classList.remove('swap'); void venn.offsetWidth; venn.querySelector('.venn-cap').classList.add('swap');
    };
    const stopTour = () => { touched = true; armed = true; clearInterval(tour); tour = null; };
    const pick = (key) => { stopTour(); locked = key; shown = null; show(key); };
    shapes.forEach((el) => {
      el.addEventListener('mouseenter', () => { stopTour(); armed = true; if (el.dataset.r === 'center' && shown === 'center' && core) core.play(); show(el.dataset.r); });
      el.addEventListener('click', () => pick(el.dataset.r));
    });
    svg.addEventListener('mouseleave', () => show(locked));
    items.forEach((el) => {
      el.addEventListener('mouseenter', () => { stopTour(); show(el.dataset.r); });
      el.addEventListener('focus', () => show(el.dataset.r));
      el.addEventListener('click', () => pick(el.dataset.r));
    });
    venn.querySelector('.venn-index').addEventListener('mouseleave', () => show(locked));
    venn.querySelector('.venn-index').addEventListener('focusout', (e) => { if (!venn.contains(e.relatedTarget)) show(locked); });
    show('center');
    // Keep the detail area as tall as its longest text, so hovering never makes the page jump.
    const capEl = venn.querySelector('.venn-cap');
    const fit = () => {
      measuring = true;
      capEl.style.minHeight = '';
      const keep = shown; let tallest = 0;
      Object.keys(regions).forEach((k) => { shown = null; show(k); tallest = Math.max(tallest, capEl.offsetHeight); });
      shown = null; show(keep);
      capEl.style.minHeight = tallest + 'px';
      measuring = false;
    };
    fit();
    let fitTimer; addEventListener('resize', () => { clearTimeout(fitTimer); fitTimer = setTimeout(fit, 150); });
    if (document.fonts) document.fonts.ready.then(fit);
    // A short tour the first time the diagram scrolls into view, so it is clear every part can be explored.
    if (!still && 'IntersectionObserver' in window) {
      const order = ['hci', 'ami', 'lhs', 'hci_ami', 'hci_lhs', 'ami_lhs', 'center'];
      const io = new IntersectionObserver((es) => {
        if (!es[0].isIntersecting) return;
        io.disconnect();
        armed = true;
        if (touched) return;
        let i = 0;
        tour = setInterval(() => { show(order[i]); if (++i === order.length) stopTour(); }, 1300);
      }, { threshold: 0.6 });
      io.observe(svg);
    }
  }

  // Brand mark: rests on People. The first page of a visit plays Venn → Gather → People once;
  // hovering the name plays one full cycle.
  const mark = document.querySelector('.brand .mark');
  if (mark && makeMorph) {
    const brand = mark.closest('.brand');
    const m = makeMorph([...mark.querySelectorAll('.u')]);
    brand.addEventListener('mouseenter', () => m.play());
    brand.addEventListener('focus', () => m.play());
    let seen = false;
    try { seen = sessionStorage.getItem('mark-intro') === '1'; sessionStorage.setItem('mark-intro', '1'); } catch (e) { /* private mode */ }
    if (!seen) { m.setVenn(); setTimeout(() => m.play(true), 350); }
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
    const run = v => {
      if (!wanted(v) || !v.paused) return;
      v.play().catch(err => { if (err && err.name === 'NotAllowedError') { v.controls = true; v.classList.add('paused'); } });
    };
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
          if (v.controls) return;   // the browser's own controls handle taps
          v.classList.toggle('paused', !v.paused);
          v.paused ? v.play().catch(() => {}) : v.pause();
        });
      }
    });
    // Some browsers stop a loop without firing "ended"; nudge any on-screen clip that should be playing.
    setInterval(() => loopers.forEach(run), 2000);
  }
}
