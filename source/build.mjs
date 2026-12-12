#!/usr/bin/env node
// Crypheon site build (specs/00-scaffold.md §6). Plain Node >= 18, node: built-ins only.
// Usage: node build.mjs          build into dist/
//        node build.mjs --check  assemble and validate without writing
//        node build.mjs --out qa/out-<block>   build into another folder (parallel block work)
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, 'src');
const OUT_I = process.argv.indexOf('--out');
const DIST = OUT_I > -1 && process.argv[OUT_I + 1] ? path.resolve(ROOT, process.argv[OUT_I + 1]) : path.join(ROOT, 'dist');
const CHECK = process.argv.includes('--check');
const PROD = process.argv.includes('--prod'); // launch build: refuses preview-mode leftovers

const errors = [];
const warnings = [];
const fail = (msg) => { errors.push(msg); };
const read = (p) => fs.readFileSync(p, 'utf8');
const rel = (p) => path.relative(SRC, p).split(path.sep).join('/');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function die() {
  for (const e of errors) console.error('  error: ' + e);
  console.error(`build failed (${errors.length} error${errors.length === 1 ? '' : 's'})`);
  process.exit(1);
}

// ---------- 2. config ----------
const configSrc = read(path.join(SRC, 'config.js'));
let CFG;
try {
  const sandbox = { window: {} };
  vm.runInNewContext(configSrc, sandbox, { filename: 'config.js' });
  CFG = sandbox.window.CRY_CONFIG;
  if (!CFG || typeof CFG !== 'object') throw new Error('window.CRY_CONFIG is not defined');
} catch (e) { fail('config.js: ' + e.message); die(); }

// ---------- 3. template ----------
const template = read(path.join(SRC, 'template.html'));
const sectionIds = [...template.matchAll(/<!--\s*@section:([a-z0-9-]+)\s*-->/g)].map((m) => m[1]);
if (!sectionIds.length) fail('template.html has no @section slots');

// ---------- 4. slots ----------
let html = template.replace(/<!--\s*@section:([a-z0-9-]+)\s*-->/g, (_, id) => {
  const f = path.join(SRC, 'sections', id, 'section.html');
  if (!fs.existsSync(f)) { fail(`missing sections/${id}/section.html`); return ''; }
  return `<!-- section:${id} -->\n${read(f).trim()}\n<!-- /section:${id} -->`;
});
html = html.replace(/<!--\s*@partial:([a-z0-9-]+)\/([a-z0-9-]+)\s*-->/g, (_, id, name) => {
  const f = path.join(SRC, 'sections', id, name + '.html');
  if (!fs.existsSync(f)) { fail(`missing sections/${id}/${name}.html`); return ''; }
  return `<!-- section:${id}/${name} -->\n${read(f).trim()}\n<!-- /section:${id}/${name} -->`;
});

// ---------- 5. build-time tokens ----------
const allowedUrls = new Set(Object.values(CFG.research || {}));
// A config link with no URL (or stub:true) renders as a stub: href="#", data-stub, a quiet "soon".
function linkFor(item, labelOverride, cls) {
  const label = esc(labelOverride || item.label);
  const c = esc(cls || 'social');
  if (item.stub || !item.url) {
    return `<a class="${c}" href="#" data-stub aria-disabled="true">${label}<span class="soon"> soon</span></a>`;
  }
  allowedUrls.add(item.url);
  return `<a class="${c}" href="${esc(item.url)}" rel="me noopener" target="_blank">${label}</a>`;
}
for (const s of CFG.socials || []) if (s.url && !s.stub) allowedUrls.add(s.url);
for (const k of ['paper', 'benchmark']) if (CFG[k] && CFG[k].url && !CFG[k].stub) allowedUrls.add(CFG[k].url);

html = html.replace(/\{\{([^{}]*)\}\}/g, (whole, inner) => {
  const t = inner.trim();
  let m;
  if ((m = /^cfg:([A-Za-z0-9_.]+)$/.exec(t))) {
    const v = m[1].split('.').reduce((o, k) => (o == null ? undefined : o[k]), CFG);
    if (typeof v !== 'string' && typeof v !== 'number') { fail(`{{${t}}}: not a string/number in config`); return ''; }
    return esc(v);
  }
  if ((m = /^social:([a-z0-9]+)$/.exec(t))) {
    const s = (CFG.socials || []).find((x) => x.key === m[1]);
    if (!s) { fail(`{{${t}}}: no such social in config`); return ''; }
    return linkFor(s);
  }
  if (t === 'paper') {
    if (!CFG.paper) { fail('{{paper}}: cfg.paper missing'); return ''; }
    return linkFor(CFG.paper, CFG.paper.venue || CFG.paper.label);
  }
  if ((m = /^benchmark(?::([a-z_-]+))?$/.exec(t))) {
    if (!CFG.benchmark) { fail('{{benchmark}}: cfg.benchmark missing'); return ''; }
    return linkFor(CFG.benchmark, null, m[1] || 'social');
  }
  if ((m = /^member:([a-z0-9]+)$/.exec(t))) {
    const b = (CFG.memberships || []).find((x) => x.key === m[1]);
    if (!b) { fail(`{{${t}}}: no such membership in config`); return ''; }
    if (b.img) {
      if (!fs.existsSync(path.join(SRC, b.img))) { fail(`{{${t}}}: badge file src/${b.img} is missing`); return ''; }
      const wh = b.width && b.height ? ` width="${esc(b.width)}" height="${esc(b.height)}"` : '';
      return `<img class="footer__badge" src="${esc(b.img)}" alt="${esc(b.label)}"${wh}>`;
    }
    return `<span class="footer__member">${esc(b.label)}</span>`;
  }
  if ((m = /^memberlegal:([a-z0-9]+)$/.exec(t))) {
    const b = (CFG.memberships || []).find((x) => x.key === m[1]);
    if (!b) { fail(`{{${t}}}: no such membership in config`); return ''; }
    return b.img && b.legal ? `<p class="footer__tm">${esc(b.legal)}</p>` : '';
  }
  if ((m = /^mailto:([a-z0-9]+)$/.exec(t))) {
    const e = CFG.emails && CFG.emails[m[1]];
    if (!e) { fail(`{{${t}}}: no such email in config`); return ''; }
    return `<a href="mailto:${esc(e)}">${esc(e)}</a>`;
  }
  fail(`unknown build token ${whole}`);
  return '';
});

// ---------- 6. styles ----------
const cssParts = [path.join(SRC, 'base/fonts.css'), path.join(SRC, 'base/tokens.css'), path.join(SRC, 'base/base.css')];
for (const id of sectionIds) {
  const f = path.join(SRC, 'sections', id, 'section.css');
  if (fs.existsSync(f)) cssParts.push(f);
}
const cssSrc = cssParts.map((f) => `/* ==== ${rel(f)} ==== */\n${read(f).trim()}\n`).join('\n');
// Light, safe minification: comments out, whitespace collapsed, no spaces around { } ; , > or after ':'.
// Spaces inside values and before ':' stay, so calc() and descendant combinators (`.a :hover`) survive.
const minCss = (src) => src
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\s+/g, ' ')
  .replace(/\s*([{};,>])\s*/g, '$1')
  .replace(/:\s+/g, ':')
  .replace(/;}/g, '}')
  .trim() + '\n';
const css = minCss(cssSrc);
const cssBySection = {};
for (const f of cssParts) cssBySection[rel(f)] = Buffer.byteLength(minCss(read(f)));

// ---------- 7. scripts ----------
const jsSizes = {};
let js = `/* ==== config.js ==== */\n${configSrc.trim()}\n\n/* ==== base/shared.js ==== */\n${read(path.join(SRC, 'base/shared.js')).trim()}\n`;
jsSizes['base/shared.js'] = Buffer.byteLength(read(path.join(SRC, 'base/shared.js')));
for (const id of sectionIds) {
  const f = path.join(SRC, 'sections', id, 'section.js');
  if (!fs.existsSync(f)) continue;
  const body = read(f);
  jsSizes[id] = Buffer.byteLength(body);
  const indented = body.trim().split('\n').map((l) => (l ? '    ' + l : l)).join('\n');
  js += `\n/* ==== sections/${id}/section.js ==== */\n;(function () { 'use strict';\n  try {\n${indented}\n  } catch (err) { console.error('[crypheon:${id}]', err); }\n})();\n`;
}

// A returning browser should request the matching styles and script with each page revision.
for (const [file, contents] of [['styles.css', css], ['app.js', js]]) {
  const version = createHash('sha256').update(contents).digest('hex').slice(0, 12);
  html = html.replace(`="${file}"`, `="${file}?v=${version}"`);
}

// ---------- 10. validation ----------
{
  // unique ids
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const seen = new Set();
  for (const id of ids) { if (seen.has(id)) fail(`duplicate id "${id}"`); seen.add(id); }
  // exactly one h1
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) fail(`expected exactly one <h1>, found ${h1}`);
  // aria targets
  for (const m of html.matchAll(/aria-(?:labelledby|describedby|controls)="([^"]+)"/g)) {
    for (const ref of m[1].split(/\s+/)) if (ref && !seen.has(ref)) fail(`aria reference to missing id "${ref}"`);
  }
  // in-page hrefs
  for (const m of html.matchAll(/href="#([^"]*)"/g)) {
    const t = m[1];
    if (t === '' || t === 'main') continue;
    if (!seen.has(t)) fail(`href="#${t}" has no target`);
  }
  // external URLs
  const okHost = /^https?:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|crypheon\.com)(\/|$)/i;
  const checkUrl = (u, where) => {
    u = u.trim().replace(/^['"]|['"]$/g, '');
    if (!/^([a-z][a-z0-9+.-]*:)?\/\//i.test(u)) return; // relative, #, data:, mailto: etc.
    if (okHost.test(u) || allowedUrls.has(u)) return;
    fail(`external URL not allowed in ${where}: ${u}`);
  };
  for (const m of html.matchAll(/\s(?:src|href)=["']([^"']+)["']/g)) checkUrl(m[1], 'index.html');
  const urlRe = /url\(\s*(['"]?)([^'")]+)\1\s*\)/g;
  for (const m of css.matchAll(urlRe)) checkUrl(m[2], 'styles.css');
  for (const m of js.matchAll(urlRe)) checkUrl(m[2], 'app.js');
  for (const m of js.matchAll(/\b(?:src|href)\s*=\s*['"]([^'"]+)['"]/g)) checkUrl(m[1], 'app.js');
  // forbidden APIs
  for (const bad of ['fetch(', 'XMLHttpRequest', 'sendBeacon', 'WebSocket', 'import(', 'eval(']) {
    if (js.includes(bad)) fail(`app.js contains forbidden "${bad}"`);
  }
  if (PROD) {
    const inbox = CFG.emails?.hello;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inbox || '') || !html.includes(`href="mailto:${esc(inbox)}"`)) {
      fail('--prod: the page must show the configured contact email');
    }
    // Request access and Book a demo open the contact form, which posts to the lead receiver (DEPLOY.md)
    if (!/<form class="lead" action="\/api\/lead" method="post"/.test(html) || !html.includes('href="#request" data-intent="access"')) {
      fail('--prod: Request access must open the request form that posts to /api/lead');
    }
  }
  // forbidden words (BRIEF §2)
  const lower = html.toLowerCase();
  for (const w of ['encrypt', 'safe and verified', 'provably private', 'the only private way', 'empty corner', 'powered by', 'partner of']) {
    if (lower.includes(w)) fail(`index.html contains forbidden phrase "${w}"`);
  }
  // section roots
  for (const id of sectionIds) {
    const re = new RegExp(`<section id="${id}" class="sec sec--${id}(?: [a-z0-9_-]+)*" data-theme="(dark|light)" aria-labelledby="${id}-title"`);
    if (!re.test(html)) fail(`sections/${id}/section.html: root element does not match the contract`);
  }
}

// ---------- 11. report ----------
const KB = 1024;
const budgets = { 'base/shared.js': 10 * KB, hero: 36 * KB, preview: 45 * KB, how: 16 * KB, problem: 10 * KB, team: 10 * KB };
const jsTotal = Buffer.byteLength(js);
for (const [k, v] of Object.entries(jsSizes)) {
  const b = budgets[k] || 8 * KB;
  if (v > b) warnings.push(`${k} JS ${v} B exceeds budget ${b} B`);
  else if (v > 0.9 * b) warnings.push(`${k} JS ${v} B is above 90% of budget ${b} B`);
}
if (jsTotal > 150 * KB) fail(`app.js is ${jsTotal} B (> 150 KB)`);
else if (jsTotal > 135 * KB) warnings.push(`app.js ${jsTotal} B is above 90% of 150 KB`);
const cssTotal = Buffer.byteLength(css);
if (cssTotal > 90 * KB) warnings.push(`styles.css ${cssTotal} B (minified) exceeds 90 KB`);
for (const [k, v] of Object.entries(cssBySection)) if (k.startsWith('sections/') && v > 16 * KB) warnings.push(`${k} ${v} B (minified) exceeds the 16 KB per-section CSS budget`);

if (errors.length) die();

if (!CHECK) {
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });
  fs.writeFileSync(path.join(DIST, 'index.html'), html);
  fs.writeFileSync(path.join(DIST, 'styles.css'), css);
  fs.writeFileSync(path.join(DIST, 'app.js'), js);
  fs.writeFileSync(path.join(DIST, 'CNAME'), 'crypheon.com\n');
  if (fs.existsSync(path.join(SRC, 'privacy.html'))) fs.copyFileSync(path.join(SRC, 'privacy.html'), path.join(DIST, 'privacy.html'));
  if (fs.existsSync(path.join(SRC, 'assets'))) fs.cpSync(path.join(SRC, 'assets'), path.join(DIST, 'assets'), { recursive: true });
  for (const id of sectionIds) {
    const a = path.join(SRC, 'sections', id, 'assets');
    if (fs.existsSync(a)) fs.cpSync(a, path.join(DIST, 'assets', id), { recursive: true });
  }
}

const pad = (s, n) => String(s).padEnd(n);
console.log(CHECK ? 'check ok' : 'built dist/');
console.log(`  ${pad('index.html', 22)}${Buffer.byteLength(html)} B`);
console.log(`  ${pad('styles.css', 22)}${cssTotal} B`);
console.log(`  ${pad('app.js', 22)}${jsTotal} B`);
for (const [k, v] of Object.entries(jsSizes)) console.log(`    ${pad(k, 20)}${v} B`);
console.log(`  css by part (minified)`);
for (const [k, v] of Object.entries(cssBySection)) console.log(`    ${pad(k.replace(/^sections\//, '').replace(/\/section\.css$/, ''), 20)}${v} B`);
for (const w of warnings) console.warn('  warning: ' + w);
