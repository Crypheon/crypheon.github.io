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
