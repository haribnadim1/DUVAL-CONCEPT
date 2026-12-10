// About page motion: the facade photo settles as it scrolls in, the manifesto lights up word by word,
// and the row of rooms slides sideways while its section is pinned (wide screens; phones swipe it).
const clamp = (v) => Math.min(1, Math.max(0, v));

export function initAbout(root) {
  root.classList.add('ab--js');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const hero = root.querySelector('[data-ab-hero]');
  const heroImg = hero?.querySelector('img');
  const man = root.querySelector('[data-ab-manifesto]');
  const words = [...root.querySelectorAll('.ab-w')];
  const inside = root.querySelector('[data-ab-inside]');
  const row = inside?.querySelector('.ab-inside__row');
  const wide = matchMedia('(min-width: 861px)');
  let dist = 0;

  function measure() {
    if (!inside) return;
    if (wide.matches) {
      dist = Math.max(0, row.scrollWidth - window.innerWidth);   // ends with the last room at the right margin
      inside.style.height = `calc(100svh + ${Math.round(dist)}px)`;
    } else {
      dist = 0;
      inside.style.height = '';
      row.style.transform = '';
    }
  }

  let lit = -1;
  function update() {
    const h = window.innerHeight;
    if (heroImg) {
      const r = hero.getBoundingClientRect();
      heroImg.style.setProperty('--s', (1 + 0.14 * clamp(r.top / h)).toFixed(4));
    }
    if (man) {
      const r = man.getBoundingClientRect();
      const p = clamp((h * 0.82 - r.top) / (r.height * 0.75));
      const on = Math.round(p * words.length);
      if (on !== lit) { lit = on; words.forEach((w, i) => w.classList.toggle('is-on', i < on)); }
    }
    if (dist) {
      const r = inside.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, r.height - h));
      row.style.transform = `translate3d(${(-p * dist).toFixed(1)}px, 0, 0)`;
    }
  }

  let queued = false;
  const tick = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; update(); }); };
  window.addEventListener('scroll', tick, { passive: true });
  window.addEventListener('resize', () => { measure(); tick(); });
  wide.addEventListener?.('change', () => { measure(); tick(); });
  // Image sizes are known from CSS (aspect ratios), but measure again once everything has loaded to be safe.
  window.addEventListener('load', () => { measure(); tick(); });
  measure();
  update();
}
