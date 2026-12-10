// "Find us" on the Contact page: a scroll story from an illustrated map of Dubai down to the clinic's front door.
// The drawing (public/visit/dubai-map*.webp) zooms in around the clinic; underneath, a real street map (MapLibre with
// free OpenFreeMap tiles, no API key) recoloured with the drawing's own colours takes over seamlessly, then tilts into
// 3D with the island's clinic model (src/world/buildings.js) on the clinic's real footprint, a route drawn along
// Jumeira Street to the door, and a photo of the real facade above it.
// MapLibre is served as-is from /vendor (it loads its worker from files next to itself), only on this page.

import { CLINIC, VISIT } from '../config.js';

const VENDOR = '/vendor/maplibre-6.21.0/';
const STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';

// Route: the southbound lane of Jumeira Street (OpenStreetMap ways 478715581, 478715584, 478715585), then the turn
// to the clinic door. Drive on the right, so this is the lane on the clinic's side.
const ROUTE = [[55.24996, 25.214497], [55.249913, 25.214435], [55.249859, 25.214362], [55.249225, 25.213519], [55.249119, 25.213377],
  [55.248973, 25.213183], [55.248881, 25.213062], [55.248413, 25.212439], [55.24839, 25.212408], [55.248248, 25.21222], [55.248186, 25.212137],
  [55.248019, 25.211915], [55.24783, 25.211664], [55.247544, 25.211283], [55.247122, 25.210701], [55.246759, 25.210225], [55.246747, 25.210209],
  [55.246668, 25.210105], [55.246608, 25.21003], [55.246546, 25.209947], [55.24622, 25.209516], [55.246074, 25.2096]];

// The clinic's footprint (OpenStreetMap way 258769948): centre, the way the facade faces (towards Jumeira Street,
// degrees clockwise from north) and metres per model unit (the model's main block is 2.2 units wide; the real one ~15 m).
const MODEL = { at: [55.245994, 25.209654], facing: 123.5, scale: 6.9 };
const VIEW = { bearing: MODEL.facing - 180 + 360 - 8 }; // look at the facade, a little from the side

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = window.matchMedia('(max-width: 700px)').matches;
// Frame the clinic low and (on desktop) right of centre: room for the photo above it and the card on the left.
const FRAME = phone ? { top: 150, bottom: 0, left: 0, right: 0 } : { top: 190, bottom: 0, left: 260, right: 0 };

/** "Open now" line from the structured hours in config (Dubai time). */
export function openLine() {
  const now = new Date();
  const dubai = new Date(now.getTime() + (now.getTimezoneOffset() + 240) * 60000);
  const d = dubai.getDay(), h = dubai.getHours() + dubai.getMinutes() / 60;
  const { days, from, to } = VISIT.hours;
  const fmt = (x) => `${x > 12 ? x - 12 : x} ${x >= 12 ? 'pm' : 'am'}`;
  if (days.includes(d) && h >= from && h < to) return { open: true, text: `Open now, until ${fmt(to)}` };
  if (days.includes(d) && h < from) return { open: false, text: `Opens today at ${fmt(from)}` };
  let n = 1; while (!days.includes((d + n) % 7) && n < 7) n++;
  const name = n === 1 ? 'tomorrow' : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][(d + n) % 7];
  return { open: false, text: `Closed now. Opens ${name} at ${fmt(from)}` };
}

function webgl() {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}

/** The free "positron" style, recoloured with the colours of the illustrated map, so one can melt into the other. */
async function loadStyle() {
  const style = await (await fetch(STYLE_URL)).json();
  // Sampled from the illustration (public/visit/dubai-map.webp).
  const SAND = '#f6d290', DESERT = '#f0b46c', PARK = '#9cc066', SEA = '#2aaeba', ROAD = '#aeaea2', LANE = '#e9bd78';
  style.layers = style.layers.filter((l) => !/building/.test(l.id) && !/^poi/.test(l.id));
  for (const l of style.layers) {
    const p = (l.paint ??= {});
    if (l.type === 'background') p['background-color'] = SAND;
    else if (l.type === 'fill' && /water/.test(l.id)) { p['fill-color'] = SEA; p['fill-opacity'] = 1; }
    else if (l.type === 'fill' && /park|grass|wood|landcover|landuse/.test(l.id)) { p['fill-color'] = /sand|bare/.test(l.id) ? DESERT : PARK; p['fill-opacity'] = 0.9; }
    else if (l.type === 'fill') p['fill-color'] = SAND;
    else if (l.type === 'line' && /water|river/.test(l.id)) p['line-color'] = SEA;
    else if (l.type === 'line' && /motorway|trunk|primary|secondary/.test(l.id)) p['line-color'] = ROAD;
    else if (l.type === 'line' && /road|street|highway|minor|tertiary|service|path/.test(l.id)) p['line-color'] = LANE;
    else if (l.type === 'symbol') {
      p['text-color'] = 'rgba(11,34,54,0.7)'; p['text-halo-color'] = SAND; p['text-halo-width'] = 1.4;
      (l.layout ??= {}).visibility = 'none';   // no labels while the map is standing in for the drawing
    }
  }
  // Neighbouring buildings as soft blocks. The clinic's own footprint is left out: the model stands there.
  const m = 16 / 111000;
  const hole = { type: 'Polygon', coordinates: [[[MODEL.at[0] - m * 1.1, MODEL.at[1] - m], [MODEL.at[0] + m * 1.1, MODEL.at[1] - m],
    [MODEL.at[0] + m * 1.1, MODEL.at[1] + m], [MODEL.at[0] - m * 1.1, MODEL.at[1] + m], [MODEL.at[0] - m * 1.1, MODEL.at[1] - m]]] };
  style.layers.push({
    id: 'buildings-3d', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building', minzoom: 14,
    filter: ['!', ['within', hole]],
    paint: {
      'fill-extrusion-color': '#fbe7c2',
      'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 15, 0, 17, ['coalesce', ['get', 'render_height'], 7]],
      'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
      'fill-extrusion-opacity': 0.9,
      'fill-extrusion-vertical-gradient': true,
    },
  });
  return style;
}

/** A three.js layer that draws the island's clinic model at its real place, at real size, facing the street. */
function clinicLayer(ml, THREE, build) {
  const mc = ml.MercatorCoordinate.fromLngLat(MODEL.at, 0);
  const s = mc.meterInMercatorCoordinateUnits() * MODEL.scale;
  const place = new THREE.Matrix4().makeTranslation(mc.x, mc.y, mc.z).scale(new THREE.Vector3(s, -s, s)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
  let renderer, scene, camera;
  return {
    id: 'clinic-model', type: 'custom', renderingMode: '3d',
    onAdd(map, gl) {
      camera = new THREE.Camera();
      scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight('#ffffff', '#d9ccb2', 2.1));
      const sun = new THREE.DirectionalLight('#fff3e0', 2.6); sun.position.set(-2, 4, 3); scene.add(sun);
      const model = build();
      model.rotation.y = THREE.MathUtils.degToRad(180 - MODEL.facing);
      scene.add(model);
      // Soft contact shadow under the building
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const g = c.getContext('2d'); const grad = g.createRadialGradient(64, 64, 10, 64, 64, 64);
      grad.addColorStop(0, 'rgba(11,34,54,0.32)'); grad.addColorStop(1, 'rgba(11,34,54,0)');
      g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
      shadow.rotation.x = -Math.PI / 2; shadow.position.set(-0.15, 0.005, 0.25);
      model.add(shadow);
      renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl, antialias: true });
      renderer.autoClear = false;
    },
    render(gl, args) {
      camera.projectionMatrix = new THREE.Matrix4().fromArray(args.defaultProjectionData.mainMatrix).multiply(place);
      renderer.resetState();
      renderer.render(scene, camera);
    },
  };
}

/** Cumulative lengths so a point can be found a fraction of the way along the route. */
function measure(line) {
  const k = Math.cos((25.21 * Math.PI) / 180);
  const acc = [0];
  for (let i = 1; i < line.length; i++) {
    const dx = (line[i][0] - line[i - 1][0]) * k, dy = line[i][1] - line[i - 1][1];
    acc.push(acc[i - 1] + Math.hypot(dx, dy));
  }
  const total = acc[acc.length - 1];
  return (t) => {
    const want = t * total;
    let i = 1; while (i < acc.length - 1 && acc[i] < want) i++;
    const f = (want - acc[i - 1]) / (acc[i] - acc[i - 1] || 1);
    const p = [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * f, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * f];
    return { p, upto: [...line.slice(0, i), p] };
  };
}


// The illustrated map of Dubai (generated for the client, December 2026). Where the clinic ring sits in each picture
// (fractions of width and height), and roughly how many km the picture's width covers near the clinic.
const ART = {
  wide: { src: '/visit/dubai-map.webp', w: 2720, h: 1530, at: [0.3878, 0.496], km: 16 },
  tall: { src: '/visit/dubai-map-tall.webp', w: 1530, h: 2720, at: [0.4996, 0.501], km: 14.7 },
};
const END_ZOOM = phone ? 18.2 : 18.75;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

/**
 * Scroll story. One zoom value (L, in map zoom levels above the picture's own scale) drives everything:
 *   L 0 to ~2.6   the drawing zooms in around the clinic, the real map waits underneath at the matching zoom
 *   L ~2 to ~2.9  the drawing blurs and fades away; the real map, in the same colours, is already there
 *   L ~3 to end   the real map keeps zooming, tilts into 3D, turns to face the clinic; the gold route draws itself
 * At the end the photo of the facade appears and the route keeps moving.
 */
export async function initVisitMap(root) {
  const stage = root.querySelector('.vm__stage');
  const holder = root.querySelector('.vm__map');
  const artEl = root.querySelector('.vm__art');
  const chip = root.querySelector('.vm__chip');
  const open = root.querySelector('[data-open]');
  if (open) { const o = openLine(); open.textContent = o.text; open.classList.toggle('is-open', o.open); }
  if (!stage || !holder) return;

  const canMap = webgl();
  // Always begin at the top, on the drawing (browsers otherwise reopen the page where it was left, at the end).
  if (!reduced) { history.scrollRestoration = 'manual'; window.scrollTo(0, 0); }
  if (reduced) root.classList.add('is-static');

  // --- The drawing ---
  let art = null, img = null;
  const pickArt = () => {
    const next = stage.clientWidth / stage.clientHeight < 1 ? ART.tall : ART.wide;
    if (next === art) return;
    art = next;
    img ??= Object.assign(document.createElement('img'), { alt: '', decoding: 'async', draggable: false });
    img.src = art.src; img.width = art.w; img.height = art.h;
    if (!img.isConnected) artEl.append(img);
  };

  // --- The real map (loads when the section comes near) ---
  let map = null, mapReady = false, along = measure(ROUTE), settled = false, labels = false;
  if (canMap) {
    new IntersectionObserver((e, io) => { if (e[0].isIntersecting) { io.disconnect(); startMap(); } }, { rootMargin: '600px' }).observe(stage);
  }

  async function startMap() {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = `${VENDOR}maplibre-gl.css`; document.head.append(css);
    let ml, THREE, BUILDERS, style;
    try {
      [ml, THREE, { BUILDERS }, style] = await Promise.all([
        import(/* @vite-ignore */ `${VENDOR}maplibre-gl.mjs`), import('three'), import('../world/buildings.js'), loadStyle(),
      ]);
    } catch (err) { console.error(err); return; }   // the drawing stays
    map = new ml.Map({
      container: holder, style, center: MODEL.at, zoom: 14, pitch: 0, bearing: 0,
      maxBounds: [[55.15, 25.14], [55.34, 25.28]], maxZoom: 19.5, interactive: false,
      attributionControl: false, canvasContextAttributes: { antialias: true }, fadeDuration: 0,
    });
    map.addControl(new ml.AttributionControl({ compact: true }), phone ? 'top-left' : 'bottom-right');
    map.on('load', () => {
      map.setLight({ anchor: 'map', color: '#fff6e6', intensity: 0.4, position: [1.4, 210, 40] });
      map.addSource('route', { type: 'geojson', data: line(ROUTE.slice(0, 2)) });
      map.addSource('dot', { type: 'geojson', data: point(ROUTE[0]) });
      map.addLayer({ id: 'route-glow', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#fff1cf', 'line-width': ['interpolate', ['linear'], ['zoom'], 15, 6, 19, 18], 'line-blur': 6, 'line-opacity': 0.7 } });
      map.addLayer({ id: 'route', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#0b2236', 'line-width': ['interpolate', ['linear'], ['zoom'], 15, 2.5, 19, 6], 'line-dasharray': [0, 2, 2] } });
      map.addLayer({ id: 'route-dot', type: 'circle', source: 'dot',
        paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 15, 4, 19, 8], 'circle-color': '#0b2236', 'circle-stroke-color': '#e8cf9f', 'circle-stroke-width': 3, 'circle-opacity': 0, 'circle-stroke-opacity': 0 } });
      map.addLayer(clinicLayer(ml, THREE, BUILDERS.clinic));

      const card = document.createElement('figure');
      card.className = 'vm-photo';
      card.innerHTML = `<img src="/visit/facade.jpg" alt="The front of Duval Clinic on Jumeira Street" width="720" height="480" /><figcaption><b>${CLINIC.short}</b><span>On Jumeira Street</span></figcaption>`;
      const pin = document.createElement('div');   // MapLibre positions this with transform; the card floats inside it
      pin.className = 'vm-pin';
      pin.append(card);
      new ml.Marker({ element: pin, anchor: 'bottom', offset: [0, phone ? -92 : -118] }).setLngLat(MODEL.at).addTo(map);
      root._photo = card;

      holder.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');   // start folded (the i button opens it)
      map.once('idle', () => { mapReady = true; root.classList.add('is-ready'); update(true); });
    });
  }
  const line = (c) => ({ type: 'Feature', geometry: { type: 'LineString', coordinates: c } });
  const point = (c) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: c } });

  // --- Scroll ---
  const track = root.querySelector('.vm__track');
  const progress = () => {
    if (reduced) return 1;
    const r = track.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - stage.clientHeight));
  };

  let last = -1, raf = 0;
  function update(force = false) {
    raf = 0;
    pickArt();
    const p = progress();
    if (!force && Math.abs(p - last) < 0.0005) return;
    last = p;
    const W = stage.clientWidth, H = stage.clientHeight;
    const k = Math.max(W / art.w, H / art.h), bw = art.w * k, bh = art.h * k;
    // Map zoom at which one screen pixel matches one pixel of the drawing at scale 1.
    const zBase = Math.log2((40075016 * Math.cos((25.21 * Math.PI) / 180) / 512) * bw / (art.km * 1000));
    // Every bit of scroll zooms in by the same amount, from the whole drawing to the clinic door.
    const L = (END_ZOOM - zBase) * clamp(p / 0.93);

    // Drawing: scale around the clinic, keeping its edges on screen until the clinic can sit in the middle.
    // It hands over early (while the clinic icon is still small) and speeds up as it fades, so it never looks like
    // the camera pulls back when the real map, at true scale, takes over.
    const sL = L <= 1.1 ? L : 1.1 + (L - 1.1) * 1.8;
    const s = 2 ** Math.min(sL, 4);
    const x = clamp(W / 2 - art.at[0] * bw * s, W - bw * s, 0), y = clamp(H / 2 - art.at[1] * bh * s, H - bh * s, 0);
    img.style.width = `${bw}px`; img.style.height = `${bh}px`;
    img.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${s.toFixed(4)})`;
    const fade = mapReady ? smooth(1.1, 1.9, L) : 0;
    artEl.style.opacity = (1 - fade).toFixed(3);
    artEl.style.filter = fade > 0 ? `blur(${(fade * 6).toFixed(1)}px)` : '';
    artEl.style.visibility = fade >= 1 ? 'hidden' : '';
    root.style.setProperty('--hint', (1 - smooth(0, 0.04, p)).toFixed(3));
    // "Duval Clinic" label: over the clinic ring on the drawing, then over the real clinic on the map, so the eye has
    // one fixed point through the hand-off. It bows out when the 3D building rises.
    let cx = x + art.at[0] * bw * s, cy = y + art.at[1] * bh * s;
    let lift = 26 + 34 * Math.min(s, 2.4);
    const placeChip = () => {
      chip.style.transform = `translate3d(${cx.toFixed(1)}px, ${(cy - lift).toFixed(1)}px, 0) translate(-50%, -100%)`;
      chip.style.opacity = (1 - smooth(3.4, 4.2, L)).toFixed(3);
    };

    if (!mapReady) { placeChip(); return; }
    const tilt = smooth(3.0, 5.4, L), turn = smooth(3.3, 5.9, L), frame = smooth(3.4, 5.9, L);
    map.jumpTo({
      center: MODEL.at, zoom: zBase + L, pitch: 62 * tilt, bearing: (VIEW.bearing - 360) * turn,
      padding: { top: FRAME.top * frame, left: FRAME.left * frame, right: 0, bottom: 0 },
    });
    if (fade > 0) {
      const q = map.project(MODEL.at);
      cx = lerp(cx, q.x, fade); cy = lerp(cy, q.y, fade); lift = lerp(lift, 18, fade);
    }
    placeChip();
    // Labels only once the drawing has gone
    const wantLabels = L > 2.4;
    if (wantLabels !== labels) {
      labels = wantLabels;
      for (const l of map.getStyle().layers) if (l.type === 'symbol') map.setLayoutProperty(l.id, 'visibility', labels ? 'visible' : 'none');
    }
    // Route draws itself along Jumeira Street to the door
    const draw = smooth(3.2, 5.6, L);
    if (!settled) {
      const { p: at, upto } = along(Math.max(0.002, draw));
      map.getSource('route').setData(line(upto.length > 1 ? upto : ROUTE.slice(0, 2)));
      map.getSource('dot').setData(point(at));
    }
    const dotOn = draw > 0 ? 1 : 0;
    map.setPaintProperty('route-dot', 'circle-opacity', dotOn); map.setPaintProperty('route-dot', 'circle-stroke-opacity', dotOn);
    // Arrived: photo, moving route, the map can be explored
    const arrived = p > 0.965;
    if (arrived !== settled) {
      settled = arrived;
      root._photo?.classList.toggle('is-on', arrived);
      root.classList.toggle('is-arrived', arrived);
      if (arrived) { map.getSource('route').setData(line(ROUTE)); glide(); }
    }
  }
  const request = () => { if (!raf) raf = requestAnimationFrame(() => update()); };
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', () => { last = -1; request(); });
  pickArt();
  update(true);

  // After arriving: dashes flow towards the door and the dot drives the route again every few seconds.
  let gliding = false;
  function glide() {
    if (gliding || reduced) return;
    gliding = true;
    const steps = [[0, 4, 3], [0.5, 4, 2.5], [1, 4, 2], [1.5, 4, 1.5], [2, 4, 1], [2.5, 4, 0.5], [3, 4, 0], [0, 0.5, 3, 3.5], [0, 1, 3, 3], [0, 1.5, 3, 2.5], [0, 2, 3, 2], [0, 2.5, 3, 1.5], [0, 3, 3, 1], [0, 3.5, 3, 0.5]];
    let k = 0, lastDash = 0; const t0 = performance.now();
    const tick = (now) => {
      if (!settled) { gliding = false; return; }
      if (now - lastDash > 70) { k = (k + 1) % steps.length; map.setPaintProperty('route', 'line-dasharray', steps[k]); lastDash = now; }
      const t = ((now - t0) % 7000) / 7000;
      map.getSource('dot').setData(point(along(t < 0.75 ? 0.5 - 0.5 * Math.cos((Math.PI * t) / 0.75) : 1).p));
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}
