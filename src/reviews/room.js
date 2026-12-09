// The reviews lounge: patient videos on a curved row in front of the clinic's own lounge. The row is a loop:
// after the last video comes the first again, in both directions.
// Plain DOM + CSS 3D, no library. Only the video in the middle loads and plays; the others show a still.
// While a video plays, its colours spill onto the room (sampled from a tiny canvas a few times a second).

const SPACING = 0.98;  // gap to the first neighbour, in card widths
const SPREAD = 0.6;    // gap between the further cards, in card widths
const DEPTH = 0.5;     // how far each step back goes, in card widths
const TURN = 16;       // degrees each side card turns toward the middle
const VISIBLE = 3.4;   // cards further than this fade out
const NEUTRAL = [196, 178, 150];   // warm lamp light when nothing is playing

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mod = (v, n) => ((v % n) + n) % n;
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function initRoom(root) {
  const cards = [...root.querySelectorAll('.rm-card')];
  const n = cards.length;
  if (!n) return;
  const empty = root.hasAttribute('data-placeholder');
  const full = root.hasAttribute('data-full');   // the lounge is the whole page: wheel and keys drive it
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = root.querySelector('.rm-stage');
  const bg = root.querySelector('.rm-bg');
  const videos = cards.map((c) => c.querySelector('video'));
  const thumbs = [...root.querySelectorAll('.rm-thumb')];
  const ui = {
    play: root.querySelector('.rm-play'),
    sound: root.querySelector('.rm-sound'),
    title: root.querySelector('.rm-title'),
    by: root.querySelector('.rm-by'),
    time: root.querySelector('.rm-time'),
    prev: root.querySelector('.rm-nav--prev'),
    next: root.querySelector('.rm-nav--next'),
  };

  let pos = empty ? Math.floor(n / 2) : 0;   // where the row is (float, unbounded: the row loops)
  let target = pos;                           // where it is heading (whole number, unbounded)
  let active = -1;
  let visible = false;
  let paused = reduce;      // user paused (or reduced motion: never autoplay)
  let soundOn = false;
  let raf = 0;

  // ---------- Layout ----------
  let W = 1;
  const measure = () => { W = cards[0].offsetWidth || 1; };

  function layout() {
    // Cards fade out before they reach the far side of the loop, then reappear on the other end.
    const edge = Math.min(VISIBLE + 0.4, n / 2 - 0.1);
    for (let i = 0; i < n; i++) {
      let d = mod(i - pos, n);
      if (d > n / 2) d -= n;
      const ad = Math.abs(d), s = Math.sign(d);
      const x = s * (Math.min(ad, 1) * SPACING + Math.max(ad - 1, 0) * SPREAD) * W;
      const z = -Math.min(ad, 4) * DEPTH * W;
      const rot = -clamp(d, -1.6, 1.6) * TURN;
      const st = cards[i].style;
      st.transform = `translate3d(${x.toFixed(1)}px,0,${z.toFixed(1)}px) rotateY(${rot.toFixed(2)}deg)`;
      const op = clamp((edge - ad) / 0.5, 0, 1);
      st.opacity = op.toFixed(3);
      st.zIndex = String(100 - Math.round(ad * 10));
      st.setProperty('--dim', Math.min(ad * 0.22, 0.6).toFixed(3));
      st.visibility = op <= 0 ? 'hidden' : 'visible';
    }
  }

  // ---------- Videos ----------
  function load(i) {
    const v = videos[i];
    if (v && !v.getAttribute('src')) { v.src = v.dataset.src; v.preload = 'auto'; }
  }
  function unload(i) {
    const v = videos[i];
    if (!v || !v.getAttribute('src')) return;
    v.pause();
    v.removeAttribute('src');
    v.load();
    cards[i].classList.remove('is-playing');
  }

  function play() {
    const v = videos[active];
    if (!v || paused || !visible) return;
    load(active);
    v.muted = !soundOn;
    v.play().catch(() => {
      // Sound blocked until the visitor interacts: fall back to muted.
      if (!v.muted) { soundOn = false; v.muted = true; syncSound(); v.play().catch(() => {}); }
    });
  }

  function setActive(i) {
    if (i === active) return;
    const was = active;
    active = i;
    cards.forEach((c, k) => c.classList.toggle('is-active', k === i));
    thumbs.forEach((t, k) => t.classList.toggle('is-on', k === i));
    thumbs[i]?.setAttribute('aria-current', 'true');
    thumbs.forEach((t, k) => k !== i && t.removeAttribute('aria-current'));
    if (empty) return;
    if (was >= 0) { videos[was]?.pause(); if (videos[was]) videos[was].currentTime = 0; }
    // Keep at most the active video and its neighbours in memory.
    videos.forEach((_, k) => { const g = mod(k - i, n); if (Math.min(g, n - g) > 1) unload(k); });
    const hit = cards[i].querySelector('button');
    if (ui.title) ui.title.textContent = hit.dataset.title;
    if (ui.by) ui.by.textContent = hit.dataset.by;
    if (ui.time) ui.time.textContent = '0:00';
    play();
  }

  /** Move to a position on the loop (any whole number). */
  function go(t) {
    target = Math.round(t);
    setActive(mod(target, n));
    kick();
  }
  /** Bring card i to the middle the short way round. */
  function goTo(i) {
    let g = mod(i - target, n);
    if (g > n / 2) g -= n;
    go(target + g);
  }

  videos.forEach((v, i) => {
    if (!v) return;
    v.addEventListener('playing', () => { cards[i].classList.add('is-playing'); syncPlay(); });
    v.addEventListener('pause', syncPlay);
    v.addEventListener('timeupdate', () => {
      if (i === active && ui.time && v.duration) ui.time.textContent = fmt(Math.max(0, v.duration - v.currentTime));
    });
    // One story ends, the next one starts.
    v.addEventListener('ended', () => { if (i === active) go(target + 1); });
  });

  function syncPlay() {
    if (!ui.play) return;
    const v = videos[active];
    const playing = v && !v.paused;
    ui.play.dataset.state = playing ? 'playing' : 'paused';
    ui.play.setAttribute('aria-label', playing ? 'Pause' : 'Play');
  }
  function syncSound() {
    if (!ui.sound) return;
    ui.sound.setAttribute('aria-pressed', String(soundOn));
    ui.sound.setAttribute('aria-label', soundOn ? 'Turn sound off' : 'Turn sound on');
    root.classList.toggle('is-sound', soundOn);
  }

  ui.play?.addEventListener('click', () => {
    const v = videos[active];
    if (!v) return;
    if (v.paused) { paused = false; play(); } else { paused = true; v.pause(); }
  });
  ui.sound?.addEventListener('click', () => {
    soundOn = !soundOn;
    const v = videos[active];
    if (v) v.muted = !soundOn;
    if (soundOn && v?.paused) { paused = false; play(); }
    syncSound();
  });
  ui.prev?.addEventListener('click', () => go(target - 1));
  ui.next?.addEventListener('click', () => go(target + 1));
  thumbs.forEach((t, i) => t.addEventListener('click', () => goTo(i)));

  // A side card brings itself to the middle; the middle one turns the sound on (or plays/pauses).
  cards.forEach((c, i) => c.querySelector('button')?.addEventListener('click', (e) => {
    if (moved) { e.preventDefault(); return; }
    if (i !== active) { goTo(i); return; }
    if (!soundOn) ui.sound?.click(); else ui.play?.click();
  }));

  (full ? window : root).addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key;
    if (k === 'ArrowLeft' || (full && k === 'ArrowUp')) { e.preventDefault(); go(target - 1); }
    else if (k === 'ArrowRight' || (full && k === 'ArrowDown')) { e.preventDefault(); go(target + 1); }
    else if (full && k === ' ' && !e.target.closest?.('button, a')) { e.preventDefault(); ui.play?.click(); }
  });

  // ---------- Drag and sideways wheel ----------
  let drag = null, moved = false;
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, pos, t: performance.now(), vx: 0, lx: e.clientX, id: e.pointerId, on: false };
    moved = false;
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.on) {
      if (Math.abs(dx) < 6) return;
      if (Math.abs(e.clientY - drag.y) > Math.abs(dx)) { drag = null; return; }   // vertical: let the page scroll
      drag.on = true; moved = true;
      stage.setPointerCapture?.(e.pointerId);
      root.classList.add('is-dragging');
    }
    const now = performance.now();
    drag.vx = (e.clientX - drag.lx) / Math.max(now - drag.t, 1);
    drag.lx = e.clientX; drag.t = now;
    target = pos = drag.pos - dx / (W * SPACING);
    layout();
  });
  const endDrag = (e) => {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    const wasOn = drag.on, fling = drag.vx * 180 / (W * SPACING);
    drag = null;
    root.classList.remove('is-dragging');
    if (wasOn) go(pos - fling);
    setTimeout(() => { moved = false; }, 0);
  };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  stage.addEventListener('touchmove', (e) => { if (drag?.on) e.preventDefault(); }, { passive: false });

  // Wheel: sideways always turns the row. When the lounge is the whole page, up/down turns it too.
  // One notch or one trackpad swipe moves one video (a swipe's tail is ignored until it calms down).
  let wheelLock = 0, wheelQuiet = 0;
  (full ? root : stage).addEventListener('wheel', (e) => {
    const horiz = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    if (!full && !horiz) return;   // vertical wheel scrolls the page
    const d = horiz ? e.deltaX : e.deltaY;
    e.preventDefault();
    const now = performance.now();
    const calm = now - wheelQuiet > 160;
    wheelQuiet = now;
    if (Math.abs(d) < 4 || !(calm || (now >= wheelLock && Math.abs(d) > 40))) return;
    wheelLock = now + 420;
    go(target + Math.sign(d));
  }, { passive: false });

  // ---------- Room light and parallax ----------
  const sample = document.createElement('canvas');
  sample.width = 8; sample.height = 14;
  const sctx = sample.getContext('2d', { willReadFrequently: true });
  const glow = { l: [...NEUTRAL], r: [...NEUTRAL], tl: [...NEUTRAL], tr: [...NEUTRAL] };
  let lastSample = 0;
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };

  function sampleVideo(now) {
    if (now - lastSample < 180) return;
    lastSample = now;
    const v = videos[active];
    if (!v || v.paused || v.readyState < 2) { glow.tl = [...NEUTRAL]; glow.tr = [...NEUTRAL]; return; }
    try {
      sctx.drawImage(v, 0, 0, 8, 14);
      const px = sctx.getImageData(0, 0, 8, 14).data;
      const L = [0, 0, 0], R = [0, 0, 0];
      for (let y = 0; y < 14; y++) for (let x = 0; x < 8; x++) {
        const k = (y * 8 + x) * 4, side = x < 4 ? L : R;
        side[0] += px[k]; side[1] += px[k + 1]; side[2] += px[k + 2];
      }
      // Lift dark frames a little so the room never goes muddy.
      glow.tl = L.map((c) => Math.min(255, c / 56 * 1.15 + 18));
      glow.tr = R.map((c) => Math.min(255, c / 56 * 1.15 + 18));
    } catch { /* not ready */ }
  }

  root.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = root.getBoundingClientRect();
    ptr.tx = (e.clientX - r.left) / r.width - 0.5;
    ptr.ty = (e.clientY - r.top) / r.height - 0.5;
  });
  root.addEventListener('pointerleave', () => { ptr.tx = 0; ptr.ty = 0; });

  const rgb = (c) => `rgb(${c[0] | 0} ${c[1] | 0} ${c[2] | 0})`;

  // ---------- Loop (runs only while the room is on screen) ----------
  function frame(now) {
    raf = 0;
    if (!drag?.on) {
      const k = reduce ? 1 : 0.14;
      pos += (target - pos) * k;
      if (Math.abs(target - pos) < 0.0005) pos = target;
      layout();
    }
    if (!empty) sampleVideo(now);
    const e = reduce ? 1 : 0.06;
    for (let j = 0; j < 3; j++) {
      glow.l[j] += (glow.tl[j] - glow.l[j]) * e;
      glow.r[j] += (glow.tr[j] - glow.r[j]) * e;
    }
    root.style.setProperty('--gl', rgb(glow.l));
    root.style.setProperty('--gr', rgb(glow.r));
    if (!reduce) {
      ptr.x += (ptr.tx - ptr.x) * 0.06;
      ptr.y += (ptr.ty - ptr.y) * 0.06;
      bg.style.transform = `translate3d(${(-ptr.x * 1.6).toFixed(3)}%,${(-ptr.y * 1.2).toFixed(3)}%,0) scale(1.06)`;
      stage.style.setProperty('--tilt', `${(ptr.x * 3).toFixed(3)}deg`);
    }
    if (visible) kick();
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) { play(); kick(); }
    else videos[active]?.pause();
  }, { threshold: 0.35 }).observe(root);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) videos[active]?.pause(); else if (visible) play();
  });

  new ResizeObserver(() => { measure(); layout(); }).observe(stage);

  measure();
  layout();
  setActive(Math.round(pos));
  syncSound();
  root.classList.add('is-ready');
}
