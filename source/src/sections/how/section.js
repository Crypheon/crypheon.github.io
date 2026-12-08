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
