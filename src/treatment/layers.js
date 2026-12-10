// Scroll controllers for treatment pages (markup in markup.js):
//   initLayers: the pinned exploded tooth. Scroll position -> active part; the part glows, its label and tab light up.
//   initStory:  the 3D story beside "How it works" (stories/*.js). Which step is in view -> the story's progress.
// three.js loads only when one of these sections exists.

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Run scene.render while the element is on screen; `after` runs each frame too. */
function runWhileVisible(el, scene, after = () => {}) {
  let visible = false, running = false;
  const t0 = performance.now();
  const frame = (now) => {
    if (!visible) { running = false; return; }
    scene.render((now - t0) / 1000);
    after();
    requestAnimationFrame(frame);
  };
  new IntersectionObserver((e) => {
    visible = e[0].isIntersecting;
    if (visible && !running) { running = true; requestAnimationFrame(frame); }
  }, { rootMargin: '120px' }).observe(el);
  new ResizeObserver(() => scene.resize()).observe(el);
}

export async function initLayers(root) {
  const track = root.querySelector('.ly__track');
  const stage = root.querySelector('.ly__stage');
  const canvas = root.querySelector('.ly__canvas');
  const labels = [...root.querySelectorAll('.ly-label')];
  const tabs = [...root.querySelectorAll('.ly-tab')];
  const bars = tabs.map((t) => t.querySelector('.ly-tab__bar i'));
  const order = root.dataset.layers.split(',');
  const n = order.length;
  const merges = root.hasAttribute('data-merge');   // one extra scroll stage: the parts join into one tooth
  const join = merges ? JSON.parse(root.dataset.merge || '{}') : {};
  let active = -1, scene = null;

  const progress = () => {
    const r = track.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - stage.clientHeight));
  };

  function setActive(i) {
    if (i === active) return;
    active = i;
    labels.forEach((l, k) => l.classList.toggle('is-on', k === i));
    tabs.forEach((t, k) => { t.classList.toggle('is-on', k === i); t.setAttribute('aria-current', k === i ? 'step' : 'false'); });
    scene?.setActive(i);
  }

  function onScroll() {
    const seg = progress() * (merges ? n + 1 : n);
    setActive(Math.min(n - 1, Math.floor(seg)));
    bars.forEach((b, k) => { b.style.transform = `scaleX(${clamp(seg - k).toFixed(3)})`; });
    scene?.setSpread(1 + 0.1 * Math.sin(Math.PI * clamp(seg - active)));
    if (merges) { const m = clamp((seg - n) / 0.75); scene?.setMerge(m * m * (3 - 2 * m)); }
  }

  tabs.forEach((t, k) => t.addEventListener('click', () => {
    const top = track.getBoundingClientRect().top + window.scrollY;
    const range = track.offsetHeight - stage.clientHeight;
    window.scrollTo({ top: top + range * ((k + 0.5) / (merges ? n + 1 : n)), behavior: reduced() ? 'auto' : 'smooth' });
  }));

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  try {
    const { createLayersScene } = await import('./layers-scene.js');
    scene = await createLayersScene(canvas, order, { layout: root.dataset.layout, accent: root.dataset.accent, join, reduced: reduced() });
  } catch (err) { console.error(err); }
  if (!scene) { root.classList.add('no-3d'); return; }
  scene.setActive(active);
  root.classList.add('is-3d');

  runWhileVisible(canvas, scene, () => {
    const a = scene.anchors();
    const fade = merges ? (1 - Math.min(1, scene.merged() * 2.5)).toFixed(3) : '';
    labels.forEach((l, k) => { l.style.transform = `translate3d(${a[k].x.toFixed(1)}px, ${a[k].y.toFixed(1)}px, 0)`; l.style.opacity = fade; });
  });
}

export async function initStory(root) {
  const canvas = root.querySelector('.sm__canvas');
  const steps = [...root.querySelectorAll('.sm-step')];
  let scene = null;

  // Continuous step value: which step's middle has passed the reading line, plus how far towards the next one.
  function value() {
    const mid = window.innerHeight * (window.matchMedia('(max-width: 760px)').matches ? 0.74 : 0.5);   // on phones the 3D panel covers the top
    const c = steps.map((el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; });
    if (mid <= c[0]) return 0;
    for (let k = 0; k < c.length - 1; k++) if (mid < c[k + 1]) return k + (mid - c[k]) / (c[k + 1] - c[k]);
    return c.length - 1;
  }
  let current = -1;
  function onScroll() {
    const v = value();
    scene?.setProgress(v);
    const k = Math.round(v);
    if (k !== current) { current = k; steps.forEach((s, i) => s.classList.toggle('is-on', i === k)); }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  try {
    const { createStoryScene } = await import('./story-scene.js');
    scene = await createStoryScene(canvas, root.dataset.story, { accent: root.dataset.accent, reduced: reduced() });
  } catch (err) { console.error(err); }
  if (!scene) { root.classList.add('no-3d'); return; }
  root.classList.add('is-3d');
  onScroll();
  runWhileVisible(canvas, scene);
}
