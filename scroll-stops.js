/* Mouse and trackpad: one swipe moves one stop (first section, case study 1, case study 2, footer).
   However hard the swipe, it lands on the next stop, rests there, and only a new swipe moves on.
   Touch screens don't use this; they snap with CSS (home.css). */
(() => {
  'use strict';
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const quick = !!document.querySelector('.bt');   // Board Games: the screen stands still, so there is no journey to watch
  const GLIDE = quick ? 160 : 620, REST = quick ? 160 : 260;   // ms: travel to the next stop, then the shortest stay there
  const SETTLE = 180;              // ms without scrolling before a loose position moves to its nearest stop

  const work = document.querySelector('.px, .bt'), home = document.querySelector('.home');
  const stops = () => {
    const H = innerHeight, top = work.getBoundingClientRect().top + scrollY, max = document.documentElement.scrollHeight - H, end = top + work.offsetHeight;
    const n = work.querySelectorAll('.px__item, .bt__set').length - 1, list = [0, max];
    for (let i = 0; i <= n; i++) list.push(top + (end - H - top) * i / n);
    if (home && home.offsetHeight > H + 40) list.push(top - H);   // short windows: stop at the end of the first section too
    if (max > end + 40) list.push(end);                   // and at the top of a footer taller than the window
    return [...new Set(list.map(v => Math.round(Math.min(max, Math.max(0, v)))))].sort((a, b) => a - b);
  };
  const next = (from, dir) => dir > 0 ? stops().find(v => v > from + 4) : stops().reverse().find(v => v < from - 4);

  let moving = false, freeAt = 0, lastWheel = 0, idle = 0, recent = [];
  const go = y => {
    if (y === undefined || moving) return;
    const from = scrollY, t0 = performance.now(); let over = false; moving = true; clearTimeout(idle);
    const end = () => { if (over) return; over = true; clearTimeout(late); scrollTo({ top: y, behavior: 'instant' }); moving = false; freeAt = performance.now() + REST; };
    const late = setTimeout(end, GLIDE + 200);
    const f = now => {
      if (over) return;
      const t = Math.min(1, Math.max(0, (now - t0) / GLIDE)); if (t >= 1) return end();
      scrollTo({ top: from + (y - from) * (1 - (1 - t) ** 3), behavior: 'instant' }); requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  };

  addEventListener('wheel', e => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;   // pinch zoom, sideways swipes
    if (document.querySelector('.lightbox:not([hidden])')) return;
    e.preventDefault();
    const now = performance.now(), size = Math.abs(e.deltaY) * (e.deltaMode ? 30 : 1), gap = now - lastWheel; lastWheel = now;
    if (gap > 140) recent = [];
    const before = recent.length ? recent.reduce((a, b) => a + b) / recent.length : 0;
    recent.push(size); if (recent.length > 8) recent.shift();
    if (moving || now < freeAt || size < 3) return;
    // the tail of the last swipe only ever gets weaker; a pause, a clear push or a steady mouse wheel means "go on"
    const fresh = gap > 140 || size > before * 1.35 + 4 || (size >= 80 && size >= before);
    if (fresh) go(next(scrollY, Math.sign(e.deltaY)));
  }, { passive: false });

  addEventListener('keydown', e => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('button, input, textarea, select')) return;
    const dir = e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey) ? 1 : e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey) ? -1 : 0;
    if (dir) { e.preventDefault(); go(next(scrollY, dir)); }
  });

  // dragging the scrollbar or resizing can leave it between two stops
  const settle = () => { if (moving) return; const y = stops().reduce((a, b) => Math.abs(b - scrollY) < Math.abs(a - scrollY) ? b : a); if (Math.abs(y - scrollY) > 3) go(y); };
  const later = () => { clearTimeout(idle); if (!moving) idle = setTimeout(settle, SETTLE); };
  addEventListener('scroll', later, { passive: true }); addEventListener('resize', later);
})();
