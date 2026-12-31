/* Board Games page: the screen stays fixed; scrolling only decides which game is on it.
   Pictures and title leave and arrive in the same squares as on the homepage. Runs with Reduce Motion on as well, by choice. */
(() => {
  'use strict';
  const OUT = 90, IN = 220;   // ms
  const PHONE = '(orientation: portrait) and (max-width: 1100px), (max-width: 700px)';
  const section = document.querySelector('.bt'), sets = [...section.querySelectorAll('.bt__set')], pattern = document.querySelector('.pattern');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const hash = (x, y, k) => { let h = Math.imul(x + 101, 374761393) ^ Math.imul(y + 57, 668265263) ^ Math.imul(k + 13, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const parts = set => [set.querySelector('.bt__name'), ...set.querySelectorAll('.bt__shot')];

  // t: 0 = nothing there, 1 = all there. The squares reach outside the box, so numbers and hanging letters are covered too
  const cells = (el, s, seed, t) => {
    if (t >= 1) { el.style.clipPath = ''; return; }
    const w = el.offsetWidth, h = el.offsetHeight, cols = Math.ceil(w / s) + 3, rows = Math.ceil(h / s) + 3; let d = '';
    for (let r = -3; r < rows; r++) for (let c = -3; c < cols; c++) if (hash(c, r, seed) < t) d += `M${c * s} ${r * s}h${s + .5}v${s + .5}h${-s - .5}z`;
    el.style.clipPath = `path("${d || 'M0 0z'}")`;
  };

  let on = 0, run = 0;
  const animate = (set, from, to, ms, done) => {
    const id = run, els = parts(set), t0 = performance.now(), s = Math.max(8, document.documentElement.clientWidth / (matchMedia(PHONE).matches ? 23 : 62) / 2);
    const step = now => {
      if (id !== run) return;
      let busy = false;
      els.forEach((el, i) => { const k = clamp((now - t0) / ms); if (k < 1) busy = true; cells(el, s, 7 + i, from + (to - from) * k); });
      if (busy) requestAnimationFrame(step); else done?.();
    };
    step(t0);
  };
  const show = next => {
    if (next === on) return;
    const old = sets.find(s => s.classList.contains('is-on')); on = next; run++;
    const enter = () => {
      sets.forEach(s => s.classList.toggle('is-on', s === sets[next]));
      animate(sets[next], 0, 1, IN);
    };
    if (old && old !== sets[next]) animate(old, 1, 0, OUT, enter); else enter();
  };

  // every picture is fetched and unpacked right after the first screen, so no swipe has to wait for one
  const pics = [...section.querySelectorAll('img')];
  const warm = () => pics.forEach(m => { m.removeAttribute('loading'); m.decode?.().catch(() => {}); });
  if (document.readyState === 'complete') warm(); else addEventListener('load', warm);

  const read = () => {
    const H = innerHeight, run = section.offsetHeight - H, y = clamp(scrollY - section.offsetTop, 0, run);
    window.curtainHeld = y; if (pattern) pattern.style.transform = `translateY(${y}px)`;
    show(Math.round(y / run * (sets.length - 1)));
  };
  addEventListener('scroll', read, { passive: true }); addEventListener('resize', read); read();
})();
