// Scroll controller for the pinned "layers" section (markup in src/treatment/markup.js).
// Scroll position -> active layer: the layer lights up, its label turns gold, the card swaps and its tab fills.
// The 3D scene (layers-scene.js) loads with three.js only on pages that have this section.

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export async function initLayers(root) {
  const track = root.querySelector('.ly__track');
  const stage = root.querySelector('.ly__stage');
  const canvas = root.querySelector('.ly__canvas');
  const labels = [...root.querySelectorAll('.ly-label')];
  const panels = [...root.querySelectorAll('.ly-panel')];
  const tabs = [...root.querySelectorAll('.ly-tab')];
  const bars = tabs.map((t) => t.querySelector('.ly-tab__bar i'));
  const looks = root.dataset.layers.split(',');
  const n = looks.length;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let active = -1;
  let scene = null;
  let visible = true;

  const progress = () => {
    const r = track.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - stage.clientHeight));
  };

  function setActive(i) {
    if (i === active) return;
    const prev = active;
    active = i;
    root.style.setProperty('--active', i);
    labels.forEach((l, k) => l.classList.toggle('is-on', k === i));
    tabs.forEach((t, k) => { t.classList.toggle('is-on', k === i); t.setAttribute('aria-pressed', String(k === i)); });
    // Card: the old panel slides out, the new one in
    panels.forEach((p, k) => {
      if (k === i) { p.hidden = false; p.classList.remove('is-out'); requestAnimationFrame(() => p.classList.add('is-in')); }
      else if (k === prev) { p.classList.remove('is-in'); p.classList.add('is-out'); setTimeout(() => { if (active !== k) p.hidden = true; }, 420); }
      else { p.hidden = true; p.classList.remove('is-in', 'is-out'); }
    });
    scene?.setActive(i);
  }

  function onScroll() {
    const p = progress();
    const seg = p * n;
    setActive(Math.min(n - 1, Math.floor(seg)));
    bars.forEach((b, k) => { b.style.transform = `scaleX(${clamp(seg - k).toFixed(3)})`; });
    scene?.setSpread(1 + 0.12 * Math.sin(Math.PI * clamp(seg - active)));   // a gentle breath between layers
  }

  // Tabs jump to their layer
  tabs.forEach((t, k) => t.addEventListener('click', () => {
    const top = track.getBoundingClientRect().top + window.scrollY;
    const range = track.offsetHeight - stage.clientHeight;
    window.scrollTo({ top: top + range * ((k + 0.5) / n), behavior: reduced ? 'auto' : 'smooth' });
  }));

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  setActive(Math.max(0, active));

  // 3D layers
  try {
    const { createLayersScene } = await import('./layers-scene.js');
    scene = createLayersScene(canvas, looks.map((look) => ({ look })), { reduced });
  } catch (err) { console.error(err); }
  if (!scene) { root.classList.add('no-3d'); return; }
  scene.setActive(active);
  root.classList.add('is-3d');

  new IntersectionObserver((e) => { visible = e[0].isIntersecting; if (visible) loop(); }, { rootMargin: '100px' }).observe(stage);
  new ResizeObserver(() => scene.resize()).observe(canvas);

  const t0 = performance.now();
  let running = false;
  function loop() {
    if (running) return;
    running = true;
    const frame = (now) => {
      if (!visible) { running = false; return; }
      scene.render((now - t0) / 1000);
      placeLabels();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  // Labels follow the floating layers
  function placeLabels() {
    const a = scene.anchors();
    labels.forEach((l, k) => { l.style.transform = `translate3d(${a[k].x.toFixed(1)}px, ${a[k].y.toFixed(1)}px, 0)`; });
  }
}
