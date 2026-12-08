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
