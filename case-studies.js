/* Homepage case studies on a square grid.
   Stage: a photo with pixel cut-outs around the title. Scrolling dissolves one case study into the next;
   each square passes through its flat average colour on the way, so the picture really pixelates.
   Runs with Reduce Motion on as well, by choice. */
(() => {
  'use strict';
  const COLS = 62, PHONE_COLS = 23;     // squares across the window
  const TEXT_OUT = 180, TEXT_IN = 420;  // ms, title swap
  const TOUCH = 2.7;                    // squares around the cursor that pixelate
  const PHONE = '(orientation: portrait) and (max-width: 1100px), (max-width: 700px)';

  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const hash = (x, y, k = 0) => { let h = Math.imul(x + 101, 374761393) ^ Math.imul(y + 57, 668265263) ^ Math.imul(k + 13, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const phone = () => matchMedia(PHONE).matches;
  const cell = () => document.documentElement.clientWidth / (phone() ? PHONE_COLS : COLS);

  /* ---------- squares that uncover or cover an element ---------- */
  const clipCells = (el, s, seed, t) => {
    if (t >= 1) { el.style.clipPath = ''; return; }
    const w = el.offsetWidth, h = el.offsetHeight, cols = Math.ceil(w / s) + 1, rows = Math.ceil(h / s) + 1;
    let d = '';
    for (let r = -1; r < rows; r++) for (let c = -1; c < cols; c++) {
      if (hash(c, r, seed) * .6 + .4 * clamp(c / cols) >= t) continue;
      d += `M${c * s} ${r * s}h${s + .5}v${s + .5}h${-s - .5}z`;
    }
    el.style.clipPath = `path("${d || 'M0 0z'}")`;
  };
  const running = new Map();
  const play = (els, s, from, to, ms, done) => {
    const key = els[0]; cancelAnimationFrame(running.get(key));
    const t0 = performance.now();
    const step = now => {
      const k = clamp((now - t0) / ms), v = from + (to - from) * k;
      els.forEach((el, i) => clipCells(el, s, 7 + i, k === 1 ? (to ? 1 : 0) : v));
      if (k < 1) running.set(key, requestAnimationFrame(step)); else done?.();
    };
    step(t0);
  };

  const fit = cv => {
    const dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    return { W, H, dpr, s: cell() };
  };

  let beat = 0;

  /* ---------- case studies ---------- */
  const section = $('.px'), stage = $('.px__stage'), cv = $('.px__canvas'), cx = cv.getContext('2d');
  // same order as the case studies in index.html; seed: picks the pattern of the cut-outs
  // place: where the photo sits (w = share of the window); keep: areas of the photo that stay whole;
  // show: share of the photo's height that must fit the band, from: how much of the crop comes off the top
  const setup = [
    { seed: 50, wide: 1, show: .69, from: .80, focus: .50, keep: [[.33, .29, .69, .92]] },
    { seed: 0, wide: .78, show: .87, from: .55, focus: .21, keep: [[0, .22, .59, .88], [.63, .16, .98, .84]] },
    { seed: 12, wide: 1, show: .69, from: .70, focus: .52, keep: [[.30, .36, .90, .95]] }
  ];
  const scenes = $$('.px__item').map((el, i) => ({
    el, i, ...setup[i], head: $('.px__head', el), img: Object.assign(new Image(), { src: el.dataset.src })
  }));
  let g, C, R, p = 0, on = -1, touch = new Map(), pointer = null, dirty = true;

  const rectOf = (el, s) => { const a = stage.getBoundingClientRect(), b = el.getBoundingClientRect(); return [(b.left - a.left) / s, (b.top - a.top) / s, (b.right - a.left) / s, (b.bottom - a.top) / s]; };

  const build = sc => {
    const { W, H, dpr, s } = g, { img } = sc, ph = phone(), k = img.naturalWidth / img.naturalHeight;
    const hr = rectOf(sc.head, s);
    let x, y, w, h;
    const room = H - (hr[3] + (ph ? 1 : 1.6)) * s;   // height left under the title
    // beside the title on wide windows, below it when the window is tall
    if (ph) { w = Math.max(W, Math.min(room * k, W / .42)); h = w / k; x = clamp(W / 2 - sc.focus * w, W - w, 0); }
    else { w = Math.max(Math.min(W * sc.wide, H / sc.show * k), Math.min(room * k, W * 1.25)); h = w / k; x = w < W ? W - w : clamp(W / 2 - .5 * w, W - w, 0); }
    y = H - h > 0 ? H - h : (H - h) * sc.from;
    // full picture, with a mirrored copy to its left that only ever shows as flat squares
    const full = document.createElement('canvas'); full.width = cv.width; full.height = cv.height;
    const f = full.getContext('2d'), inset = 6; f.imageSmoothingQuality = 'high';
    const put = () => f.drawImage(img, inset, inset, img.naturalWidth - 2 * inset, img.naturalHeight - 2 * inset, x * dpr, y * dpr, w * dpr, h * dpr);
    put();
    if (x > 0) { f.save(); f.translate(2 * x * dpr, 0); f.scale(-1, 1); put(); f.restore();
      const a = x * dpr, b = a - 17 * s * dpr, fade = f.createLinearGradient(b, 0, a, 0);   // the loose squares darken as they drift off
      fade.addColorStop(0, '#000c'); fade.addColorStop(1, '#0003'); f.fillStyle = fade; f.fillRect(0, 0, a, full.height); }
    // one pixel per square = its average colour
    const mid = document.createElement('canvas'); mid.width = C * 4; mid.height = R * 4;
    const flat = document.createElement('canvas'); flat.width = C; flat.height = R;
    const m = mid.getContext('2d'), a = flat.getContext('2d'); m.imageSmoothingQuality = a.imageSmoothingQuality = 'high';
    m.drawImage(full, 0, 0, C * s * dpr, R * s * dpr, 0, 0, C * 4, R * 4); a.drawImage(mid, 0, 0, C, R);

    // 0 = cut out, 1 = flat square, 2 = photo
    const kind = new Uint8Array(C * R), loose = new Uint8Array(C * R), S = sc.seed;
    const n = (c, r, q) => .6 * hash(c >> 1, r >> 1, S + q) + .4 * hash(Math.floor(c / 3), Math.floor(r / 2), S + q + 1);
    for (let c = 0; c < C; c++) {
      const u = c / C;
      const step = 1.9 * hash(c >> 1, 0, S + 1) + 2.7 * hash(Math.floor(c / 5), 0, S + 2);
      const top = Math.max(ph ? 0 : Math.round(1.6 + step), Math.round(y / s + step));   // stepped upper edge, wherever the photo starts
      const low = R - Math.round(.4 + 2.6 * hash(c >> 1, 1, S + 3) * hash(Math.floor(c / 4), 1, S + 4) * 2);   // and a stepped lower edge, into the footer
      for (let r = 0; r < R; r++) {
        const X = c + .5, Y = r + .5, px = (X * s - x) / w, py = (Y * s - y) / h;
        const dHead = Math.max(ph ? 0 : X - hr[2] - .6, Y - hr[3] - 1);
        const kept = sc.keep.some(q => px > q[0] && px < q[2] && py > q[1] && py < q[3]);
        const inText = dHead < 0;
        const e = Math.min(dHead - n(c, r, 3) * (ph ? 2.4 : 4.2), r - top + .5, low - r - .5);
        const z = hash(c, r, S + 9);
        let v = 2;
        if (inText) v = 0;
        else if (py < 0 || py > 1) v = 0;
        else if (kept) v = 2;
        else if (e < 0) v = z < .13 && e > -3 ? (z < .07 ? 1 : 2) : 0;                 // stray pieces of photo in the black
        else if (e < 3.5 && z < .20 * (1 - e / 3.5)) v = 0;                              // holes near the edge
        else if (e < 5 && z > .95) v = 1;
        if (px < 0) { const far = -px * w / s; v = v && n(c, r, 7) * .75 + z * .25 > .16 + far / 15 ? 1 : 0; }
        else if (w < W - 1 && px * w / s < 3 && !kept && z < .45) v = v && 1;
        kind[r * C + c] = v;
        if (!inText && !kept && Math.abs(e) < 2.5 && py > 0 && py < 1 && px > 0) loose[r * C + c] = 1;
      }
    }
    Object.assign(sc, { full, flat, kind, loose });
  };

  const ready = () => scenes.every(s => s.img.complete && s.img.naturalWidth);
  const layout = () => {
    g = fit(cv); C = Math.round(g.W / g.s); R = Math.ceil(g.H / g.s - .3);   // a sliver at the bottom joins the last row
    if (ready()) scenes.forEach(build);
    dirty = true;
  };

  const draw = () => {
    if (!scenes[0].kind) return;
    const { s, dpr } = g, at = clamp(Math.ceil(p) - 1, 0, scenes.length - 1), from = at ? scenes[at - 1] : null, to = scenes[at], t = p - at;
    const accent = css('--accent'), W = .3;
    cx.clearRect(0, 0, cv.width, cv.height); cx.imageSmoothingEnabled = false;
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const i = r * C + c, h = hash(c, r, 77);
      const order = .62 * h + .38 * (from ? (c / C * .6 + (1 - r / R) * .4) : 1 - r / R);
      const l = clamp((t * (1 + W) - order) / W);
      let sc = l < .5 ? from : to, v = sc ? sc.kind[i] : 0;
      if (v === 2 && l > 0 && l < 1) v = 1;
      // a few edge squares come and go, slowly
      if (sc?.loose[i] && hash(c, r, 300 + Math.floor((beat + h * 14) / 14)) < .035) v = v ? 0 : 1;
      if (v === 2 && (touch.get(i) || 0) > .3 + h * .4) v = 1;
      if (from && l > .3 && l < .7 && hash(c, r, 78) > .965 && (from.kind[i] || to.kind[i])) v = 3;
      if (!v) continue;
      const x = Math.round(c * s * dpr), y = Math.round(r * s * dpr), w = Math.round((c + 1) * s * dpr) - x, k = (r === R - 1 ? cv.height : Math.round((r + 1) * s * dpr)) - y;
      if (v === 3) { cx.fillStyle = accent; cx.fillRect(x, y, w, k); }
      else if (v === 1) cx.drawImage(sc.flat, c, r, 1, 1, x, y, w, k);
      else { const ww = Math.min(w, cv.width - x), kk = Math.min(k, cv.height - y); cx.drawImage(sc.full, x, y, ww, kk, x, y, ww, kk); }
    }
  };

  /* title: squares cover the old, then uncover the new */
  const parts = sc => [sc.head];
  scenes.forEach(sc => parts(sc).forEach(el => clipCells(el, 12, 7, 0)));
  const show = next => {
    if (next === on) return;
    const old = scenes[on]; on = next;
    scenes.forEach((sc, i) => sc.el.classList.toggle('is-on', i === next));
    const s = Math.max(8, g.s / 3);
    const enter = () => { if (on === next && next >= 0) play(parts(scenes[next]), s, 0, 1, TEXT_IN); };
    if (old) play(parts(old), s, 1, 0, TEXT_OUT, enter); else enter();
  };

  /* ---------- scroll, pointer, clock ---------- */
  const target = () => {
    const b = section.getBoundingClientRect(), H = innerHeight;
    if (b.top > 0) return clamp((H * .84 - b.top) / (H * .72));
    const q = clamp(-b.top / (b.height - H));
    const n = scenes.length - 1, i = Math.min(Math.floor(q * n), n - 1), f = q * n - i;
    return 1 + i + (f < .48 ? .13 * clamp((f - .26) / .22) : 1 - .10 * clamp((.70 - f) / .22));
  };
  const warm = (map, e, el, key) => {
    const b = el.getBoundingClientRect(), s = g.s, x = (e.clientX - b.left) / s, y = (e.clientY - b.top) / s;
    if (x < 0 || y < 0 || e.clientY > b.bottom) return;
    for (let r = Math.floor(y - 3); r <= y + 3; r++) for (let c = Math.floor(x - 3); c <= x + 3; c++) {
      const d = Math.hypot(c + .5 - x, r + .5 - y);
      if (d < TOUCH && c >= 0 && r >= 0) map.set(key(c, r), Math.max(map.get(key(c, r)) || 0, 1.15 - d / TOUCH * .6));
    }
  };
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => { pointer = e; }, { passive: true });

  let last = performance.now(), nextBeat = 0;
  const cool = (map, dt) => { for (const [k, v] of map) v < .03 ? map.delete(k) : map.set(k, v - dt * 1.5); };
  const frame = now => {
    const dt = Math.min(.25, (now - last) / 1000); last = now;
    const goal = target(), stageOn = stage.getBoundingClientRect().top < innerHeight && section.getBoundingClientRect().bottom > 0;
    if (pointer) { if (stageOn) warm(touch, pointer, stage, (c, r) => c < C ? r * C + c : -1); pointer = null; }
    const beatNow = now > nextBeat; if (beatNow) { beat++; nextBeat = now + 110; }
    if (Math.abs(goal - p) > .0008) { p += clamp((goal - p) * (1 - Math.exp(-dt * 9)), -dt * 2.4, dt * 2.4); dirty = true; }
    if (stageOn && (dirty || touch.size || beatNow)) { draw(); dirty = false; }
    cool(touch, dt);
    show(p > .72 ? clamp(Math.round(p) - 1, 0, scenes.length - 1) : -1);
    requestAnimationFrame(frame);
  };

  // keyboard: tabbing to a case study scrolls to it
  scenes.forEach(sc => $('.px__link', sc.el).addEventListener('focus', e => {
    if (!e.target.matches(':focus-visible')) return;
    const top = section.getBoundingClientRect().top + scrollY, run = section.offsetHeight - innerHeight;
    scrollTo(0, top + run * sc.i / (scenes.length - 1));
  }));

  layout(); addEventListener('resize', layout);
  scenes.forEach(sc => sc.img.addEventListener('load', layout));
  document.fonts?.ready.then(layout);
  requestAnimationFrame(frame);
})();
