/* TVS case study: interactions
   - smooth scroll (Lenis)
   - nav: hides on scroll down, returns with a bar on scroll up, phone menu, light / glitter mode
   - sticky chapter rail that follows the current chapter and folds into a rail over wide content
   - film: scrub the walkthrough by hovering (desktop) or swiping (phone) the player
   - looping skeleton wireframes (GSAP timelines) that play while visible
   - "Open" / "Close" cursor pill, image lightbox
   - moment videos play while visible, footer clock & lines, scroll to top
*/
(() => {
  'use strict';

  const gsap = window.gsap;
  const root = document.documentElement;
  const PHONE = '(orientation: portrait) and (max-width: 1100px), (max-width: 700px) and (min-height: 501px), (max-width: 700px) and (pointer: fine), (max-width: 700px) and (pointer: none)';
  const FINE = '(hover: hover) and (pointer: fine)';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isPhone = () => matchMedia(PHONE).matches;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const cssNum = name => parseFloat(getComputedStyle(root).getPropertyValue(name));
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* one design unit in px, read from the CSS so it always matches */
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;width:calc(var(--u) * 1000);height:0';
  document.body.appendChild(probe);
  const unit = () => probe.offsetWidth / 1000;

  /* ---------------- smooth scroll ---------------- */
  let lenis = null;
  if (!reduced && window.Lenis) {
    lenis = new window.Lenis({ autoRaf: true });
  }
  const scrollToY = y => {
    if (lenis) lenis.scrollTo(y);
    else window.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
  };
  $$('[data-scroll-top]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); scrollToY(0); }));

  /* ---------------- colour mode ---------------- */
  const modeListeners = new Set();
  const glitterOn = () => root.dataset.glitter !== 'off';
  const syncModeButtons = () => {
    $('.nav__mode--light')?.setAttribute('aria-pressed', String(!glitterOn()));
    $('.nav__mode--glitter')?.setAttribute('aria-pressed', String(glitterOn()));
    $('meta[name="theme-color"]').setAttribute('content', glitterOn() ? '#000000' : '#ffffff');
  };
  const setMode = on => {
    if (on === glitterOn()) return;
    root.dataset.glitter = on ? 'on' : 'off';
    try { localStorage.setItem('mode', on ? 'glitter' : 'light'); } catch (e) {}
    syncModeButtons();
    modeListeners.forEach(fn => fn(on));
  };
  $('.nav__mode--light')?.addEventListener('click', () => setMode(false));
  $('.nav__mode--glitter')?.addEventListener('click', () => setMode(true));
  syncModeButtons();

  /* ---------------- nav ---------------- */
  (() => {
    const nav = $('.nav');
    const footer = $('footer');
    let last = scrollY, first = true;
    const set = (k, v) => v ? nav.setAttribute(k, '') : nav.removeAttribute(k);
    const update = () => {
      const compact = scrollY >= 8;
      set('data-compact', compact);
      const d = scrollY - last;
      if (compact) {
        if (first) set('data-bar', true);
        else if (Math.abs(d) >= 8) {
          set('data-hidden', d > 0);
          if (d < 0) set('data-bar', true);
          last = scrollY;
        }
      } else {
        set('data-hidden', false); set('data-bar', false); last = scrollY;
      }
      first = false;
      const push = Math.min(0, footer.getBoundingClientRect().top - nav.offsetHeight);
      nav.style.setProperty('--push', `${push}px`);
    };
    update();
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);

    /* phone menu */
    const menu = $('.nav__menu');
    const btn = $('.nav__menuButton');
    const items = $$('.nav__menuItem');
    const open = v => {
      v ? menu.setAttribute('data-open', '') : menu.removeAttribute('data-open');
      btn.setAttribute('aria-expanded', String(v));
      items.forEach(a => a.tabIndex = v ? 0 : -1);
    };
    btn.addEventListener('click', () => open(!menu.hasAttribute('data-open')));
    items.forEach(a => a.addEventListener('click', e => {
      open(false);
      if (a.getAttribute('href') === '#top') { e.preventDefault(); scrollToY(0); }
    }));
    document.addEventListener('pointerdown', e => { if (!menu.contains(e.target)) open(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') open(false); });
    addEventListener('scroll', () => menu.hasAttribute('data-open') && open(false), { passive: true });
  })();

  /* ---------------- chapter rail ---------------- */
  (() => {
    const chapters = $('[data-chapters]');
    const nav = $('.cs__contents');
    if (!nav) return;   // chapter rail removed
    const inner = $('.cs__contentsInner');
    const list = $('ul', nav);
    const sections = $$('section[data-label]', chapters);

    sections.forEach((s, i) => {
      const li = document.createElement('li');
      li.style.setProperty('--i', i);
      li.innerHTML = `<a href="#${s.id}"><span class="cs__line" aria-hidden="true"></span><span class="cs__label trim"></span></a>`;
      $('.cs__label', li).textContent = s.dataset.label;
      $('a', li).addEventListener('click', e => {
        e.preventDefault();
        const r = s.getBoundingClientRect();
        const y = r.top + scrollY;
        const centre = (innerHeight - s.offsetHeight) / 2;
        scrollToY(y - Math.max(unit() * cssNum('--rail-stick'), centre));
        history.replaceState(null, '', `#${s.id}`);
      });
      list.appendChild(li);
    });
    const links = $$('a', list);

    let tops = [], stops = [], trackTop = 0, stopAt = 0, openAt = 0, current = -1, rail = false;
    const measure = () => {
      const y = scrollY;
      tops = sections.map(s => s.getBoundingClientRect().top + y);
      trackTop = nav.parentElement.getBoundingClientRect().top + y;
      stops = sections.map(s => {
        const st = $('[data-contents-stop]', s);
        return st ? st.getBoundingClientRect().top + y : null;
      });
      const lis = $$('li', list);
      const pitch = lis[1].offsetTop - lis[0].offsetTop;
      nav.style.setProperty('--pitch', `${pitch}px`);
      const listH = lis[lis.length - 1].offsetTop + lis[0].offsetHeight;
      stopAt = unit() * (cssNum('--rail-stick') + cssNum('--rail-clear')) + listH;
      openAt = innerHeight * (1 - cssNum('--rail-open'));
    };
    const update = () => {
      if (isPhone()) return;
      const y = scrollY;
      let idx = 0;
      tops.forEach((t, i) => { if (t - y <= openAt) idx = i; });
      if (idx !== current) {
        const before = inner.getBoundingClientRect().top;
        nav.style.marginTop = `${tops[idx] - trackTop}px`;
        const after = inner.getBoundingClientRect().top;
        if (current !== -1 && !reduced) {
          gsap.fromTo(inner, { y: before - after }, { y: 0, duration: cssNum('--rail-time'), ease: 'expo.out', overwrite: true });
        }
        current = idx;
        links.forEach((a, i) => {
          a.classList.toggle('is-here', i === idx);
          i === idx ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current');
        });
      }
      const st = stops[current];
      const isRail = st !== null && st - y <= stopAt;
      if (isRail !== rail) { rail = isRail; nav.classList.toggle('is-rail', rail); }
    };
    const refresh = () => { if (isPhone()) return; measure(); current = -1; update(); };
    refresh();
    addEventListener('scroll', update, { passive: true });
    new ResizeObserver(refresh).observe($('article'));
    addEventListener('load', refresh);
  })();

  /* ---------------- film player ---------------- */
  (() => {
    const film = $('[data-film]');
    if (!film) return;
    const section = film.closest('section');
    const player = $('.film__player', film);
    const video = $('.film__video', film);
    const scrubLine = $('.film__scrub', film);

    // plays only if a video source is given; otherwise the image below it shows
    const src = video.dataset.src;
    const real = !!src;
    let dur = 28, held = false, inView = false, pending = null;

    const play = () => { if (real && inView && !reduced && !held) video.play().catch(() => {}); };
    const seek = t => {
      if (!real) return;
      const v = clamp(t, 0, dur - 0.05);
      if (video.readyState === 0) {
        pending = v;
        if (video.preload !== 'auto') { video.preload = 'auto'; video.load(); }
        return;
      }
      video.seeking ? (pending = v) : (video.currentTime = v);
    };
    const hold = () => { held = true; if (real) video.pause(); };
    const release = () => { held = false; play(); };

    if (real) {
      video.src = src;
      if (video.dataset.poster) video.poster = video.dataset.poster;
      video.addEventListener('loadeddata', () => video.classList.add('is-ready'), { once: true });
      const flush = () => { if (pending !== null) { const t = pending; pending = null; video.currentTime = t; } };
      video.addEventListener('loadedmetadata', () => { if (video.duration) dur = video.duration; flush(); });
      video.addEventListener('seeked', flush);
    }

    new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      if (inView) play(); else if (real) video.pause();
    }).observe(section);

    // hover-scrub the player (desktop) / swipe-scrub (phone)
    let hoverTimer = 0, swipe = null;
    const scrubLinear = e => {
      const r = player.getBoundingClientRect();
      seek(clamp((e.clientX - r.left) / r.width, 0, 1) * dur);
    };
    player.addEventListener('pointerdown', e => {
      if (isPhone() && e.button === 0) swipe = { x: e.clientX, on: false };
    });
    player.addEventListener('pointermove', e => {
      if (!isPhone()) {
        if (e.pointerType !== 'mouse') return;
        hold();
        scrubLine.setAttribute('data-on', '');
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => { scrubLine.removeAttribute('data-on'); release(); }, 1200);
        const r = player.getBoundingClientRect();
        const f = clamp((e.clientX - r.left) / r.width, 0, 1);
        scrubLine.style.transform = `translateX(${f * r.width}px)`;
        seek(f * dur);
        return;
      }
      if (!swipe) return;
      if (!swipe.on && Math.abs(e.clientX - swipe.x) > 6) { swipe.on = true; player.setPointerCapture(e.pointerId); hold(); }
      if (swipe.on) scrubLinear(e);
    });
    const endSwipe = (e, tap) => {
      const s = swipe; swipe = null;
      if (!s) return;
      if (!s.on && tap) { hold(); scrubLinear(e); }
      release();
    };
    player.addEventListener('pointerup', e => endSwipe(e, true));
    player.addEventListener('pointercancel', e => endSwipe(e, false));
    player.addEventListener('pointerleave', e => {
      if (e.pointerType !== 'mouse' || isPhone()) return;
      clearTimeout(hoverTimer); scrubLine.removeAttribute('data-on'); release();
    });
  })();

  /* ---------------- skeleton wireframe scenes ---------------- */
  (() => {
    const EXPO = 'expo.out', INOUT = 'power3.inOut';
    const colours = el => {
      const cs = getComputedStyle(el), g = n => cs.getPropertyValue(n).trim();
      return { s1: g('--s1'), s2: g('--s2'), s3: g('--s3'), s4: g('--s4') };
    };
    const el = (parent, cls, style = {}) => {
      const d = document.createElement('div');
      d.className = cls.split(' ').map(c => `sk-${c}`).join(' ');
      for (const [k, v] of Object.entries(style)) d.style[k] = typeof v === 'number' && k !== 'opacity' ? `${v}px` : String(v);
      parent.appendChild(d);
      return d;
    };
    const chrome = win => {
      const side = el(win, 'side');
      el(side, 'dot', { left: 26, top: 24, width: 20, height: 20, background: 'var(--s3)' });
      el(side, 'bar', { left: 56, top: 30, width: 64 });
      [72, 96, 64, 88, 80, 58].forEach((w, i) => {
        const y = 92 + 38 * i;
        if (i === 0) el(side, 'fill', { left: 14, top: y - 13, width: 172, height: 34 });
        el(side, 'fill', { left: 28, top: y - 3, width: 14, height: 14, borderRadius: 4, background: i === 0 ? 'var(--s2)' : 'var(--s1)' });
        el(side, 'bar', { left: 54, top: y, width: w, background: i === 0 ? 'var(--s3)' : 'var(--s2)' });
      });
      const head = el(win, 'head');
      el(head, 'box', { left: 32, top: 18, width: 220, height: 28, borderRadius: 14 });
      el(head, 'bar', { left: 50, top: 28, width: 70, background: 'var(--s1)' });
      el(head, 'dot', { right: 32, top: 18, width: 28, height: 28, background: 'var(--s2)' });
    };
    const pointer = stage => {
      const c = el(stage, 'cursor');
      c.innerHTML = '<svg viewBox="0 0 26 26" width="26" height="26"><path d="M4 3 L4 21 L8.6 16.6 L11.8 23.4 L14.6 22.2 L11.5 15.4 L18 15.4 Z" fill="var(--s5)" stroke="var(--card)" stroke-width="1.3" stroke-linejoin="round"/></svg>';
      return c;
    };
    const at = (x, y) => ({ x: 60 + x - 4, y: 60 + y - 3 });
    const click = (tl, cur, t, target) => {
      tl.to(cur, { scale: .82, duration: .08, ease: 'power2.out' }, t).to(cur, { scale: 1, duration: .25, ease: EXPO }, t + .08);
      if (target) tl.to(target, { scale: .96, duration: .08 }, t).to(target, { scale: 1, duration: .3, ease: EXPO }, t + .08);
    };

    const SCENES = {
      modals(stage) {
        const c = colours(stage);
        const win = el(stage, 'win');
        const scrim = el(win, 'scrim');
        chrome(win);
        el(win, 'bar h', { left: 232, top: 98, width: 260 });
        el(win, 'bar', { left: 232, top: 128, width: 380 });
        const cards = [0, 1, 2].map(i => {
          const b = el(win, 'box', { left: 232 + 279 * i, top: 168, width: 258, height: 150 });
          el(b, 'fill', { left: 20, top: 20, width: 32, height: 32 });
          el(b, 'bar', { left: 20, top: 74, width: [150, 120, 170][i], background: 'var(--s3)' });
          el(b, 'bar', { left: 20, top: 94, width: [110, 140, 96][i] });
          el(b, 'bar', { left: 20, top: 120, width: 180, background: 'var(--s1)' });
          return b;
        });
        const table = el(win, 'box', { left: 232, top: 346, width: 816, height: 300 });
        [220, 180, 260, 200].forEach((w, i) => {
          const y = 26 + 68 * i;
          el(table, 'dot', { left: 24, top: y, width: 28, height: 28, background: 'var(--s1)' });
          el(table, 'bar', { left: 68, top: y + 3, width: w });
          el(table, 'bar', { left: 68, top: y + 18, width: w + 110, background: 'var(--s1)' });
          el(table, 'box', { right: 24, top: y + 2, width: 64, height: 24, borderRadius: 12 });
        });
        const m1 = el(win, 'modal', { left: 330, top: 160, width: 420, height: 352 });
        const slides = el(m1, 'abs', { left: 0, top: 0, width: 1260, height: 300 });
        [[150, 70, 240], [250, 96, 200], [190, 60, 260]].forEach(([cx, size, w], i) => {
          const s = el(slides, 'abs', { left: 420 * i, top: 0, width: 420, height: 300 });
          const pic = el(s, 'abs', { left: 0, top: 0, width: 420, height: 176, background: 'var(--s1)' });
          el(pic, 'dot', { left: cx - size / 2, top: 88 - size / 2, width: size, height: size });
          el(pic, 'bar', { left: cx + size / 2 + 18, top: 84, width: 70 });
          el(s, 'bar h', { left: 32, top: 206, width: w });
          el(s, 'bar', { left: 32, top: 238, width: 340 });
          el(s, 'bar', { left: 32, top: 256, width: 290 });
        });
        el(m1, 'x', { left: 390, top: 16 });
        const dots = [0, 1, 2].map(i => el(m1, 'dot', { left: 32 + 14 * i, top: 308, width: 7, height: 7, background: i === 0 ? 'var(--s4)' : 'var(--s2)' }));
        const next = el(m1, 'btn', { left: 276, top: 293, width: 112, height: 36 });
        el(next, 'btnBar');
        const m2 = el(win, 'modal', { left: 280, top: 210, width: 520, height: 260 });
        const art = el(m2, 'abs', { left: 0, top: 0, width: 200, height: 260, background: 'var(--s1)' });
        el(art, 'dot', { left: 60, top: 90, width: 80, height: 80 });
        el(m2, 'bar h', { left: 232, top: 52, width: 200 });
        el(m2, 'bar', { left: 232, top: 84, width: 250 });
        el(m2, 'bar', { left: 232, top: 102, width: 210 });
        el(m2, 'x', { left: 488, top: 18 });
        el(el(m2, 'btn', { left: 232, top: 192, width: 140, height: 36 }), 'btnBar');

        const cur = pointer(stage);
        const home = at(930, 600), card = at(650, 250), nextBtn = at(662, 471), close = at(775, 235);
        gsap.set(cur, home);
        gsap.set([m1, m2], { scale: .96 });
        const tl = gsap.timeline({ repeat: -1, paused: true });
        tl.to(cur, { ...card, duration: .9, ease: INOUT }, .2)
          .to(cards[1], { borderColor: c.s2, duration: .3 }, .9)
          .to(scrim, { opacity: 1, duration: .5, ease: EXPO }, 1.15)
          .to(m1, { opacity: 1, scale: 1, duration: .5, ease: EXPO }, 1.15)
          .to(cur, { ...nextBtn, duration: .6, ease: INOUT }, 1.7);
        [2.45, 3.15].forEach((t, i) => {
          click(tl, cur, t, next);
          tl.to(slides, { x: -420 * (i + 1), duration: .55, ease: EXPO }, t + .05)
            .to(dots[i], { backgroundColor: c.s2, duration: .3 }, t + .05)
            .to(dots[i + 1], { backgroundColor: c.s4, duration: .3 }, t + .05);
        });
        click(tl, cur, 3.85, next);
        tl.to(m1, { opacity: 0, scale: .98, duration: .35, ease: 'power2.out' }, 3.9)
          .to(scrim, { opacity: 0, duration: .4, ease: 'power2.out' }, 3.9)
          .set(slides, { x: 0 }, 4.3)
          .set(dots[0], { backgroundColor: c.s4 }, 4.3)
          .set(dots[2], { backgroundColor: c.s2 }, 4.3)
          .to(cur, { ...card, duration: .7, ease: INOUT }, 4.1)
          .to(scrim, { opacity: 1, duration: .5, ease: EXPO }, 4.55)
          .to(m2, { opacity: 1, scale: 1, duration: .5, ease: EXPO }, 4.55)
          .to(cur, { ...close, duration: .6, ease: INOUT }, 5.15);
        click(tl, cur, 5.9);
        tl.to(m2, { opacity: 0, scale: .98, duration: .35, ease: 'power2.out' }, 5.95)
          .to(scrim, { opacity: 0, duration: .4, ease: 'power2.out' }, 5.95)
          .set([m1, m2], { scale: .96 }, 6.35)
          .to(cards[1], { borderColor: c.s1, duration: .3 }, 6.3)
          .to(cur, { ...home, duration: .9, ease: INOUT }, 6.3)
          .to({}, { duration: .2 });
        return { tl, still: 2 };
      },

      // A website lead form: "book a test ride" next to a product image.
      // The pointer fills it in, submits, then waits for a callback that takes ages.
      checklist(stage) {
        const c = colours(stage);
        const win = el(stage, 'win');
        chrome(win);
        // product hero on the left
        const hero = el(win, 'fill', { left: 232, top: 98, width: 430, height: 300, borderRadius: 12 });
        // a scooter, side on, facing right: small wheels, rear body with seat, low floorboard, front apron and handlebar
        const wheel = { background: 'rgba(0,0,0,0)', border: '7px solid var(--s3)' };
        el(hero, 'dot', { left: 86, top: 196, width: 70, height: 70, ...wheel });
        el(hero, 'dot', { left: 282, top: 196, width: 70, height: 70, ...wheel });
        el(hero, 'fill', { left: 80, top: 150, width: 150, height: 72, borderRadius: '46px 70px 18px 26px', background: 'var(--s2)' });
        el(hero, 'fill', { left: 96, top: 132, width: 118, height: 20, borderRadius: 10, background: 'var(--s3)' });
        el(hero, 'fill', { left: 214, top: 204, width: 86, height: 18, borderRadius: 6, background: 'var(--s2)' });
        el(hero, 'fill', { left: 286, top: 100, width: 40, height: 124, borderRadius: '22px 22px 12px 12px', background: 'var(--s2)', transform: 'rotate(14deg)' });
        el(hero, 'fill', { left: 268, top: 86, width: 78, height: 10, borderRadius: 5, background: 'var(--s3)' });
        el(hero, 'dot', { left: 326, top: 112, width: 16, height: 16, background: 'var(--s4)' });
        el(win, 'bar h', { left: 232, top: 424, width: 280 });
        el(win, 'bar', { left: 232, top: 456, width: 380 });
        el(win, 'bar', { left: 232, top: 476, width: 320 });
        [0, 1, 2].forEach(i => {
          el(win, 'dot', { left: 232 + 150 * i, top: 520, width: 14, height: 14, background: 'var(--s2)' });
          el(win, 'bar', { left: 256 + 150 * i, top: 523, width: 90, background: 'var(--s1)' });
        });
        // the form card
        const card = el(win, 'box', { left: 700, top: 98, width: 348, height: 548, background: 'var(--s0)' });
        el(card, 'bar h', { left: 24, top: 28, width: 190 });
        el(card, 'bar', { left: 24, top: 56, width: 250, background: 'var(--s1)' });
        const fields = [[150, 0], [120, 0], [170, 0], [100, 1], [130, 1]].map(([w, drop], i) => {
          const y = 88 + 62 * i;
          el(card, 'bar', { left: 24, top: y, width: [60, 90, 70, 50, 70][i], height: 6, borderRadius: 3, background: 'var(--s3)' });
          const box = el(card, 'box', { left: 24, top: y + 14, width: 300, height: 38, borderRadius: 8, background: 'var(--s1)', borderColor: 'var(--s2)' });
          const val = el(box, 'bar', { left: 14, top: 14, width: w, background: 'var(--s4)' });
          gsap.set(val, { scaleX: 0, transformOrigin: 'left center' });
          if (drop) {
            const chev = el(box, 'abs', { left: 270, top: 11, width: 16, height: 16 });
            chev.innerHTML = '<svg viewBox="0 0 16 16" width="16" height="16"><path d="M3 6 L8 11 L13 6" fill="none" stroke="var(--s2)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
          }
          return { box, val, y: y + 14 };
        });
        const tick = el(card, 'fill', { left: 24, top: 410, width: 18, height: 18, borderRadius: 4, background: 'rgba(0,0,0,0)', border: '1.5px solid var(--s3)' });
        el(card, 'bar', { left: 54, top: 411, width: 230, height: 6, borderRadius: 3, background: 'var(--s2)' });
        el(card, 'bar', { left: 54, top: 423, width: 160, height: 6, borderRadius: 3, background: 'var(--s2)' });
        const submit = el(card, 'fill', { left: 24, top: 452, width: 300, height: 48, background: 'var(--s4)' });
        el(submit, 'bar', { left: 105, top: 20, width: 90, height: 8, borderRadius: 4, background: 'var(--s0)' });
        // dropdown menu for the city / model fields
        const menu = el(card, 'box', { left: 24, top: 0, width: 300, height: 132, borderRadius: 8, background: 'var(--s-modal)', opacity: 0, zIndex: 5 });
        const pick = el(menu, 'fill', { left: 6, top: 48, width: 288, height: 36, borderRadius: 6 });
        [0, 1, 2].forEach(i => el(menu, 'bar', { left: 18, top: 20 + 44 * i, width: [130, 110, 150][i], background: 'var(--s2)' }));
        // after submit: thank-you state, then a long wait for the callback
        const done = el(card, 'abs', { left: 0, top: 0, width: 346, height: 546, opacity: 0, background: 'var(--s0)', borderRadius: 12, zIndex: 6 });
        const ring = el(done, 'ring', { left: 153, top: 150, width: 40, height: 40 });
        ring.innerHTML = '<svg width="22" height="22" viewBox="0 0 14 14" style="top:8px;left:8px"><path d="M3 7.4 L5.9 10 L11 4.4"/></svg>';
        const check = ring.querySelector('path');
        el(done, 'bar h', { left: 73, top: 220, width: 200 });
        el(done, 'bar', { left: 63, top: 252, width: 220, background: 'var(--s1)' });
        const clock = el(done, 'dot', { left: 153, top: 320, width: 40, height: 40, background: 'rgba(0,0,0,0)', border: '2px solid var(--s2)' });
        const hand = el(clock, 'abs', { left: 17, top: 6, width: 2, height: 13, borderRadius: 1, background: 'var(--s3)' });
        gsap.set(hand, { transformOrigin: '50% 100%' });
        const wait = el(done, 'bar', { left: 103, top: 382, width: 140, background: 'var(--s1)' });

        const cur = pointer(stage);
        const home = at(560, 600);
        gsap.set(cur, home);
        const toField = i => at(700 + 24 + 150, 98 + fields[i].y + 20);
        const tl = gsap.timeline({ repeat: -1, paused: true });
        let t = .3;
        fields.forEach((f, i) => {
          tl.to(cur, { ...toField(i), duration: .55, ease: INOUT }, t);
          click(tl, cur, t + .6);
          tl.to(f.box, { borderColor: c.s4, duration: .2 }, t + .62);
          if (i < 3) {
            tl.to(f.val, { scaleX: 1, duration: .6, ease: 'steps(8)' }, t + .75);
            t += 1.5;
          } else {
            tl.set(menu, { top: f.y + 46 }, t + .6)
              .fromTo(menu, { opacity: 0, y: -6 }, { opacity: 1, y: 0, duration: .3, ease: EXPO, immediateRender: false }, t + .65)
              .to(cur, { ...at(700 + 24 + 120, 98 + f.y + 46 + 66), duration: .4, ease: INOUT }, t + 1);
            click(tl, cur, t + 1.45);
            tl.to(menu, { opacity: 0, duration: .2 }, t + 1.6)
              .set(f.val, { scaleX: 1 }, t + 1.6);
            t += 2.1;
          }
          tl.to(f.box, { borderColor: c.s2, duration: .3 }, t - .2);
        });
        tl.to(cur, { ...at(700 + 33, 98 + 419), duration: .5, ease: INOUT }, t);
        click(tl, cur, t + .55, tick);
        tl.to(tick, { backgroundColor: c.s4, borderColor: c.s4, duration: .2 }, t + .6);
        t += .9;
        tl.to(cur, { ...at(700 + 174, 98 + 476), duration: .5, ease: INOUT }, t);
        click(tl, cur, t + .55, submit);
        t += .8;
        tl.to(done, { opacity: 1, duration: .4 }, t)
          .to(ring, { backgroundColor: c.s4, borderColor: c.s4, duration: .3 }, t + .2)
          .to(check, { strokeDashoffset: 0, duration: .4, ease: 'power2.out' }, t + .35)
          .to(cur, { ...home, duration: .8, ease: INOUT }, t + .2)
          // and now... wait for the call
          .to(hand, { rotation: 720, duration: 3, ease: 'none' }, t + .8)
          .fromTo(wait, { opacity: 1 }, { opacity: .3, duration: .5, yoyo: true, repeat: 5, ease: 'sine.inOut', immediateRender: false }, t + .8);
        t += 4.2;
        // reset
        tl.to(done, { opacity: 0, duration: .4 }, t)
          .set(ring, { backgroundColor: 'rgba(0,0,0,0)', borderColor: c.s2 }, t + .4)
          .set(tick, { backgroundColor: 'rgba(0,0,0,0)', borderColor: c.s3 }, t + .4)
          .set(check, { strokeDashoffset: 16 }, t + .4)
          .set(hand, { rotation: 0 }, t + .4)
          .set(fields.map(f => f.val), { scaleX: 0 }, t + .4)
          .to({}, { duration: .6 });
        return { tl, still: t - .5 };
      },

      // An FAQ page: search, topic chips and a long accordion list.
      // The pointer searches, scrolls and opens questions that don't quite answer it.
      walkthrough(stage) {
        const c = colours(stage);
        const win = el(stage, 'win');
        chrome(win);
        el(win, 'bar h', { left: 232, top: 98, width: 240 });
        el(win, 'bar', { left: 232, top: 128, width: 360 });
        const search = el(win, 'box', { left: 232, top: 160, width: 816, height: 46, borderRadius: 23 });
        el(search, 'dot', { left: 20, top: 15, width: 14, height: 14, background: 'rgba(0,0,0,0)', border: '2px solid var(--s2)' });
        const hint = el(search, 'bar', { left: 48, top: 19, width: 220, background: 'var(--s1)' });
        const typed = el(search, 'bar', { left: 48, top: 19, width: 190, background: 'var(--s3)' });
        gsap.set(typed, { scaleX: 0, transformOrigin: 'left center' });
        const chips = [92, 74, 110, 86, 98].map((w, i, a) => {
          const x = 232 + a.slice(0, i).reduce((n, v) => n + v + 12, 0);
          const chip = el(win, 'fill', { left: x, top: 222, width: w, height: 32, borderRadius: 16, background: i === 0 ? 'var(--s3)' : 'var(--s1)' });
          el(chip, 'bar', { left: 18, top: 12, width: w - 36, height: 6, borderRadius: 3, background: i === 0 ? 'var(--s-ink)' : 'var(--s2)' });
          return chip;
        });
        const view = el(win, 'abs', { left: 232, top: 272, width: 816, height: 408, overflow: 'hidden' });
        const list = el(view, 'abs', { left: 0, top: 0, width: 816, height: 1200 });
        const ROW = 60, OPEN = 96;
        const rows = [300, 360, 260, 340, 290, 380, 250, 320, 300, 270, 350].map((w, i) => {
          const r = el(list, 'abs', { left: 0, top: ROW * i, width: 816, height: ROW });
          el(r, 'abs', { left: 0, top: ROW - 1, width: 816, height: 1, background: 'var(--s1)' });
          const q = el(r, 'bar', { left: 4, top: 26, width: w });
          const chev = el(r, 'abs', { left: 784, top: 22, width: 16, height: 16 });
          chev.innerHTML = '<svg viewBox="0 0 16 16" width="16" height="16"><path d="M3 6 L8 11 L13 6" fill="none" stroke="var(--s2)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
          const ans = el(list, 'abs', { left: 0, top: ROW * i + ROW - 8, width: 816, height: OPEN, opacity: 0 });
          [640, 700, 420].forEach((aw, j) => el(ans, 'bar', { left: 4, top: 10 + 22 * j, width: aw - (i % 3) * 40, background: 'var(--s1)' }));
          return { r, q, chev, ans };
        });
        // open row i: answer fades in, rows below slide down
        const open = (tl, i, t) => {
          tl.to(rows[i].chev, { rotation: 180, duration: .4, ease: EXPO }, t)
            .to(rows[i].q, { backgroundColor: c.s4, duration: .3 }, t)
            .to(rows.slice(i + 1).flatMap(r => [r.r, r.ans]), { y: OPEN, duration: .55, ease: EXPO }, t)
            .to(rows[i].ans, { opacity: 1, duration: .4 }, t + .15);
        };
        const close = (tl, i, t) => {
          tl.to(rows[i].chev, { rotation: 0, duration: .4, ease: EXPO }, t)
            .to(rows[i].q, { backgroundColor: c.s2, duration: .3 }, t)
            .to(rows[i].ans, { opacity: 0, duration: .2 }, t)
            .to(rows.slice(i + 1).flatMap(r => [r.r, r.ans]), { y: 0, duration: .5, ease: EXPO }, t + .05);
        };
        // pointer position over row i (window coordinates), given the list scroll
        const overRow = (i, scroll) => at(232 + 120, 272 + ROW * i + 28 - scroll);
        const cur = pointer(stage);
        const home = at(820, 560);
        gsap.set(cur, home);
        const tl = gsap.timeline({ repeat: -1, paused: true });
        // search, nothing useful
        tl.to(cur, { ...at(420, 183), duration: .7, ease: INOUT }, .3);
        click(tl, cur, 1.05, search);
        tl.to(hint, { opacity: 0, duration: .15 }, 1.15)
          .to(typed, { scaleX: 1, duration: .7, ease: 'steps(9)' }, 1.2)
          // try a topic chip
          .to(cur, { ...at(232 + 92 + 12 + 40, 238), duration: .6, ease: INOUT }, 2.2);
        click(tl, cur, 2.85, chips[1]);
        tl.to(chips[0], { backgroundColor: c.s1, duration: .25 }, 2.9)
          .to(chips[1], { backgroundColor: c.s3, duration: .25 }, 2.9)
          // open the 2nd question: not it
          .to(cur, { ...overRow(1, 0), duration: .6, ease: INOUT }, 3.4);
        click(tl, cur, 4.05, rows[1].r);
        open(tl, 1, 4.1);
        close(tl, 1, 5.6);
        // scroll down the long list
        tl.to(list, { y: -ROW * 4, duration: 1, ease: INOUT }, 6.1)
          .to(cur, { ...overRow(6, ROW * 4), duration: .6, ease: INOUT }, 6.6);
        click(tl, cur, 7.3, rows[6].r);
        open(tl, 6, 7.35);
        close(tl, 6, 8.9);
        // keep scrolling, still nothing
        tl.to(list, { y: -ROW * 6, duration: .9, ease: INOUT }, 9.4)
          .to(cur, { ...home, duration: .9, ease: INOUT }, 10.2)
          // reset
          .to(list, { y: 0, duration: .8, ease: INOUT }, 10.6)
          .to(typed, { scaleX: 0, duration: .3 }, 10.7)
          .to(hint, { opacity: 1, duration: .3 }, 10.9)
          .to(chips[1], { backgroundColor: c.s1, duration: .3 }, 10.7)
          .to(chips[0], { backgroundColor: c.s3, duration: .3 }, 10.7)
          .to({}, { duration: .4 });
        return { tl, still: 4.9 };
      },
    };

    $$('.sk[data-scene]').forEach(slot => {
      const stage = $('.sk__stage', slot);
      let scene = null, visible = false;
      const build = () => {
        if (scene) { scene.tl.kill(); stage.replaceChildren(); }
        scene = SCENES[slot.dataset.scene](stage);
        if (reduced) scene.tl.seek(scene.still);
        else if (visible) scene.tl.play();
      };
      const fit = () => gsap.set(stage, { scale: slot.clientWidth / 1200 });
      build(); fit();
      new ResizeObserver(fit).observe(slot);
      new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (reduced) return;
        visible ? scene.tl.play() : scene.tl.pause();
      }).observe(slot);
      modeListeners.add(build);   // colours are read when the scene is built
    });
  })();

  /* ---------------- cursor pill ---------------- */
  (() => {
    if (!matchMedia(FINE).matches) return;
    const cursor = $('.cursor'), shape = $('.cursor__shape'), box = $('.cursor__box'), text = $('.cursor__text');
    const num = n => cssNum(n);
    const dur = n => reduced ? 0 : num(n);
    const back = () => `back.out(${num('--cursor-overshoot')})`;
    const lean = v => gsap.to(shape, { '--lean': v, duration: dur('--cursor-grow'), ease: back(), overwrite: 'auto' });
    let lastX = 0, lastT = 0, active = null, label = '', px = -100, py = -100, toX = null, toY = null, leanTimer = 0, closeTimer = 0, tracking = false;
    gsap.set(box, { scale: 0 }); gsap.set(shape, { '--lean': 0 });
    const quick = (prop, d) => d > 0 ? gsap.quickTo(cursor, prop, { duration: d, ease: 'power3.out' }) : v => gsap.set(cursor, { [prop]: v });

    const target = node => {
      const t = node?.closest?.('[data-cursor]') ?? null;
      if (t) {
        clearTimeout(closeTimer);
        const txt = t.dataset.cursor ?? '';
        if (t === active && txt === label) return;
        const grow = dur('--cursor-grow'), morph = dur('--cursor-morph');
        if (active) {
          if (txt !== label) { text.textContent = txt; gsap.to(box, { width: text.offsetWidth, height: text.offsetHeight, duration: morph, ease: back(), overwrite: 'auto' }); }
        } else {
          text.textContent = txt;
          gsap.killTweensOf([box, text, shape]);
          if (gsap.getProperty(box, 'scale') < .01) {
            gsap.set(cursor, { x: px, y: py });
            toX = quick('x', dur('--cursor-follow')); toY = quick('y', dur('--cursor-follow'));
            const s = parseFloat(getComputedStyle(text).fontSize) * (6.4 / 14);
            gsap.set(box, { width: s, height: s, scale: 0 }); gsap.set(shape, { '--lean': 0 }); gsap.set(text, { opacity: 0 });
          }
          gsap.timeline()
            .to(box, { scale: 1, duration: grow, ease: 'expo.out' })
            .to(box, { width: text.offsetWidth, height: text.offsetHeight, duration: morph, ease: back() }, .4 * grow)
            .to(text, { opacity: 1, duration: .6 * morph, ease: 'power2.out' }, .6 * grow);
        }
        active = t; label = txt;
      } else if (active) {
        clearTimeout(closeTimer);
        closeTimer = setTimeout(() => {
          if (!active) return;
          active = null; label = '';
          const d = dur('--cursor-close');
          gsap.killTweensOf([box, text, shape]);
          gsap.timeline()
            .to(text, { opacity: 0, duration: .6 * d, ease: 'power2.out' }, 0)
            .to(box, { scale: 0, duration: d, ease: 'power2.out' }, 0)
            .to(shape, { '--lean': 0, duration: d, ease: 'power3.out' }, 0);
        }, 80);
      }
    };
    document.addEventListener('pointermove', e => {
      px = e.clientX; py = e.clientY;
      if (!tracking) { tracking = true; target(e.target); }
      toX?.(px); toY?.(py);
      const t = performance.now();
      if (active && !reduced && lastT) {
        const v = (px - lastX) / Math.max(1, t - lastT), max = num('--cursor-skew');
        lean(gsap.utils.clamp(-max, max, v * max * num('--cursor-lean-pull')));
        clearTimeout(leanTimer); leanTimer = setTimeout(() => lean(0), 90);
      }
      lastX = px; lastT = t;
    }, { passive: true });
    document.addEventListener('pointerover', e => tracking && target(e.target));
    const recheck = () => tracking && target(document.elementFromPoint(px, py));
    addEventListener('scroll', recheck, { passive: true });
    addEventListener('cursor-recheck', recheck);
    const leave = () => { tracking = false; target(null); };
    document.addEventListener('pointerout', e => { if (!e.relatedTarget) leave(); });
    addEventListener('blur', leave);
    document.addEventListener('visibilitychange', () => document.hidden && leave());
  })();

  /* ---------------- lightbox ---------------- */
  (() => {
    const box = $('.lightbox'), frame = $('.lightbox__frame'), close = $('.lightbox__close');
    let opener = null, open = false, closing = false, viaHistory = false;
    const d = reduced ? 0 : .5;
    const hide = () => {
      if (!open || closing) return;
      closing = true;
      gsap.to(box, {
        opacity: 0, duration: d, ease: 'expo.out', onComplete: () => {
          box.hidden = true; frame.replaceChildren(); open = false; closing = false;
          lenis?.start();
          opener?.focus({ preventScroll: true });
          requestAnimationFrame(() => dispatchEvent(new Event('cursor-recheck')));
        },
      });
    };
    const shut = () => { if (viaHistory) { viaHistory = false; history.back(); } else hide(); };
    document.addEventListener('click', e => {
      const btn = e.target.closest('[data-open-image]');
      if (!btn) return;
      opener = btn;
      const src = btn.dataset.openImage;
      let media;
      if (src) {
        media = new Image(); media.src = src; media.alt = btn.dataset.openAlt ?? '';
      } else {
        const orig = btn.parentElement.querySelector('img, .ph');
        media = orig.cloneNode(true);
        if (media.classList.contains('ph')) {
          const r = orig.getBoundingClientRect();
          media.classList.remove('ph--fill');
          media.style.aspectRatio = `${r.width} / ${r.height}`;
        }
      }
      frame.replaceChildren(media);
      box.setAttribute('aria-label', btn.dataset.openAlt || 'Image');
      box.hidden = false; open = true;
      lenis?.stop();
      close.focus({ preventScroll: true });
      gsap.fromTo(box, { opacity: 0 }, { opacity: 1, duration: d, ease: 'expo.out' });
      gsap.fromTo(frame, { scale: .96 }, { scale: 1, duration: d, ease: 'expo.out' });
      history.pushState({ modal: true }, ''); viaHistory = true;
      dispatchEvent(new Event('cursor-recheck'));
    });
    box.addEventListener('click', shut);
    addEventListener('popstate', () => { if (open) { viaHistory = false; hide(); } });
    document.addEventListener('keydown', e => {
      if (!open) return;
      if (e.key === 'Escape') shut();
      if (e.key === 'Tab') { e.preventDefault(); close.focus(); }
    });
  })();

  /* ---------------- moment videos ---------------- */
  $$('.moment__video').forEach(v => {
    if (!v.dataset.src) return;
    v.src = v.dataset.src;
    if (v.dataset.poster) v.poster = v.dataset.poster;
    v.addEventListener('loadeddata', () => v.classList.add('is-ready'), { once: true });
    if (reduced) { v.preload = 'metadata'; return; }
    new IntersectionObserver(([e]) => e.isIntersecting ? v.play().catch(() => {}) : v.pause()).observe(v);
  });

  /* ---------------- scroll to top ---------------- */
  (() => {
    const btn = $('.to-top');
    const update = () => {
      const on = scrollY > innerHeight;
      on ? btn.setAttribute('data-shown', '') : btn.removeAttribute('data-shown');
      btn.tabIndex = on ? 0 : -1;
    };
    update();
    addEventListener('scroll', update, { passive: true });
    btn.addEventListener('click', () => scrollToY(0));
  })();

  /* ---------------- footer ---------------- */
  (() => {
    const footer = $('footer');
    // live clock
    const clock = $('[data-clock]', footer);
    if (clock) {
      const fmt = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: clock.dataset.tz || undefined });
      const tick = () => {
        const parts = fmt.formatToParts(new Date());
        const get = t => parts.find(p => p.type === t)?.value ?? '';
        clock.textContent = `local time ${get('hour')} : ${get('minute')} ${get('dayPeriod').toUpperCase()}`;
      };
      tick(); setInterval(tick, 15000);
    }
    // rotating "made with" lines
    const lines = $$('.footer__swap [data-line]', footer);
    if (lines.length) {
      let i = 0;
      lines[0].classList.add('is-on');
      if (!reduced && lines.length > 1) setInterval(() => {
        const a = lines[i]; i = (i + 1) % lines.length; const b = lines[i];
        gsap.to(a, { yPercent: -60, opacity: 0, duration: .35, ease: 'power2.in', onComplete: () => { a.classList.remove('is-on'); gsap.set(a, { yPercent: 0, opacity: 1 }); } });
        b.classList.add('is-on');
        gsap.fromTo(b, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .5, ease: 'expo.out', delay: .3 });
      }, 2800);
    }
    // square marker that follows the hovered link
    const marker = $('.footer__marker', footer);
    let shown = false;
    $$('.footer__item', footer).forEach(a => {
      a.addEventListener('pointerenter', () => {
        const f = footer.getBoundingClientRect(), r = a.getBoundingClientRect();
        marker.style.fontSize = getComputedStyle(a).fontSize;
        const pos = { x: r.left - f.left, y: r.top - f.top + r.height / 2 };
        shown ? gsap.to(marker, { ...pos, duration: reduced ? 0 : .4, ease: 'expo.out' }) : gsap.set(marker, pos);
        shown = true; marker.classList.add('is-on');
      });
    });
    $$('[data-link-group]', footer).forEach(g => g.addEventListener('pointerleave', () => { shown = false; marker.classList.remove('is-on'); }));
  })();

  /* ---------------- background glow: lights up the folds around the cursor ---------------- */
  (() => {
    const glow = $('.glow');
    if (!glow) return;
    const follow = reduced ? 1 : .14;   // reduced motion: lights up in place, no trailing
    let x = 0, y = 0, tx = 0, ty = 0, on = false, raf = 0;
    const draw = () => {
      glow.style.setProperty('--gx', `${x}px`); glow.style.setProperty('--gy', `${y}px`);
      glow.style.setProperty('--scroll', `${scrollY}px`);
    };
    const tick = () => {
      x += (tx - x) * follow; y += (ty - y) * follow;
      draw();
      raf = Math.abs(tx - x) + Math.abs(ty - y) > .5 ? requestAnimationFrame(tick) : 0;
    };
    const show = v => { if (v !== on) { on = v; glow.classList.toggle('is-on', v); } };
    document.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      tx = e.clientX; ty = e.clientY;
      if (!on) { x = tx; y = ty; show(true); }
      if (!raf) raf = requestAnimationFrame(tick);
    }, { passive: true });
    addEventListener('scroll', () => on && draw(), { passive: true });
    document.addEventListener('pointerout', e => { if (!e.relatedTarget) show(false); });
    addEventListener('blur', () => show(false));
  })();
})();
