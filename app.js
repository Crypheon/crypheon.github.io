/* ==== config.js ==== */
/* Crypheon site configuration. Classic script: defines window.CRY_CONFIG.
   Read at build time (build.mjs, in a vm sandbox) and at run time (CRY.cfg). */
window.CRY_CONFIG = {
  site: { name: 'Crypheon', url: 'https://crypheon.com', aliases: ['crypheon.ai'] }, // .ai 301 -> .com (DEPLOY.md)
  emails: { hello: 'hello@crypheon.com', security: 'security@crypheon.com' },
  // Order = display order. stub:true or url:'' => rendered as a stub (href="#", data-stub, quiet "soon").
  // NEVER put a handle we do not own.
  socials: [
    { key: 'x',           label: 'X',            url: 'https://x.com/crypheon' },
    { key: 'github',      label: 'GitHub',       url: '', stub: true },
    { key: 'huggingface', label: 'Hugging Face', url: '', stub: true },
    { key: 'linkedin',    label: 'LinkedIn',     url: 'https://www.linkedin.com/company/crypheon' }
  ],
  // {{member:key}}: programme memberships, shown in the footer base line.
  // img: path under src/ to the OFFICIAL badge file, taken from the programme's own portal (never redrawn or
  // fetched elsewhere). While img is '', the label renders as quiet text. A set img whose file is missing fails the build.
  // label is the alt text. legal is the trademark line the programme requires wherever its logo is shown.
  // NVIDIA rules (design.nvidia.com/partners/inception): name it "NVIDIA Inception program" (lowercase p in a sentence);
  // never "Inception" alone or "Nvidia"; the badge is not recoloured, cropped or stretched, is never larger than our
  // logo, keeps clear space of one NVIDIA eye-mark width on every side, and is not linked (the guide gives no link rule).
  memberships: [
    { key: 'inception', label: 'Crypheon is a member of the NVIDIA Inception program',
      img: 'assets/img/nvidia-inception-program-badge-1c.svg', width: 500, height: 216,
      legal: '© 2025 NVIDIA, the NVIDIA logo, and NVIDIA Inception are trademarks and/or registered trademarks of NVIDIA Corporation in the U.S. and other countries.' }
  ],
  // {{paper}}: the arXiv paper. {{benchmark}}: the open BlindDesk repository. Same stub rule as socials.
  paper: { label: 'Read the paper', venue: 'arXiv', url: '', stub: true },
  benchmark: { label: 'BlindDesk on GitHub', url: '', stub: true },
  research: {
    papillon: 'https://arxiv.org/abs/2410.17127',
    privacyR1: 'https://arxiv.org/abs/2510.16054',
    privmesa: 'https://arxiv.org/abs/2609.38458',
    privscope: 'https://arxiv.org/abs/2605.16630'
  }
};

/* ==== base/shared.js ==== */
/* window.CRY: shared helpers (specs/00-scaffold.md §3). Classic script, no dependencies. */
(function () {
  'use strict';
  var W = window, D = document, H = D.documentElement;

  function freeze(o) {
    if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.keys(o).forEach(function (k) { freeze(o[k]); }); Object.freeze(o); }
    return o;
  }
  var cfg = freeze(W.CRY_CONFIG || {});

  /* ---------- reduced motion (live) ---------- */
  var mqR = W.matchMedia ? W.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var rSubs = [];
  function reduced() { return !!mqR.matches; }
  function onReducedChange(fn) {
    rSubs.push(fn);
    return function () { rSubs = rSubs.filter(function (f) { return f !== fn; }); };
  }
  function rChanged() {
    H.dataset.reduced = reduced() ? '1' : '0';
    rSubs.slice().forEach(function (f) { f(reduced()); });
  }
  if (mqR.addEventListener) mqR.addEventListener('change', rChanged);
  else if (mqR.addListener) mqR.addListener(rChanged);

  /* ---------- math + easing ---------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function invLerp(a, b, v) { return a === b ? 0 : (v - a) / (b - a); }
  function smoothstep(e0, e1, x) { var t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }
  function bezier(x1, y1, x2, y2) {
    function f(t, p1, p2) { return ((1 - 3 * p2 + 3 * p1) * t + (3 * p2 - 6 * p1)) * t * t + 3 * p1 * t; }
    function df(t, p1, p2) { return 3 * (1 - 3 * p2 + 3 * p1) * t * t + 2 * (3 * p2 - 6 * p1) * t + 3 * p1; }
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      var t = x, i, d, e;
      for (i = 0; i < 6; i++) {
        e = f(t, x1, x2) - x;
        if (Math.abs(e) < 1e-6) return f(t, y1, y2);
        d = df(t, x1, x2);
        if (Math.abs(d) < 1e-6) break;
        t -= e / d;
      }
      var lo = 0, hi = 1;
      for (t = x, i = 0; i < 24; i++) {
        e = f(t, x1, x2) - x;
        if (Math.abs(e) < 1e-6) break;
        if (e < 0) lo = t; else hi = t;
        t = (lo + hi) / 2;
      }
      return f(t, y1, y2);
    };
  }
  var ease = {
    out: bezier(0.16, 1, 0.3, 1),
    inOut: bezier(0.65, 0, 0.35, 1),
    draw: bezier(0.45, 0, 0.15, 1),
    std: bezier(0.2, 0, 0, 1),
    linear: function (t) { return clamp(t, 0, 1); }
  };

  /* ---------- events ---------- */
  function on(el, type, fn, opts) {
    el.addEventListener(type, fn, opts);
    return function () { el.removeEventListener(type, fn, opts); };
  }
  function emit(name, detail) { D.dispatchEvent(new CustomEvent('cry:' + name, { detail: detail })); }
  function listen(name, fn) { return on(D, 'cry:' + name, function (e) { fn(e.detail); }); }

  /* ---------- visibility ---------- */
  function onInView(el, start, stop, opts) {
    opts = opts || {};
    var inView = false, running = false, io = null;
    function update() {
      var want = inView && D.visibilityState === 'visible';
      if (want && !running) { running = true; start(); }
      else if (!want && running) { running = false; stop(); }
    }
    if ('IntersectionObserver' in W) {
      io = new IntersectionObserver(function (es) {
        inView = es[es.length - 1].isIntersecting;
        update();
      }, { rootMargin: opts.rootMargin || '0px', threshold: opts.threshold || 0 });
      io.observe(el);
    } else { inView = true; }
    var offVis = on(D, 'visibilitychange', update);
    update();
    return {
      disconnect: function () {
        if (io) io.disconnect();
        offVis();
        if (running) { running = false; stop(); }
      }
    };
  }

  function loop(el, frame, opts) {
    opts = opts || {};
    var raf = 0, active = false, visible = false, manual = true, t = 0, last = -1, dead = false;
    function tick(now) {
      raf = W.requestAnimationFrame(tick);
      var dt = last < 0 ? 0 : clamp(now - last, 0, 50);
      last = now; t += dt;
      frame(t, dt);
    }
    function canRun() { return !dead && visible && manual && (!reduced() || opts.allowReduced); }
    function update() {
      var want = canRun();
      if (want && !active) { active = true; last = -1; raf = W.requestAnimationFrame(tick); }
      else if (!want && active) { active = false; W.cancelAnimationFrame(raf); }
    }
    function still() { if (reduced() && !opts.allowReduced && opts.still) opts.still(); }
    var view = onInView(el, function () { visible = true; update(); }, function () { visible = false; update(); }, opts);
    var offR = onReducedChange(function () { update(); still(); });
    var offS = onResize(el, still);
    return {
      start: function () { manual = true; update(); },
      stop: function () { manual = false; update(); },
      running: function () { return active; },
      destroy: function () { dead = true; update(); view.disconnect(); offR(); offS(); }
    };
  }

  /* ---------- scroll reveal ---------- */
  function reveal(root) {
    root = root || D;
    var els = [].slice.call(root.querySelectorAll('[data-reveal]:not(.is-in), [data-reveal-group]:not(.is-in)'));
    els.forEach(function (g) {
      if (g.hasAttribute('data-reveal-group')) [].forEach.call(g.children, function (c, i) { c.style.setProperty('--i', Math.min(i, 8)); });
      // oval masks: dash length in real units (pathLength is ignored inside <mask>)
      [].forEach.call(g.querySelectorAll('.oval__mask'), function (m) {
        var L = Math.ceil(m.getTotalLength ? m.getTotalLength() : 0) + 2;
        m.style.strokeDasharray = L; m.style.setProperty('--len', L);
      });
    });
    if (!('IntersectionObserver' in W)) { els.forEach(function (e) { e.classList.add('is-in'); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (e) { io.observe(e); });
  }

  /* ---------- canvas ---------- */
  function dpr() { return Math.min(W.devicePixelRatio || 1, 2); }
  function fitCanvas(canvas, w, h) {
    var r = dpr();
    canvas.width = Math.max(1, Math.round(w * r));
    canvas.height = Math.max(1, Math.round(h * r));
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    var ctx = canvas.getContext('2d');
    ctx.setTransform(r, 0, 0, r, 0, 0);
    return ctx;
  }
  function onResize(el, fn) {
    var timer = 0, lw = -1, lh = -1, ro = null;
    function fire(w, h) {
      if (w === lw && h === lh) return;
      lw = w; lh = h; fn({ width: w, height: h });
    }
    var r0 = el.getBoundingClientRect();
    fire(r0.width, r0.height);
    if (!('ResizeObserver' in W)) return function () {};
    ro = new ResizeObserver(function (es) {
      var cr = es[es.length - 1].contentRect;
      clearTimeout(timer);
      timer = setTimeout(function () { fire(cr.width, cr.height); }, 150);
    });
    ro.observe(el);
    return function () { clearTimeout(timer); ro.disconnect(); };
  }
  var tokCache = {};
  on(W, 'resize', function () { tokCache = {}; }, { passive: true });
  function token(name) {
    if (!(name in tokCache)) tokCache[name] = getComputedStyle(H).getPropertyValue(name).trim();
    return tokCache[name];
  }
  function fontsReady() {
    return new Promise(function (res) {
      setTimeout(res, 3000);
      if (D.fonts && D.fonts.ready) D.fonts.ready.then(res, res); else res();
    });
  }

  /* ---------- time ---------- */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  W.CRY = {
    cfg: cfg,
    reduced: reduced, onReducedChange: onReducedChange,
    ease: ease, bezier: bezier, clamp: clamp, lerp: lerp, invLerp: invLerp, smoothstep: smoothstep,
    onInView: onInView, loop: loop, reveal: reveal,
    dpr: dpr, fitCanvas: fitCanvas, onResize: onResize, token: token, fontsReady: fontsReady,
    pad2: pad2,
    on: on, emit: emit, listen: listen
  };

  /* ---------- auto behaviours ---------- */
  H.dataset.reduced = reduced() ? '1' : '0';
  on(D, 'click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-stub]');
    if (a) e.preventDefault();
  });
  if (D.readyState === 'loading') on(D, 'DOMContentLoaded', function () { reveal(); });
  else reveal();

  /* ---------- full-screen pages (desktop): each deliberate wheel, trackpad or key move glides one page ---------- */
  (function () {
    var mqP = W.matchMedia ? W.matchMedia('(min-width: 900px) and (min-height: 600px)') : { matches: false };
    var animating = false, progress = 0, pending = 0, animId = 0, lastEnd = -1e9, stepStart = -1e9;
    var armed = false, acc = 0, lastT = -1e9;
    function pages() { return [].slice.call(D.querySelectorAll('main > .sec, .endpage')); }
    function tops(ps) { return ps.map(function (e) { return Math.round(e.getBoundingClientRect().top + W.scrollY); }); }
    function current(t) { var y = W.scrollY + 2, i = 0; for (var k = 0; k < t.length; k++) if (t[k] <= y) i = k; return i; }
    function go(i) {
      var t = tops(pages()); i = clamp(i, 0, t.length - 1);
      var to = Math.min(t[i], D.documentElement.scrollHeight - W.innerHeight), from = W.scrollY;
      if (Math.abs(to - from) < 2) return;
      animating = true; progress = 0; stepStart = performance.now();
      H.style.scrollSnapType = 'none'; H.style.scrollBehavior = 'auto';
      var dur = reduced() ? 0 : 560, t0 = performance.now(), id = ++animId;
      function step(now) {
        if (id !== animId) return;
        var p = progress = dur ? clamp((now - t0) / dur, 0, 1) : 1;
        var e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        W.scrollTo(0, from + (to - from) * e);
        if (p < 1) { requestAnimationFrame(step); return; }
        animating = false; lastEnd = performance.now();
        H.style.scrollSnapType = ''; H.style.scrollBehavior = '';
        if (pending) { var d = pending > 0 ? 1 : -1; pending -= d; go(current(tops(pages())) + d); }
      }
      requestAnimationFrame(step);
    }
    // move one page, or queue one if a page is already sliding (so repeated scrolls chain)
    function request(dir) {
      if (animating) { pending = pending * dir > 0 ? Math.min(pending + dir, 3 * dir) : dir; return; }
      pending = 0;
      go(current(tops(pages())) + dir);
    }
    // a page taller than the window scrolls natively until its edge
    function insideTall(dir) {
      var ps = pages(), t = tops(ps), i = current(t), el = ps[i], vh = W.innerHeight, y = W.scrollY;
      if (el.offsetHeight <= vh + 4) return false;
      return dir > 0 ? y + vh < t[i] + el.offsetHeight - 2 : y > t[i] + 2;
    }
    /* One gesture = one page. A gesture is a stream of wheel events in one direction with no pause.
       Inside a stream (a slow, uneven swipe plus its trackpad momentum) a second page needs a second
       swipe: the stream must first die down to a quarter of its peak, then jump back to half of it. */
    var sDir = 0, peak = 0, low = 0, lastTrig = -1e9;
    on(W, 'wheel', function (e) {
      if (!mqP.matches || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
      if (D.querySelector('dialog[open]')) return; // a pop-up is open: leave the page where it is
      var dir = e.deltaY > 0 ? 1 : -1;
      if (!animating && !pending && insideTall(dir)) return;
      e.preventDefault();
      var d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * W.innerHeight : e.deltaY;
      var ad = Math.abs(d), now = performance.now(), gap = now - lastT;
      lastT = now;
      if (gap > 220 || dir !== sDir) {          // a new gesture: after a pause, or a change of direction
        sDir = dir; peak = low = ad; armed = true; acc = 0;
      } else if (armed) {
        peak = Math.max(peak, ad); low = ad;
      } else {
        if (ad > peak) { peak = low = ad; }      // still speeding up: the same swipe
        else if (ad < low) low = ad;              // fading after its peak
        else if (now - lastTrig > 350 && low < peak * 0.25 && ad >= 10 && ad >= peak * 0.5 && ad > low * 2) { armed = true; acc = 0; peak = low = ad; }
      }
      if (!armed) return;
      acc += ad;
      if (acc < 12) return;
      armed = false; acc = 0; lastTrig = now; low = peak;
      request(dir);
    }, { passive: false });
    on(D, 'keydown', function (e) {
      if (!mqP.matches || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      if (D.querySelector('dialog[open]')) return;
      var k = e.key, d = 0, tg = e.target;
      if (k === 'PageDown' || k === 'ArrowDown' || (k === ' ' && !e.shiftKey)) d = 1;
      else if (k === 'PageUp' || k === 'ArrowUp' || (k === ' ' && e.shiftKey)) d = -1;
      else if (k === 'Home') d = -99; else if (k === 'End') d = 99;
      if (!d) return;
      if (tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY)$/.test(tg.tagName)) && k === ' ') return;
      if (tg && /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName)) return;
      if (Math.abs(d) === 1 && !animating && insideTall(d)) return;
      e.preventDefault();
      if (Math.abs(d) === 1) request(d);
      else { pending = 0; animId++; animating = false; go(d < 0 ? 0 : pages().length - 1); }
    });
  })();
})();

/* ==== sections/hero/section.js ==== */
;(function () { 'use strict';
  try {
    const root = document.getElementById('hero'); if (!root) return;
    const C = window.CRY, W = window, Dc = document;
    const nav = Dc.querySelector('.nav');
    const mqSmall = W.matchMedia('(max-width: 599px)');
    const mqDesk = W.matchMedia('(min-width: 1100px)'), mqTwo = W.matchMedia('(min-width: 900px)');
    const mqHover = W.matchMedia('(hover: hover) and (pointer: fine)');
    const onMq = (mq, fn) => mq.addEventListener('change', fn);

    /* Nav (spec §2) */
    if (nav) (function () {
    let glass = null;
    const setGlass = () => {
      const g = W.scrollY > 8;
      if (g !== glass) { glass = g; nav.classList.toggle('is-glass', g); }
    };
    setGlass();
    C.on(W, 'scroll', setGlass, { passive: true });

    const links = [].slice.call(nav.querySelectorAll('.nav__links a[data-sec]'));
    const secs = [].slice.call(Dc.querySelectorAll('main section.sec, .endpage section.sec, .footer'));
    let theme = 'dark', open = false, ios = [];
    const applyTheme = () => { nav.dataset.theme = open ? 'dark' : theme; };
    // 1 px lines: theme at y 36, current link at y 100
    const mk = (y, fn) => {
      const o = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) fn(e.target); }),
        { rootMargin: -y + 'px 0px -' + Math.max(0, W.innerHeight - y - 1) + 'px 0px' });
      secs.forEach((s) => o.observe(s));
      return o;
    };
    const build = () => {
      ios.forEach((o) => o.disconnect());
      if (!('IntersectionObserver' in W)) return;
      ios = [mk(36, (s) => { theme = s.dataset.theme === 'dark' ? 'dark' : 'light'; applyTheme(); }),
        mk(100, (s) => links.forEach((a) => (a.dataset.sec === s.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))))];
    };
    build();
    let rt = 0;
    C.on(W, 'resize', () => { clearTimeout(rt); rt = setTimeout(build, 150); }, { passive: true });
    // Hide the duplicate nav CTA while the closing CTA is visible.
    const closingCta = Dc.querySelector('.team__cta');
    if (closingCta && 'IntersectionObserver' in W) {
      new IntersectionObserver(([entry]) => nav.classList.toggle('is-at-access', entry.isIntersecting),
        { threshold: 0.25 }).observe(closingCta);
    }

    const btn = nav.querySelector('.nav__menu');
    const sheet = nav.querySelector('#hero-menu');
    if (!btn || !sheet) return;
    let hideT = 0;
    const focusables = () => [btn].concat([].slice.call(sheet.querySelectorAll('a[href]')));
    const setOpen = (v, restore) => {
      if (v === open) return;
      open = v;
      btn.setAttribute('aria-expanded', String(v));
      clearTimeout(hideT);
      if (v) {
        nav.classList.add('is-open');
        sheet.hidden = false;
        Dc.documentElement.style.overflow = 'hidden';
        applyTheme();
        W.requestAnimationFrame(() => W.requestAnimationFrame(() => { if (open) sheet.classList.add('is-open'); }));
        const first = sheet.querySelector('a[href]');
        if (first) first.focus({ preventScroll: true });
      } else {
        sheet.classList.remove('is-open');
        Dc.documentElement.style.overflow = '';
        hideT = setTimeout(() => { sheet.hidden = true; nav.classList.remove('is-open'); applyTheme(); }, C.reduced() ? 0 : 200);
        if (restore) btn.focus();
      }
    };
    C.on(btn, 'click', () => setOpen(!open, true));
    C.on(sheet, 'click', (e) => {
      const a = e.target.closest('a[href]');
      if (a) setOpen(false, a.protocol === 'mailto:');
    });
    C.on(Dc, 'keydown', (e) => {
      if (!open) return;
      if (e.key === 'Escape') { e.preventDefault(); setOpen(false, true); return; }
      if (e.key !== 'Tab') return;
      const f = focusables(), i = f.indexOf(Dc.activeElement);
      if (i === -1) { e.preventDefault(); f[0].focus(); }
      else if (e.shiftKey && i === 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    });
    onMq(mqDesk, () => { if (mqDesk.matches) setOpen(false, false); });
    })();

    /* Signature animation (spec §5) */
    const fig = root.querySelector('.hero__fig');
    const stage = root.querySelector('.hero__stage');
    const canvas = root.querySelector('.hero__canvas');
    if (!fig || !stage || !canvas || !canvas.getContext) return;

    /* scroll fade, two columns */
    let heroH = 1, figOp = -1;
    const onScroll = () => {
      const p = mqTwo.matches ? C.clamp(W.scrollY / heroH, 0, 1) : 0;
      const o = Math.round((1 - C.smoothstep(0.45, 0.95, p)) * 100) / 100;
      if (o !== figOp) { figOp = o; fig.style.opacity = o === 1 ? '' : String(o); }
    };
    C.on(W, 'scroll', onScroll, { passive: true });
    C.onResize(root, (r) => { heroH = r.height || 1; onScroll(); });

    /* geometry (§5.2, §5.3) */
    const R = Math.PI / 180, TAU = Math.PI * 2;
    const GD = {
      W: 760, H: 560, cx: 292, cy: 292, rx: 236, ry: 204, th: -6, gate: 0, flash: 14, notch: (k) => -5 - 4.5 * k,
      D: [441, 306], dl: [440, 348, 'c'], srv: [98, 210, 'l'], fr: [580, 39.1, 'l'],
      hdr: 262, rule: [90, 271, 370], rows: [296, 326, 356, 386], col: [106, 196, 254, 342],
      fs: 14, fsNo: 11, tick: [353, -5, 3.4, 3.6, 6.8, -8.4], flag: [315, -4.5, 40, 12.5, -4],
      labs: [[582.1, 67.1], [668.4, 181.4], [684.0, 316.4], [626.3, 446.9]], labFs: 15, below: false,
      P1: [590.4, 260.6], p2: (m) => [m[0] - 70, m[1]], park: [-43, -10], cap: [30, 7], gap: 5, slot: [68, 14],
      stat: [56, 540, 'l', 12, 14, 10, 34, 0.07], type: [-15, 22, 34], hdrTr: 0.3
    };
    const GM = {
      W: 390, H: 492, cx: 195, cy: 168, rx: 165, ry: 130, th: -4, gate: 90, flash: 14, notch: (k) => 95 + 4.5 * k,
      D: [200.3, 237], dl: [200.3, 275, 'c'], srv: [195, 74, 'c'], fr: [195, 448, 'c'],
      hdr: 112, rule: [82, 120, 306], rows: [141, 164, 187, 210], col: [96, 164, 214, 284],
      fs: 11.5, fsNo: 11.5, tick: [292, -4.5, 2.8, 3, 5.6, -7], flag: [260, -4, 35, 11, -4],
      labs: [[52, 370], [148, 388], [242, 388], [338, 370]], labFs: 12.5, below: true,
      P1: [207.3, 343.6], p2: (m) => [m[0], m[1] - 42], park: [25, -22], cap: [26, 6], gap: 4, slot: [60, 12],
      stat: [195, 484, 'c', 11, 13, 8, 24, 0.06], type: [21, 3, 3], hdrTr: 0
    };
    const LABS = ['Claude', 'GPT', 'Gemini', 'open models'];
    const HDR = ['NOTIONAL', 'WEIGHT', 'EXPOSURE'];
    // what may leave (BRIEF §4); what comes back
    const TYPES = ['structure', 'generic sub-question', 'synthetic stand-in', 'code request', 'plan request'];
    const BACK = ['plan', 'plan', 'plan', 'code', 'plan'];
    const STAT = ['SHAPES OUT', 'VALUES OUT'];
    const LENS_LABEL = 'What external models see';
    const VAL = [['4,182.55', '0.734', '3,069.99', '≈ 3,070'], ['9,040.00', '0.612', '5,532.48', '≈ 5,500'],
      ['2,377.10', '0.958', '2,277.26', '≈ 2,300'], ['6,505.25', '0.401', '2,608.61', '≈ 2,600']];
    // typed prefixes, precomputed
    const PRE = VAL.map((v) => [2, 3].map((i) => Array.from({ length: v[i].length + 1 }, (_, n) => v[i].slice(0, n))));
    // k mod 4 -> [labA, labB, flagged row]
    const PAIRS = [[0, 1, 3], [2, 3, 1], [1, 0, 2], [3, 2, 0]];
    const INTRO = 1400, LOOP = 13000, E2 = 4900;
    const DASH_OVAL = [6, 7], DASH_ROUTE = [2, 5], DASH_FLAG = [3, 3], DASH_SLOT = [2, 2], NODASH = [];
    const NS = 64;
    const E = C.ease;
    const cl = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const ph = (x, t0, d) => cl((x - t0) / d);

    let g = GD, ctx = null, s = 1, ox = 0, oy = 0, dpr = 1, cw = 0, ch = 0;
    let layerBase = null, layerStatic = null, col = null, fontsOk = false, ready = false, dirty = true;
    let canvasVisible = false;
    let dashOff = 0, lensA = 0, px = -999, py = -999, pIn = false, hoverLab = -1;
    const hov = [0, 0, 0, 0];
    const gate = [0, 0], tmp = [0, 0], tmp2 = [0, 0];
    const notchIn = [[0, 0], [0, 0], [0, 0], [0, 0]], notchOut = [[0, 0], [0, 0], [0, 0], [0, 0]];
    const routes = [0, 1, 2, 3].map(() => ({ xs: new Float32Array(NS + 1), ys: new Float32Array(NS + 1), ls: new Float32Array(NS + 1), total: 1, pEnd: 1, offX: 0, offY: 0 }));
    const wid = VAL.map(() => [0, 0, 0, 0]);
    let labW = [0, 0, 0, 0], lensW = 0, dg = 0;
    const typeW = TYPES.map(() => 0), backW = TYPES.map(() => 0), statX = [], digX = [];

    function ellPt(phi, out, o) {
      const c = Math.cos(g.th * R), sn = Math.sin(g.th * R), cp = Math.cos(phi * R), sp = Math.sin(phi * R);
      let nx = cp / g.rx, ny = sp / g.ry; const nl = Math.hypot(nx, ny); nx /= nl; ny /= nl;
      const lx = g.rx * cp, ly = g.ry * sp;
      o[0] = g.cx + lx * c - ly * sn + (nx * c - ny * sn) * out;
      o[1] = g.cy + lx * sn + ly * c + (nx * sn + ny * c) * out;
      return o;
    }
    function derive() {
      ellPt(g.gate, 0, gate);
      for (let k = 0; k < 4; k++) { ellPt(g.notch(k), 4, notchIn[k]); ellPt(g.notch(k), 11, notchOut[k]); }
      dg = Math.hypot(gate[0] - g.D[0], gate[1] - g.D[1]);
      g.labs.forEach((m, i) => {
        const r = routes[i], p2 = g.p2(m);
        let L = 0, best = 1e9, bi = NS;
        const tx = m[0] + g.park[0], ty = m[1] + g.park[1];
        for (let j = 0; j <= NS; j++) {
          const t = j / NS, u = 1 - t;
          const x = u * u * u * gate[0] + 3 * u * u * t * g.P1[0] + 3 * u * t * t * p2[0] + t * t * t * m[0];
          const y = u * u * u * gate[1] + 3 * u * u * t * g.P1[1] + 3 * u * t * t * p2[1] + t * t * t * m[1];
          if (j) L += Math.hypot(x - r.xs[j - 1], y - r.ys[j - 1]);
          r.xs[j] = x; r.ys[j] = y; r.ls[j] = L;
          const d = Math.hypot(x - tx, y - ty);
          if (d < best) { best = d; bi = j; }
        }
        r.total = L; r.pEnd = r.ls[bi] / L;
        r.offX = tx - r.xs[bi]; r.offY = ty - r.ys[bi];
      });
    }
    function routeAt(r, f, o) {
      const target = cl(f) * r.total, ls = r.ls;
      let lo = 0, hi = NS;
      while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (ls[mid] < target) lo = mid; else hi = mid; }
      const seg = ls[hi] - ls[lo], t = seg > 0 ? (target - ls[lo]) / seg : 0;
      o[0] = r.xs[lo] + (r.xs[hi] - r.xs[lo]) * t;
      o[1] = r.ys[lo] + (r.ys[hi] - r.ys[lo]) * t;
      return o;
    }
    function routePath(c, r, f0, f1) {
      routeAt(r, f0, tmp); c.moveTo(tmp[0], tmp[1]);
      const a = f0 * r.total, b = f1 * r.total;
      for (let j = 1; j < NS; j++) { if (r.ls[j] > a && r.ls[j] < b) c.lineTo(r.xs[j], r.ys[j]); }
      routeAt(r, f1, tmp); c.lineTo(tmp[0], tmp[1]);
    }
    // q in [0,1] along G -> parked point
    function onRoute(r, q, o) {
      routeAt(r, q * r.pEnd, o);
      const k = C.smoothstep(0.7, 1, q);
      o[0] += r.offX * k; o[1] += r.offY * k;
      return o;
    }

    /* ---- fonts ---- */
    const F = {
      mono: (w, px) => w + ' ' + px + 'px "IBM Plex Mono", Menlo, Consolas, monospace',
      sans: (w, px) => w + ' ' + px + 'px "Schibsted Grotesk", Arial, sans-serif'
    };
    let fVal = '', fC = '', fNo = '', fLbl = '', fLab = '', fLens = '', fType = '', fStatK = '', fStatN = '';
    function measure() {
      const c = ctx || canvas.getContext('2d');
      fVal = F.mono(400, g.fs); fC = F.mono(500, g.fs); fNo = F.mono(400, g.fsNo); fLbl = F.mono(500, 11);
      fLab = F.sans(450, g.labFs); fLens = F.sans(500, 15);
      c.font = fVal; VAL.forEach((v, r) => { wid[r][0] = c.measureText(v[0]).width; wid[r][1] = c.measureText(v[1]).width; });
      c.font = fC; VAL.forEach((v, r) => { wid[r][2] = c.measureText(v[2]).width; wid[r][3] = c.measureText(v[3]).width; });
      c.font = fLab; labW = LABS.map((l) => c.measureText(l).width);
      c.font = fLens; lensW = c.measureText(LENS_LABEL).width;
      fType = F.mono(400, 10.5); c.font = fType;
      TYPES.forEach((t, i) => { typeW[i] = c.measureText(t).width; backW[i] = c.measureText(BACK[i]).width; });
      const st = g.stat, tr = st[3] * st[7];
      fStatK = F.mono(500, st[3]); fStatN = F.mono(500, st[4]);
      c.font = fStatK;
      const lw = STAT.map((l) => spacedW(c, l, tr));
      c.font = fStatN;
      const dw = c.measureText('0').width;
      let tot = 0;
      for (let i = 0; i < STAT.length; i++) tot += lw[i] + st[5] + dw + (i < STAT.length - 1 ? st[6] : 0);
      let x = st[2] === 'c' ? st[0] - tot / 2 : st[0];
      for (let i = 0; i < STAT.length; i++) { statX[i] = x; x += lw[i] + st[5]; digX[i] = x; x += dw + st[6]; }
    }
    function spacedW(c, text, track) {
      let w = 0;
      for (let i = 0; i < text.length; i++) w += c.measureText(text[i]).width + (i ? track : 0);
      return w;
    }
    function spaced(c, text, x, y, align, track) {
      const w = spacedW(c, text, track);
      let cx = align === 'c' ? x - w / 2 : align === 'r' ? x - w : x;
      for (let i = 0; i < text.length; i++) { c.fillText(text[i], cx, y); cx += c.measureText(text[i]).width + track; }
    }

    /* ---- drawing primitives ---- */
    function capsule(c, x, y, w, h) {
      const r = h / 2;
      c.moveTo(x - w / 2 + r, y - r);
      c.lineTo(x + w / 2 - r, y - r);
      c.arc(x + w / 2 - r, y, r, -Math.PI / 2, Math.PI / 2);
      c.lineTo(x - w / 2 + r, y + r);
      c.arc(x - w / 2 + r, y, r, Math.PI / 2, Math.PI * 1.5);
      c.closePath();
    }
    function setDesign(c) { c.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy); }
    function sectorClip(c, cx, cy, rx, ry, th, a0, a1) {
      c.translate(cx, cy); c.rotate(th); c.scale(rx, ry);
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 1.6, a0, a1); c.closePath();
      c.clip();
      setDesign(c);
    }

    /* ---- static layers ---- */
    function drawStatic(c, T) {
      const intro = T < INTRO;
      // routes at rest
      let a = intro ? ph(T, 900, 400) : 1;
      if (a > 0) {
        c.globalAlpha = 0.3 * a; c.strokeStyle = col.mist; c.lineWidth = 1; c.setLineDash(DASH_ROUTE);
        for (let i = 0; i < 4; i++) { c.beginPath(); routePath(c, routes[i], 0, 1); c.stroke(); }
        c.setLineDash(NODASH);
      }
      // labs at rest
      c.font = fLab; c.textAlign = g.below ? 'center' : 'left'; c.textBaseline = 'alphabetic';
      for (let i = 0; i < 4; i++) {
        a = intro ? ph(T, 700 + 80 * i, 280) : 1;
        if (a <= 0) continue;
        const m = g.labs[i];
        c.globalAlpha = a;
        c.beginPath(); c.arc(m[0], m[1], 3.5, 0, TAU); c.fillStyle = col.ink; c.fill();
        c.strokeStyle = col.mist; c.lineWidth = 1; c.stroke();
        c.fillStyle = col.mist;
        if (g.below) c.fillText(LABS[i], m[0], m[1] + 24); else c.fillText(LABS[i], m[0] + 14, m[1] + 5);
      }
      c.textAlign = 'left';
      // labels
      a = intro ? ph(T, 500, 400) : 1;
      if (a > 0) {
        c.globalAlpha = a; c.font = fLbl; c.fillStyle = col.muted;
        spaced(c, 'YOUR SERVER', g.srv[0], g.srv[1], g.srv[2], 11 * 0.14);
        spaced(c, 'EXTERNAL MODELS', g.fr[0], g.fr[1], g.fr[2], 11 * 0.14);
      }
      // status labels
      a = intro ? ph(T, 900, 400) : 1;
      if (a > 0) {
        c.globalAlpha = a; c.font = fStatK; c.fillStyle = col.muted;
        for (let i = 0; i < STAT.length; i++) spaced(c, STAT[i], statX[i], g.stat[1], 'l', g.stat[3] * g.stat[7]);
      }
      a = intro ? ph(T, 800, 300) : 1;
      if (a > 0) {
        c.globalAlpha = a; c.font = F.sans(550, 15); c.fillStyle = col.paper;
        c.textAlign = g.dl[2] === 'c' ? 'center' : 'left';
        c.fillText('Crypheon model', g.dl[0], g.dl[1]);
        c.textAlign = 'left';
      }
      // ledger
      a = intro ? ph(T, 300, 300) : 1;
      if (a > 0) {
        c.globalAlpha = a; c.font = F.mono(500, g.fsNo); c.fillStyle = col.muted; c.textAlign = 'left';
        for (let i = 0; i < 3; i++) spaced(c, HDR[i], g.col[i + 1], g.hdr, 'r', g.hdrTr);
        c.textAlign = 'right';
        c.globalAlpha = 0.12 * a; c.strokeStyle = col.paper; c.lineWidth = 1;
        c.beginPath(); c.moveTo(g.rule[0], g.rule[1] + 0.5); c.lineTo(g.rule[2], g.rule[1] + 0.5); c.stroke();
      }
      c.font = fNo; c.fillStyle = col.muted; c.textAlign = 'right';
      for (let r = 0; r < 4; r++) {
        a = intro ? ph(T, 380 + 80 * r, 300) : 1;
        if (a <= 0) continue;
        c.globalAlpha = 0.8 * a;
        c.fillText(String(r + 1), g.col[0], g.rows[r]);
      }
      c.textAlign = 'left'; c.globalAlpha = 1;
    }
    function mkLayer(l) {
      l = l || Dc.createElement('canvas');
      l.width = cw; l.height = ch;
      return l;
    }
    function buildLayers() {
      if (!fontsOk || !ctx || C.reduced()) { dirty = true; return; }
      dirty = false;
      col = { verm: C.token('--vermilion'), paper: C.token('--paper'), ink: C.token('--ink'), mist: C.token('--mist'), muted: C.token('--muted') };
      measure();
      layerBase = mkLayer(layerBase);
      let c = layerBase.getContext('2d');
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cw, ch); setDesign(c);
      // dot grid
      c.save();
      c.beginPath(); c.ellipse(g.cx, g.cy, g.rx - 6, g.ry - 6, g.th * R, 0, TAU); c.clip();
      c.fillStyle = col.paper; c.globalAlpha = 0.07; c.beginPath();
      for (let x = 8; x < g.W; x += 16) for (let y = 8; y < g.H; y += 16) { c.moveTo(x + 0.8, y); c.arc(x, y, 0.8, 0, TAU); }
      c.fill(); c.restore();
      // glow (blurred once)
      c.save(); c.strokeStyle = col.verm; c.lineWidth = 7;
      c.filter = 'blur(' + (3.5 * s * dpr).toFixed(2) + 'px)'; c.globalAlpha = 'filter' in c ? 0.22 : 0.07; // no filter: a faint band
      c.beginPath(); c.ellipse(g.cx, g.cy, g.rx, g.ry, g.th * R, 0, TAU); c.stroke();
      c.restore();
      layerStatic = mkLayer(layerStatic);
      c = layerStatic.getContext('2d');
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cw, ch);
      c.drawImage(layerBase, 0, 0);
      setDesign(c);
      drawStatic(c, Infinity);
    }

    /* ---- layout ---- */
    function layout(w, h) {
      if (!w || !h) return;
      const mob = mqSmall.matches;
      g = mob ? GM : GD;
      if (mob) { s = w / g.W; ox = 0; oy = (h - g.H * s) / 2; }
      else { s = Math.min(w / g.W, h / g.H, 1.15); ox = w - g.W * s; oy = (h - g.H * s) / 2; }
      dpr = C.dpr();
      ctx = C.fitCanvas(canvas, w, h);
      cw = canvas.width; ch = canvas.height;
      derive();
      buildLayers();
    }
    C.onResize(stage, (r) => layout(r.width, r.height));
    C.onReducedChange((red) => { if (!red && dirty) buildLayers(); });

    /* pointer */
    C.on(canvas, 'pointermove', (e) => { px = (e.offsetX - ox) / s; py = (e.offsetY - oy) / s; pIn = true; }, { passive: true });
    C.on(canvas, 'pointerleave', () => { pIn = false; hoverLab = -1; canvas.classList.remove('is-hot'); }, { passive: true });

    function inOval(x, y) {
      const dx = x - g.cx, dy = y - g.cy, c = Math.cos(g.th * R), sn = Math.sin(g.th * R);
      const lx = dx * c + dy * sn, ly = -dx * sn + dy * c;
      return (lx * lx) / (g.rx * g.rx) + (ly * ly) / (g.ry * g.ry) <= 1;
    }
    function findHover() {
      if (!pIn) return -1;
      for (let i = 0; i < 4; i++) {
        const m = g.labs[i];
        if (Math.hypot(px - m[0], py - m[1]) <= 28) return i;
        if (g.below) { if (Math.abs(px - m[0]) <= labW[i] / 2 && py >= m[1] + 12 && py <= m[1] + 29) return i; }
        else if (px >= m[0] + 14 && px <= m[0] + 14 + labW[i] && py >= m[1] - 10 && py <= m[1] + 10) return i;
      }
      return -1;
    }

    /* ---- per-frame drawing ---- */
    // per cell rect
    function lensBlend(xr, w, y) {
      if (lensA <= 0) return 0;
      const dx = Math.max(xr - w - px, 0, px - xr), dy = Math.max(y - g.fs - py, 0, py - y - 2);
      return C.smoothstep(57, 50, Math.hypot(dx, dy)) * lensA;
    }
    function drawRun(c, text, xr, y, w, alpha) {
      const b = lensBlend(xr, w, y);
      if (alpha * (1 - b) > 0.002) { c.globalAlpha = alpha * (1 - b); c.fillText(text, xr, y); }
      if (b > 0.002) {
        c.globalAlpha = b * Math.min(1, alpha * 1.2); c.strokeStyle = col.mist; c.lineWidth = 1;
        c.beginPath(); capsule(c, xr - w / 2, y - g.fs * 0.35, w + 4, 12); c.stroke();
      }
    }
    function underline(c, xr, w, y, p) {
      c.moveTo(xr - w, y + 4.5); c.lineTo(xr - w + w * p, y + 4.5);
    }
    function shapeGroup(c, x, y, sc, plan, slotA, bracketP) {
      const w = g.cap[0] * sc, h = g.cap[1] * sc, dy = (g.cap[1] + g.gap) / 2 * sc;
      c.lineWidth = 1; c.strokeStyle = col.mist; c.fillStyle = col.ink;
      c.beginPath(); capsule(c, x, y - dy, w, h); capsule(c, x, y + dy, w, h); c.fill(); c.stroke();
      if (!plan) return;
      const sy = y + dy + h / 2 + g.gap + h / 2; // slot centre
      if (bracketP > 0) {
        const bx = x - w / 2 - 6, y0 = y - dy, y1 = y0 + (sy - y0) * bracketP;
        c.beginPath(); c.moveTo(bx + 4, y0); c.lineTo(bx, y0); c.lineTo(bx, y1);
        if (bracketP >= 1) c.lineTo(bx + 4, sy);
        c.stroke();
      }
      if (slotA > 0) {
        const a = c.globalAlpha; c.globalAlpha = a * slotA; c.setLineDash(DASH_SLOT);
        c.beginPath(); capsule(c, x, sy, w, h); c.stroke(); c.setLineDash(NODASH); c.globalAlpha = a;
      }
    }

    function render(T) {
      const c = ctx;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, cw, ch);
      const intro = T < INTRO;
      if (intro) { c.globalAlpha = E.out(ph(T, 0, 1200)); c.drawImage(layerBase, 0, 0); c.globalAlpha = 1; }
      else c.drawImage(layerStatic, 0, 0);
      setDesign(c);
      if (intro) drawStatic(c, T);
      c.textBaseline = 'alphabetic';

      // oval
      c.save();
      if (T < 1200) { const p = E.draw(ph(T, 0, 1200)) * Math.PI, a0 = g.gate * R; sectorClip(c, g.cx, g.cy, g.rx, g.ry, g.th * R, a0 - p, a0 + p); }
      c.globalAlpha = 1; c.strokeStyle = col.verm; c.lineWidth = 1.5; c.lineCap = 'butt';
      c.setLineDash(DASH_OVAL); c.lineDashOffset = dashOff;
      c.beginPath(); c.ellipse(g.cx, g.cy, g.rx, g.ry, g.th * R, 0, TAU); c.stroke();
      c.setLineDash(NODASH); c.lineDashOffset = 0;
      c.restore();

      // loop state
      const u = T - INTRO;
      const k = u >= 0 ? Math.floor(u / LOOP) : -1;
      const lt = u >= 0 ? u - k * LOOP : -1;
      const pr = PAIRS[((k % 4) + 4) % 4];
      const clearA = lt < 11600 ? 1 : 1 - E.inOut(ph(lt, 11600, 800));
      const xs0 = lt, xs1 = lt - E2;

      // 3. gate flash, 4. notches
      for (let e = 0; e < 2 && u >= 0; e++) {
        const x = e ? xs1 : xs0;
        if (x < 1520) continue;
        if (x < 2020) {
          const p = ph(x, 1520, 500);
          c.globalAlpha = 0.9 * Math.sin(Math.PI * p); c.strokeStyle = col.verm; c.lineWidth = 1.5;
          c.beginPath(); c.ellipse(g.cx, g.cy, g.rx, g.ry, g.th * R, (g.gate - g.flash) * R, (g.gate + g.flash) * R); c.stroke();
        }
        const n = (2 * k + e) % 4, p = E.out(ph(x, 1520, 200)), a = notchIn[n], b = notchOut[n];
        c.globalAlpha = clearA; c.strokeStyle = col.verm; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p); c.stroke();
      }

      // underlines, threads, checks
      if (u >= 0) {
        c.lineWidth = 1;
        for (let e = 0; e < 2; e++) {
          const x = e ? xs1 : xs0;
          if (x < 0 || x > 800) continue;
          const fade = 1 - ph(x, 500, 300);
          const pu = E.draw(ph(x, 0, 300)), pt = E.out(ph(x, 100, 400));
          c.strokeStyle = col.paper;
          c.globalAlpha = 0.55 * fade; c.beginPath();
          for (let j = 0; j < 2; j++) {
            const r = e * 2 + j, y = g.rows[r];
            underline(c, g.col[1], wid[r][0], y, pu); underline(c, g.col[2], wid[r][1], y, pu);
          }
          c.stroke();
          if (pt > 0) {
            c.globalAlpha = 0.28 * fade; c.beginPath();
            for (let j = 0; j < 2; j++) {
              const r = e * 2 + j, y = g.rows[r] - 4.5;
              for (let q = 1; q <= 2; q++) {
                const x0 = g.col[q] + 4, x2 = g.D[0], y2 = g.D[1], x1 = (x0 + x2) / 2, y1 = Math.min(y, y2) - 24;
                const ax = x0 + (x1 - x0) * pt, ay = y + (y1 - y) * pt;
                const bx = x1 + (x2 - x1) * pt, by = y1 + (y2 - y1) * pt;
                c.moveTo(x0, y); c.quadraticCurveTo(ax, ay, ax + (bx - ax) * pt, ay + (by - ay) * pt);
              }
            }
            c.stroke();
          }
        }
        for (let r = 0; r < 4; r++) {
          const e = r >> 1, j = r & 1, x = (e ? xs1 : xs0) - 4100 - 150 * j;
          if (x < 0 || x > 300) continue;
          const a = 0.55 * (1 - x / 300), y = g.rows[r], flagged = pr[2] === r;
          c.globalAlpha = a; c.strokeStyle = flagged ? col.verm : col.paper; c.beginPath();
          if (flagged) underline(c, g.col[3], wid[r][3], y, 1);
          else { underline(c, g.col[1], wid[r][0], y, 1); underline(c, g.col[2], wid[r][1], y, 1); underline(c, g.col[3], wid[r][2], y, 1); }
          c.stroke();
        }
      }

      // routes, labs
      const labA = [0, 0, 0, 0];
      for (let e = 0; e < 2 && u >= 0; e++) {
        const x = e ? xs1 : xs0, li = pr[e], rt = routes[li];
        if (x < 1600 || x > 3600) continue;
        let f0 = 0, f1 = 0;
        if (x < 2300) f1 = E.inOut(ph(x, 1600, 700)) * rt.pEnd;
        else if (x < 2800) f1 = rt.pEnd + (1 - rt.pEnd) * E.out(ph(x, 2300, 150));
        else {
          const total = rt.pEnd * rt.total + dg, d = E.inOut(ph(x, 2800, 800)) * total;
          f1 = d < rt.pEnd * rt.total ? rt.pEnd - d / rt.total : 0;
        }
        if (f1 > f0) {
          c.globalAlpha = 0.6; c.strokeStyle = col.mist; c.lineWidth = 1;
          c.beginPath(); routePath(c, rt, f0, f1); c.stroke();
        }
        labA[li] = Math.max(labA[li], E.out(ph(x, 2150, 300)) * (1 - E.inOut(ph(x, 3000, 600))));
      }
      c.font = fLab; c.textAlign = g.below ? 'center' : 'left';
      for (let i = 0; i < 4; i++) {
        const hv = hov[i];
        if (hv > 0.01) {
          c.globalAlpha = 0.45 * hv; c.strokeStyle = col.mist; c.lineWidth = 1;
          c.beginPath(); routePath(c, routes[i], 0, 1); c.stroke();
        }
        const la = Math.max(labA[i], hv * 0.9), m = g.labs[i];
        if (labA[i] > 0.01) {
          c.globalAlpha = 0.3 * labA[i]; c.strokeStyle = col.mist; c.beginPath(); c.arc(m[0], m[1], 8, 0, TAU); c.stroke();
          c.globalAlpha = labA[i]; c.fillStyle = col.mist; c.beginPath(); c.arc(m[0], m[1], 3.5, 0, TAU); c.fill();
        }
        if (la > 0.01) {
          c.globalAlpha = la; c.fillStyle = col.paper;
          if (g.below) c.fillText(LABS[i], m[0], m[1] + 24); else c.fillText(LABS[i], m[0] + 14, m[1] + 5);
        }
      }
      c.textAlign = 'left';

      // 8. delegator and pulse
      const ds = intro ? E.out(ph(T, 800, 300)) : 1;
      if (ds > 0) {
        c.globalAlpha = ds; c.strokeStyle = col.paper; c.lineWidth = 1.6 * ds;
        c.beginPath(); c.arc(g.D[0] - 4.2 * ds, g.D[1] - .6 * ds, 8 * ds, 0, TAU); c.stroke();
        c.fillStyle = col.verm;
        c.beginPath(); c.arc(g.D[0] + 2.2 * ds, g.D[1] + .3 * ds, 8.7 * ds, 0, TAU); c.fill();
      }
      for (let e = 0; e < 2 && u >= 0; e++) {
        const x = e ? xs1 : xs0;
        if (x < 450 || x > 1350) continue;
        const p = ph(x, 450, 900);
        c.globalAlpha = 0.35 * (1 - p); c.strokeStyle = col.paper;
        c.beginPath(); c.arc(g.D[0], g.D[1], 13 + 11 * E.out(p), 0, TAU); c.stroke();
      }

      // 9. A and B values (never move)
      c.textAlign = 'right'; c.fillStyle = col.paper; c.font = fVal;
      for (let r = 0; r < 4; r++) {
        const ra = intro ? ph(T, 380 + 80 * r, 300) : 1;
        if (ra <= 0) continue;
        drawRun(c, VAL[r][0], g.col[1], g.rows[r], wid[r][0], 0.86 * ra);
        drawRun(c, VAL[r][1], g.col[2], g.rows[r], wid[r][1], 0.86 * ra);
      }

      // slots, typed C, ticks, flags
      if (u >= 0) {
        for (let r = 0; r < 4; r++) {
          const e = r >> 1, j = r & 1, x = e ? xs1 : xs0;
          if (x < 3600) continue;
          const flagged = pr[2] === r, vi = flagged ? 3 : 2, w = wid[r][vi], y = g.rows[r];
          const ccx = g.col[3] - w / 2, ccy = y - g.fs * 0.35;
          const ts = 3850 + 80 * j;
          const sa = x < ts ? 1 : 1 - ph(x, ts, 200);
          if (sa > 0) {
            const p = E.out(ph(x, 3600 + 80 * j, 350));
            const sy0 = g.D[1] + (g.cap[1] + g.gap) / 2 + g.cap[1] + g.gap;
            const sx = g.D[0] + (ccx - g.D[0]) * p, sy = sy0 + (ccy - sy0) * p;
            const sw = g.cap[0] + (g.slot[0] - g.cap[0]) * p, sh = g.cap[1] + (g.slot[1] - g.cap[1]) * p;
            c.globalAlpha = sa * clearA; c.strokeStyle = col.mist; c.lineWidth = 1;
            c.beginPath(); capsule(c, sx, sy, sw, sh); c.stroke();
          }
          const n = x < ts ? 0 : Math.min(VAL[r][vi].length, Math.floor((x - ts) / 30) + 1);
          if (n > 0 && clearA > 0) {
            c.textAlign = 'left'; c.fillStyle = col.paper;
            const b = lensBlend(g.col[3], w, y);
            if (1 - b > 0.002) { c.globalAlpha = clearA * (1 - b); c.font = fC; c.fillText(PRE[r][vi - 2][n], g.col[3] - w, y); }
            if (b > 0.002) { c.globalAlpha = clearA * b; c.strokeStyle = col.mist; c.beginPath(); capsule(c, ccx, ccy, w + 4, 12); c.stroke(); }
          }
          if (!flagged) {
            const p = E.draw(ph(x, 4200 + 150 * j, 260));
            if (p > 0 && clearA > 0) {
              const t = g.tick, x0 = t[0], y0 = y + t[1], x1 = x0 + t[2], y1 = y0 + t[3], x2 = x1 + t[4], y2 = y1 + t[5];
              const l1 = Math.hypot(t[2], t[3]), l2 = Math.hypot(t[4], t[5]), d = p * (l1 + l2);
              c.globalAlpha = 0.9 * clearA; c.strokeStyle = col.paper; c.lineWidth = 1.4; c.lineCap = 'round'; c.lineJoin = 'round';
              c.beginPath(); c.moveTo(x0, y0);
              if (d <= l1) c.lineTo(x0 + (x1 - x0) * d / l1, y0 + (y1 - y0) * d / l1);
              else { c.lineTo(x1, y1); c.lineTo(x1 + (x2 - x1) * (d - l1) / l2, y1 + (y2 - y1) * (d - l1) / l2); }
              c.stroke(); c.lineCap = 'butt';
            }
          } else {
            const p = E.draw(ph(x, 4300 + 150 * j, 350));
            if (p > 0 && clearA > 0) {
              const fl = g.flag, fy = y + fl[1], a0 = -150 * R;
              c.save();
              sectorClip(c, fl[0], fy, fl[2], fl[3], fl[4] * R, a0, a0 + p * TAU);
              c.globalAlpha = clearA; c.strokeStyle = col.verm; c.lineWidth = 1.2; c.setLineDash(DASH_FLAG);
              c.beginPath(); c.ellipse(fl[0], fy, fl[2], fl[3], fl[4] * R, 0, TAU); c.stroke();
              c.restore();
            }
          }
        }
      }
      c.textAlign = 'left';

      // 13. shape / plan with seal
      for (let e = 0; e < 2 && u >= 0; e++) {
        const x = e ? xs1 : xs0, rt = routes[pr[e]];
        if (x < 450 || x > 3900) continue;
        let sx = 0, sy = 0, sc = 1, a = 1, plan = false;
        if (x < 800) { const p = E.out(ph(x, 450, 350)); sc = 0.6 + 0.4 * p; a = p; sx = g.D[0]; sy = g.D[1]; }
        else if (x < 1600) { const p = E.inOut(ph(x, 800, 800)); sx = g.D[0] + (gate[0] - g.D[0]) * p; sy = g.D[1] + (gate[1] - g.D[1]) * p; }
        else if (x < 2300) { onRoute(rt, E.inOut(ph(x, 1600, 700)), tmp2); sx = tmp2[0]; sy = tmp2[1]; }
        else if (x < 2800) { onRoute(rt, 1, tmp2); sx = tmp2[0]; sy = tmp2[1]; plan = true; }
        else if (x < 3600) {
          plan = true;
          const L1 = rt.pEnd * rt.total, d = E.inOut(ph(x, 2800, 800)) * (L1 + dg);
          if (d < L1) { onRoute(rt, 1 - d / L1, tmp2); sx = tmp2[0]; sy = tmp2[1]; }
          else { const p = (d - L1) / dg; sx = gate[0] + (g.D[0] - gate[0]) * p; sy = gate[1] + (g.D[1] - gate[1]) * p; }
        } else { plan = true; a = 1 - ph(x, 3600, 300); sx = g.D[0]; sy = g.D[1]; }
        if (a <= 0) continue;
        c.globalAlpha = a;
        shapeGroup(c, sx, sy, sc, plan, plan ? E.out(ph(x, 2450, 250)) : 0, plan ? E.draw(ph(x, 2300, 250)) : 0);
        // seal
        const sp = E.out(ph(x, 1520, 200)) * (1 - ph(x, 2450, 250));
        if (sp > 0) {
          const gh = g.cap[1] * 2 + g.gap;
          c.globalAlpha = a; c.fillStyle = col.verm;
          c.beginPath(); c.arc(sx + g.cap[0] / 2 + 3, sy - gh / 2 - 3, 2.4 * sp, 0, TAU); c.fill();
        }
        // type label (outside the boundary)
        const ti = (2 * k + e) % TYPES.length, back = x >= 2450;
        const ta = back ? ph(x, 2450, 250) * (1 - ph(x, 3100, 150)) : ph(x, 1850, 250) * (1 - ph(x, 2380, 70)); // never over the boundary
        if (ta > 0) {
          const tw = back ? backW[ti] : typeW[ti];
          let tx = sx + g.type[0];
          c.textAlign = 'left';
          if (tx + tw > g.W - 4) { tx = sx - g.type[0]; c.textAlign = 'right'; }
          const tt = back ? BACK[ti] : TYPES[ti], ty = sy + (back ? g.type[2] : g.type[1]);
          c.globalAlpha = a * ta; c.font = fType; c.lineJoin = 'round';
          c.strokeStyle = col.ink; c.lineWidth = 4; c.strokeText(tt, tx, ty); // halo: knocks out routes behind
          c.fillStyle = col.mist; c.fillText(tt, tx, ty); c.lineJoin = 'miter';
          c.textAlign = 'left';
        }
      }

      // status digits (values out always 0)
      const sa = intro ? ph(T, 900, 400) : 1;
      if (sa > 0) {
        const shapesOut = u >= 0 && lt < 12000 ? (xs0 >= 1520) + (xs1 >= 1520) : 0;
        c.font = fStatN; c.textAlign = 'left'; c.globalAlpha = sa; c.fillStyle = col.paper;
        c.fillText(String(shapesOut), digX[0], g.stat[1]);
        c.fillText('0', digX[1], g.stat[1]);
      }

      // Lens hides the underlying values.
      if (lensA > 0.01) {
        c.globalAlpha = 0.45 * lensA; c.strokeStyle = col.mist; c.lineWidth = 1;
        c.beginPath(); c.arc(px, py, 56, 0, TAU); c.stroke();
        // label: below-right, else above or under the ledger
        let lx = px + 40, ly = py + 54;
        if (lx + lensW > g.W - 4) lx = Math.max(4, px - 40 - lensW);
        const t0 = g.hdr - 14, t1 = g.rows[3] + 6;
        if (ly > t0 && ly - 10 < t1 && lx < g.tick[0] + 14 && lx + lensW > g.rule[0]) {
          if (py - 58 < t0) ly = Math.min(py - 58, g.srv[1] - 16); else ly = t1 + 22;
        }
        ly = C.clamp(ly, 14, g.H - 4);
        c.globalAlpha = lensA; c.font = fLens; c.textAlign = 'left'; c.lineJoin = 'round';
        c.strokeStyle = col.ink; c.lineWidth = 4; c.strokeText(LENS_LABEL, lx, ly);
        c.fillStyle = col.mist; c.fillText(LENS_LABEL, lx, ly); c.lineJoin = 'miter';
      }
      c.globalAlpha = 1;
    }

    function frame(T, dt) {
      if (!ready || dirty) return;
      const hl = findHover();
      if ((hl >= 0) !== (hoverLab >= 0)) canvas.classList.toggle('is-hot', hl >= 0);
      hoverLab = hl;
      const lensOn = pIn && hoverLab < 0 && mqHover.matches && inOval(px, py);
      const st = dt / 200;
      lensA = lensOn ? Math.min(1, lensA + st) : Math.max(0, lensA - st);
      for (let i = 0; i < 4; i++) {
        const tgt = hoverLab === i ? 1 : 0, sp = dt / 120;
        hov[i] = hov[i] < tgt ? Math.min(tgt, hov[i] + sp) : Math.max(tgt, hov[i] - sp);
      }
      dashOff = (dashOff - 4 * dt / 1000) % 13;
      render(T);
      if (!canvasVisible && T >= INTRO) {
        // Keep the complete still visible while fonts load and the canvas draws its first scene.
        canvasVisible = true;
        stage.classList.add('is-animated');
      }
    }

    /* start after fonts (≤ 3 s) */
    const fontLoads = Dc.fonts && Dc.fonts.load
      ? ['400 14px "IBM Plex Mono"', '500 14px "IBM Plex Mono"', '450 15px "Schibsted Grotesk"'].map((f) => Dc.fonts.load(f).catch(() => null))
      : [];
    Promise.race([Promise.all([C.fontsReady()].concat(fontLoads)), new Promise((r) => setTimeout(r, 3000))])
      .catch(() => null)
      .then(() => {
        fontsOk = true;
        buildLayers();
        ready = true;
        C.loop(stage, frame, { still: () => {} });
        if (Dc.fonts && Dc.fonts.addEventListener) Dc.fonts.addEventListener('loadingdone', () => buildLayers());
      });
  } catch (err) { console.error('[crypheon:hero]', err); }
})();

/* ==== sections/how/section.js ==== */
;(function () { 'use strict';
  try {
    /* Block 3: How it works (specs/03-how.md §6). The SVG markup is the still; this only writes attributes. */
    const root = document.getElementById('how'); if (!root) return;
    const C = window.CRY; if (!C) return;

    const fig = root.querySelector('.how__fig');
    const steps = Array.from(root.querySelectorAll('.how__step'));
    const list = root.querySelector('.how__steps');
    const btn = root.querySelector('.how__pause');
    const btnT = btn.querySelector('.how__pause-t');

    const L = 9000, LB = 4200, CYC = 4 * L + LB, INTRO = 1400, N = 64, NB = ' ';
    const LABS = ['Claude', 'GPT', 'Gemini', 'open models'];
    const RES = ['cited', 'matched', 'sourced'], FLAGGED = 'no source';
    const POSE = [500, 1500, 2300, 3700, 6900, 7800];
    /* [from, to, step] shown in the list: a pass that leaves (SEQ), one stopped at the gate (SEQB) */
    const SEQ = [[0, 700, 0], [700, 1950, 1], [1950, 2450, 2], [2450, 5300, 3], [5300, 5400, 2], [5400, 7000, 4], [7000, 1e9, 5]];
    const SEQB = [[0, 700, 0], [700, 1950, 1], [1950, 2900, 2], [2900, 1e9, 5]];
    const E = C.ease, OUT = E.out, IO = E.inOut, DR = E.draw;

    function bz(p, t, o) {
      const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
      o.x = a * p[0] + b * p[2] + c * p[4] + d * p[6];
      o.y = a * p[1] + b * p[3] + c * p[5] + d * p[7];
    }
    function seg(p) {
      const Ls = new Float64Array(N + 1), q = { x: p[0], y: p[1] }, r = { x: 0, y: 0 };
      for (let i = 1; i <= N; i++) { bz(p, i / N, r); Ls[i] = Ls[i - 1] + Math.hypot(r.x - q.x, r.y - q.y); q.x = r.x; q.y = r.y; }
      return { p: p, L: Ls, len: Ls[N] };
    }
    function at(s, u, o) {
      const tg = u * s.len, Ls = s.L;
      let lo = 0, hi = N;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (Ls[m] < tg) lo = m; else hi = m; }
      bz(s.p, (lo + (tg - Ls[lo]) / ((Ls[hi] - Ls[lo]) || 1)) / N, o);
    }
    const perim = (a) => Math.ceil(Math.PI * (3 * (a[0] + a[1]) - Math.sqrt((3 * a[0] + a[1]) * (a[0] + 3 * a[1]))) + 2);

    /* geometry comes from the markup: the trails are the cubics the shape travels (spec §5.2) */
    const num = (e) => e.getAttribute('d').match(/-?[\d.]+/g).map(Number);
    function scene(key) {
      const st = root.querySelector('.how__stage--' + key);
      const q = (s) => st.querySelector(s), qa = (s) => Array.from(st.querySelectorAll(s));
      const tr = {}, lbl = [], pops = qa('.how__pop'), dots = (i) => Array.from(pops[i].querySelectorAll('circle:not(.how__ring)'));
      const ann = (c) => ({ g: q('.how__ann--' + c), l: q('.how__ann--' + c + ' .how__alead'), t: q('.how__an--' + c) });
      qa('.how__trail').forEach((p) => { tr[p.getAttribute('data-s')] = p; });
      qa('.how__lbl[data-k]').forEach((e) => { lbl[+e.getAttribute('data-k')] = e; });
      const sg = (x) => seg(num(tr[x])), rad = (e) => num(e).slice(2, 4), r0 = +q('.how__pulse').getAttribute('r');
      return {
        st: st, b: sg('b'), c: sg('c'), d: sg('d'), e: sg('e'), olen: perim(rad(q('.oval__mask'))), flen: perim(rad(q('.how__fmask'))),
        ring: [r0, r0 * 1.85], sr: +q('.how__s6seal').getAttribute('r'),
        lbl: lbl, nodes: [dots(0), dots(1), [q('.how__gate')], dots(2), dots(3), dots(4)],
        led: ann('ledger'), fl: ann('flag'), ko: q('.how__ko'), pops: pops, tr: tr, notch: qa('.how__notch'),
        home: q('.how__home'), out: q('.how__out'), deco: q('.how__deco'), oval: q('.oval__line'), omask: q('.oval__mask'),
        gate: q('.how__gate'), flash: q('.how__flash'), pulse: q('.how__pulse'), ffill: q('.how__ffill'),
        s6: q('.how__s6seal'), ripple: q('.how__ripple'), tick: q('.how__tick'), flag: q('.how__flag'), fmask: q('.how__fmask'),
        shape: q('.how__shape'), seal: q('.how__seal'), brk: q('.how__brk'), slot: q('.how__slot'),
        fade: qa('.how__lbl, .how__v, .how__res, .how__lab'), uls: qa('.how__ul'), res: q('.how__res'), lab: q('.how__lab')
      };
    }
    const SC = { d: scene('d'), m: scene('m') };
    const mqD = window.matchMedia('(min-width: 700px)');
    const mqHover = window.matchMedia('(hover: hover) and (pointer: fine)');

    /* cached writes; originals kept so still() can restore the markup */
    const touched = new Map();
    function rec(el) {
      if (!touched.has(el)) touched.set(el, { a: {}, s: {}, ca: {}, cs: {}, t: null, ct: null });
      return touched.get(el);
    }
    function A(el, n, v) {
      const r = rec(el);
      if (r.ca[n] === v) return;
      if (!(n in r.a)) r.a[n] = el.getAttribute(n);
      r.ca[n] = v; el.setAttribute(n, v);
    }
    function S(el, n, v) {
      const r = rec(el);
      if (r.cs[n] === v) return;
      if (!(n in r.s)) r.s[n] = el.style.getPropertyValue(n);
      r.cs[n] = v; el.style.setProperty(n, v);
    }
    function TX(el, v) {
      const r = rec(el);
      if (r.ct === v) return;
      if (r.t === null) r.t = el.textContent;
      r.ct = v; el.textContent = v;
    }
    function restore() {
      touched.forEach((r, el) => {
        for (const n in r.a) { if (r.a[n] === null) el.removeAttribute(n); else el.setAttribute(n, r.a[n]); }
        for (const n in r.s) el.style.setProperty(n, r.s[n]);
        if (r.t !== null) el.textContent = r.t;
      });
      touched.clear();
    }
    const r3 = (v) => Math.round(v * 1000) / 1000;
    const r1 = (v) => Math.round(v * 10) / 10;
    const w = (T, a, b) => (T <= a ? 0 : T >= b ? 1 : (T - a) / (b - a));
    const tri = (q, peak) => (q <= 0 || q >= 1 ? 0 : q < peak ? q / peak : (1 - q) / (1 - peak));
    const O = (el, v) => A(el, 'opacity', r3(v));
    const SO = (el, v) => S(el, 'opacity', String(r3(v)));
    const DW = (el, p) => A(el, 'stroke-dashoffset', r3(1 - p)); // draw-in of a pathLength=1 path
    const SCL = (el, v) => A(el, 'transform', 'scale(' + r3(v) + ')');

    /* Six diagram nodes form three actions in the list. */
    let onStep = -1, onAction = null, figS = null, vis = true;
    function mark(s, i, v) {
      s.st.classList.toggle('has-on', v);
      if (i < 0) return;
      s.lbl[i].classList.toggle('is-on', v);
      s.nodes[i].forEach((e) => e.classList.toggle('is-on', v));
    }
    function setStep(node, progress) {
      const scene = cur();
      if (node !== onStep || (node >= 0 && scene !== figS)) {
        if (figS) mark(figS, onStep, false);
        onStep = node;
        figS = node >= 0 ? scene : null;
        if (figS) mark(scene, node, true);
        const action = node >= 0 ? steps[Math.floor(node / 2)] : null;
        if (action !== onAction) {
          if (onAction) onAction.classList.remove('is-on');
          onAction = action;
          list.classList.toggle('has-on', Boolean(action));
          if (action) action.classList.add('is-on');
        }
      }
      if (onAction) {
        const fraction = (node % 2 + progress) / 2;
        S(onAction.querySelector('.how__bar'), 'transform', 'scaleX(' + r3(fraction) + ')');
      }
    }

    /* one frame: intro (it) + story (T, k); a pure function of its inputs */
    const P = { x: 0, y: 0 };
    let resKey = -1;
    function render(s, it, T, k, hov, t) {
      /* intro */
      DW(s.home, DR(w(it, 0, 900)));
      O(s.out, w(it, 300, 700));
      O(s.deco, w(it, 400, 900));
      s.pops.forEach((e, i) => SCL(e, OUT(w(it, 200 + 60 * i, 500 + 60 * i))));
      s.fade.forEach((e, i) => { i = 40 * Math.min(i, 8); SO(e, w(it, 350 + i, 650 + i)); });
      S(s.omask, 'stroke-dasharray', String(s.olen));
      S(s.omask, 'stroke-dashoffset', String(r1(s.olen * (1 - DR(w(it, 500, 1400))))));
      O(s.gate, w(it, 1200, 1400));
      A(s.oval, 'stroke-dashoffset', r1(-(t * 0.004) % 13));

      /* story: cycles of five passes. Passes 0-3 leave through the gate, one ledger mark each (pass 1 is flagged);
         pass 4 finds the ledger full and stops at the gate, the answer is signed and the ledger resets. */
      const j = k % 5, bl = j === 4, flagged = j === 1, row = flagged ? 2 : k % 3, m = bl ? 4 : j;
      const T2 = bl ? -1 : T, sT = bl ? T + 4700 : T;
      const clr = 1 - IO(bl ? w(T, 3600, 4200) : w(T, 8400, 9000));
      // read: underlines under row r
      s.uls.forEach((e, i) => {
        const on = (i >> 1) === row;
        S(e, 'transform', 'scaleX(' + (on ? r3(DR(w(T, 0, 300))) : 0) + ')');
        SO(e, on ? 1 - w(T, 700, 1000) : 1);
      });
      // trails
      const pa = DR(w(T, 150, 700)), ub = IO(w(T, 1100, bl ? 2000 : 2050)) * (bl ? 0.86 : 1);
      const uc = IO(w(T2, 2050, 3450)), ud = IO(w(T2, 4000, 5400)), ue = IO(w(T2, 5400, 6350)), pf = DR(w(T2, 7000, 7700));
      DW(s.tr.a, pa); O(s.tr.a, pa > 0 ? 1 - w(T, 700, 1000) : 0);
      DW(s.tr.b, ub); O(s.tr.b, ub > 0 ? 1 - (bl ? w(T, 2500, 2900) : w(T, 2050, 2350)) : 0);
      DW(s.tr.c, ud > 0 ? 1 + ud : uc); O(s.tr.c, uc > 0 && ud < 1 ? 1 : 0);
      DW(s.tr.d, ud); O(s.tr.d, ud > 0 ? 1 - w(T, 5400, 5900) : 0);
      DW(s.tr.e, ue); O(s.tr.e, ue > 0 ? clr : 0);
      DW(s.tr.f, pf); O(s.tr.f, pf > 0 ? clr : 0);
      // the shape: forms at S2, leaves by the gate, rounds the frontier, returns as a plan
      let op = 1, sc = 1;
      if (T < 1100) { op = OUT(w(T, 700, 1050)); sc = 0.6 + 0.4 * op; at(s.b, 0, P); }
      else if (bl) { at(s.b, ub - 0.06 * OUT(w(T, 2000, 2350)), P); op = 1 - w(T, 2500, 2900); }
      else if (T < 2050) at(s.b, ub, P);
      else if (T < 4000) at(s.c, uc, P);
      else if (T < 5400) at(s.d, ud, P);
      else { at(s.e, ue, P); op = 1 - w(T, 6350, 6650); }
      O(s.shape, op);
      if (op > 0) A(s.shape, 'transform', 'translate(' + r1(P.x) + ' ' + r1(P.y) + ')' + (sc < 1 ? ' scale(' + r3(sc) + ')' : ''));
      SCL(s.seal, OUT(w(T2, 1950, 2150)));
      DW(s.brk, DR(w(T2, 3450, 3700)));
      O(s.slot, w(T2, 3550, 3800));
      // S2 pulse
      const pq = w(T, 700, 1600);
      A(s.pulse, 'r', r1(s.ring[0] + (s.ring[1] - s.ring[0]) * OUT(pq)));
      O(s.pulse, pq > 0 && pq < 1 ? 1 - pq : 0);
      // gate; one ledger mark per exit. A full ledger blinks and the shape stops short.
      O(s.flash, Math.max(0.9 * tri(w(T, 1950, 2450), 0.4), 0.5 * tri(w(T2, 5300, 5700), 0.4)));
      const blink = bl ? clr * (1 - 0.7 * (tri(w(T, 2000, 2300), 0.5) + tri(w(T, 2300, 2600), 0.5))) : 1;
      s.notch.forEach((e, i) => { DW(e, i < m ? 1 : i === m ? DR(w(T, 1950, 2150)) : 0); O(e, blink); });
      // ledger note: drawn with the first mark
      const lv = j === 0 ? w(T, 2050, 2400) : 1;
      O(s.led.g, lv > 0 ? clr : 0); DW(s.led.l, DR(lv)); SO(s.led.t, clr * w(lv, 0.5, 1));
      TX(s.led.t, bl && T >= 2000 ? s.led.t.getAttribute('data-full') : 'Sent');
      // frontier
      O(s.ffill, w(T2, 3250, 3450) * (1 - w(T2, 4000, 4400)));
      const li = (q) => (q % 5 === 4 ? 3 : q % 5), cl = li(k), prev = k === 0 ? 0 : li(k - 1);
      TX(s.lab, LABS[T2 < 3400 ? prev : cl]);
      SO(s.lab, prev === cl ? 1 : T2 < 3400 ? 1 - w(T2, 3250, 3400) : w(T2, 3400, 3550));
      // fill from your own table, then tick or flag
      const val = flagged ? FLAGGED : RES[row];
      const n = T2 < 6350 ? 0 : Math.min(val.length, Math.floor((T2 - 6350) / 30) + 1);
      const key = (flagged ? 9 : row) * 100 + n;
      if (key !== resKey) { resKey = key; TX(s.res, n ? val.slice(0, n) + NB.repeat(val.length - n) : ''); }
      SO(s.res, clr);
      if (s.ko) O(s.ko, n ? clr : 0);
      const pt = flagged ? 0 : DR(w(T2, 6700, 6960)), pg = flagged ? DR(w(T2, 6700, 7050)) : 0;
      DW(s.tick, pt); O(s.tick, pt > 0 ? clr : 0);
      S(s.fmask, 'stroke-dasharray', String(s.flen));
      S(s.fmask, 'stroke-dashoffset', String(r1(s.flen * (1 - pg))));
      O(s.flag, pg > 0 ? clr : 0);
      const fv = flagged ? w(T2, 6950, 7250) : 0;
      O(s.fl.g, fv > 0 ? clr : 0); DW(s.fl.l, DR(fv)); SO(s.fl.t, clr * w(fv, 0.5, 1));
      // sign (on a stopped pass, right after the stop)
      SCL(s.s6, OUT(w(sT, 7600, 7800))); O(s.s6, clr);
      const rq = w(sT, 7600, 8200);
      A(s.ripple, 'r', r1(s.sr + (14 - s.sr) * OUT(rq)));
      O(s.ripple, rq > 0 && rq < 1 ? 1 - rq : 0);

      /* text sync; cleared while the figure is off-screen */
      if (it < INTRO || !vis) { setStep(-1, 0); return; }
      if (hov > -1) { setStep(hov, 1); return; }
      const q = (bl ? SEQB : SEQ).find((x) => T < x[1]);
      setStep(q[2], w(T, q[0], q[1]));
    }

    /* clock */
    let loop = null, lastT = 0, offset = POSE[2], paused = false, hov = -1;
    const cur = () => (mqD.matches ? SC.d : SC.m);
    function story(t) {
      const b = Math.max(0, t + offset), c = Math.floor(b / CYC), r = b - c * CYC, j = Math.min(4, Math.floor(r / L));
      return { k: c * 5 + j, T: r - j * L };
    }
    const base = (k) => Math.floor(k / 5) * CYC + (k % 5) * L;
    const poseK = (k) => (k % 5 === 4 ? k - 1 : k);
    function draw(t) {
      lastT = t;
      const st = story(t);
      render(cur(), INTRO, hov > -1 ? POSE[hov] : st.T, hov > -1 ? poseK(st.k) : st.k, hov, t);
    }
    function still() {
      restore(); resKey = -1;
      setStep(-1, 0);
      btn.hidden = true; hov = -1;
    }
    function setPaused(v) {
      paused = v;
      btn.setAttribute('aria-pressed', String(v));
      btn.setAttribute('aria-label', v ? 'Play animation' : 'Pause animation');
      btnT.textContent = v ? 'Play' : 'Pause';
      if (!loop) return;
      if (v) loop.stop(); else if (hov < 0) loop.start();
    }
    C.on(btn, 'click', () => setPaused(!paused));

    /* hover or keyboard focus on a step holds that step's pose; leaving resumes from it */
    function pose(i) {
      if (!loop || C.reduced()) return;
      hov = i; loop.stop(); resKey = -1; draw(lastT);
    }
    function release() {
      if (hov < 0) return;
      offset = base(poseK(story(lastT).k)) + POSE[hov] - lastT;
      hov = -1; resKey = -1;
      if (!paused) loop.start(); else draw(lastT);
    }
    steps.forEach((button) => {
      const node = Number(button.dataset.node);
      button.disabled = false;
      C.on(button, 'pointerenter', () => { if (mqHover.matches) pose(node); });
      C.on(button, 'focus', () => { if (button.matches(':focus-visible')) pose(node); });
      C.on(button, 'click', () => {
        resKey = -1;
        if (C.reduced()) {
          render(cur(), INTRO, POSE[node], 0, node, 0);
          return;
        }
        offset = base(poseK(story(lastT).k)) + POSE[node] - lastT;
        draw(lastT);
      });
    });
    C.on(list, 'pointerleave', () => { const a = document.activeElement; if (!(list.contains(a) && a.matches(':focus-visible'))) release(); });
    C.on(list, 'focusout', (e) => { if (!list.contains(e.relatedTarget)) release(); });

    C.on(mqD, 'change', () => { if (loop && !C.reduced()) { resKey = -1; draw(lastT); } });

    C.onReducedChange((r) => {
      if (r || !loop) return;
      offset = POSE[2] - lastT; resKey = -1;
      btn.hidden = false; setPaused(false);
    });


    C.fontsReady().then(() => {
      if (!C.reduced()) btn.hidden = false;
      const vm = { rootMargin: '0px 0px -15% 0px' };
      loop = C.loop(fig, draw, { still: still, rootMargin: vm.rootMargin });
      C.onInView(fig, () => { vis = true; }, () => { vis = false; if (!paused && hov < 0) { setStep(-1, 0); } }, vm);
      if (paused) loop.stop();
    });
  } catch (err) { console.error('[crypheon:how]', err); }
})();

/* ==== sections/preview/section.js ==== */
;(function () { 'use strict';
  try {
    const preview = document.getElementById('preview');
    if (!preview) return;

    const tabs = Array.from(preview.querySelectorAll('[role="tab"]'));
    const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));

    function select(i, focus) {
      tabs.forEach((t, j) => {
        const on = i === j;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        panels[j].hidden = !on;
        panels[j].classList.toggle('is-on', false);
      });
      // restart the reveal so each example plays in order: ask, then what leaves, then the answer
      void panels[i].offsetWidth;
      panels[i].classList.add('is-on');
      if (focus) tabs[i].focus();
    }

    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(i, false));
      t.addEventListener('keydown', (e) => {
        const k = e.key;
        let n = -1;
        if (k === 'ArrowRight') n = (i + 1) % tabs.length;
        else if (k === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
        else if (k === 'Home') n = 0;
        else if (k === 'End') n = tabs.length - 1;
        if (n > -1) { e.preventDefault(); select(n, true); }
      });
    });

    // play the first example when the section scrolls into view
    if ('IntersectionObserver' in window) {
      preview.classList.add('pv-wait');
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) { preview.classList.remove('pv-wait'); io.disconnect(); }
      }, { threshold: 0.35 });
      io.observe(preview.querySelector('.pv-flow'));
    }
  } catch (err) { console.error('[crypheon:preview]', err); }
})();

/* ==== sections/team/section.js ==== */
;(function () { 'use strict';
  try {
    // back-to-top button: visible everywhere except the first page
    (function () {
      const b = document.querySelector('[data-to-top]');
      if (!b) return;
      const upd = () => { b.classList.toggle('is-on', window.scrollY > window.innerHeight * 0.6); };
      window.addEventListener('scroll', upd, { passive: true });
      upd();
      b.addEventListener('click', (e) => {
        e.preventDefault();
        const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      });
    })();

    const dlg = document.getElementById('request');
    if (!dlg || typeof dlg.showModal !== 'function') return;
    const form = dlg.querySelector('form.lead');
    const done = dlg.querySelector('[data-lead-done]');
    const msg = dlg.querySelector('[data-lead-msg]');
    const title = dlg.querySelector('[data-lead-title]');
    const label = dlg.querySelector('[data-lead-label]');
    const intents = dlg.querySelectorAll('input[name="intent"]');
    const LABEL = { access: 'Request access', demo: 'Book a demo' };
    const H = document.documentElement;

    function setIntent(v) {
      v = LABEL[v] ? v : 'access';
      intents.forEach((r) => { r.checked = r.value === v; });
      label.textContent = LABEL[v];
      title.textContent = LABEL[v];
    }
    intents.forEach((r) => r.addEventListener('change', () => setIntent(r.value)));

    function open(showDone) {
      form.hidden = !!showDone;
      done.hidden = !showDone;
      if (!showDone) {
        form.querySelector('input[name="t"]').value = String(Date.now());
        form.querySelector('input[name="y"]').value = String(Math.round(window.scrollY));
      }
      H.classList.add('dlg-open');
      dlg.showModal();
      if (!showDone) {
        const f = form.querySelector('input[name="name"]');
        if (f) f.focus();
      }
    }
    dlg.addEventListener('close', () => { H.classList.remove('dlg-open'); });
    // keys that would scroll the page behind the pop-up. Home/End jump the cursor in a field instead
    // (on macOS they would otherwise scroll the page); arrows and space keep working in fields
    dlg.addEventListener('keydown', (e) => {
      const t = e.target;
      const inField = /^(INPUT|TEXTAREA)$/.test(t.tagName) && t.type !== 'radio';
      if (e.key === 'PageDown' || e.key === 'PageUp') { e.preventDefault(); return; }
      if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        if (inField && typeof t.setSelectionRange === 'function') {
          try { const p = e.key === 'Home' ? 0 : t.value.length; t.setSelectionRange(p, p); } catch (_) {}
        }
        return;
      }
      if (!inField && t.tagName !== 'BUTTON' && [' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) e.preventDefault();
    });
    dlg.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => dlg.close()));
    // click on the dimmed backdrop closes it
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

    // every "Request access" / "Book a demo" button opens the same form, with that choice selected
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[data-intent]');
      if (!a) return;
      e.preventDefault();
      setIntent(a.getAttribute('data-intent'));
      open(false);
    });

    // after sending, the server brings the visitor back here: return to their spot and say thank you
    const q = new URLSearchParams(location.search);
    const sent = q.get('sent');
    if (sent) {
      const y = parseInt(q.get('y') || '0', 10);
      if (y > 0) { H.style.scrollBehavior = 'auto'; window.scrollTo(0, y); H.style.scrollBehavior = ''; }
      if (sent === 'error') {
        msg.textContent = 'Something went wrong. Please write to hello@crypheon.com.';
      } else {
        msg.textContent = sent === 'demo'
          ? 'Thank you. We will be in touch to book your demo.'
          : 'Thank you. We will be in touch from hello@crypheon.com.';
      }
      if (history.replaceState) history.replaceState(null, '', location.pathname);
      open(true);
    }
  } catch (err) { console.error('[crypheon:team]', err); }
})();
