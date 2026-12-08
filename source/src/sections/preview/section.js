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
