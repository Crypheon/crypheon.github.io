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
