// "Find us" map on the Contact page.
// A real street map (MapLibre with free OpenFreeMap tiles, no API key) restyled in the Duval palette, with the
// clinic model from the island (src/world/buildings.js) standing on the clinic's real footprint, a gold route that
// draws itself along Jumeira Street to the door, and a small photo of the real facade floating above it.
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

/** The free "positron" style, recoloured to match the island. */
async function loadStyle() {
  const style = await (await fetch(STYLE_URL)).json();
  const SAND = '#f3eee4', PAPER = '#eef3f2', PARK = '#dfe9dc', WATER = '#9fd2d4', ROAD = '#ffffff', MAJOR = '#ecdcbc';
  style.layers = style.layers.filter((l) => !/building/.test(l.id) && !/^poi/.test(l.id));
  for (const l of style.layers) {
    const p = (l.paint ??= {});
    if (l.type === 'background') p['background-color'] = SAND;
    else if (l.type === 'fill' && /water/.test(l.id)) p['fill-color'] = WATER;
    else if (l.type === 'fill' && /park|grass|wood|landcover|landuse/.test(l.id)) { p['fill-color'] = PARK; p['fill-opacity'] = 0.85; }
    else if (l.type === 'fill') p['fill-color'] = PAPER;
    else if (l.type === 'line' && /water|river/.test(l.id)) p['line-color'] = WATER;
    else if (l.type === 'line' && /motorway|trunk|primary/.test(l.id)) p['line-color'] = MAJOR;
    else if (l.type === 'line' && /road|street|highway|minor|secondary|tertiary|service|path/.test(l.id)) p['line-color'] = ROAD;
    else if (l.type === 'symbol') { p['text-color'] = 'rgba(11,34,54,0.62)'; p['text-halo-color'] = PAPER; p['text-halo-width'] = 1.4; }
  }
  // Neighbouring buildings as soft white blocks. The clinic's own footprint is left out: the model stands there.
  const m = 16 / 111000;
  const hole = { type: 'Polygon', coordinates: [[[MODEL.at[0] - m * 1.1, MODEL.at[1] - m], [MODEL.at[0] + m * 1.1, MODEL.at[1] - m],
    [MODEL.at[0] + m * 1.1, MODEL.at[1] + m], [MODEL.at[0] - m * 1.1, MODEL.at[1] + m], [MODEL.at[0] - m * 1.1, MODEL.at[1] - m]]] };
  style.layers.push({
    id: 'buildings-3d', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building', minzoom: 14,
    filter: ['!', ['within', hole]],
    paint: {
      'fill-extrusion-color': '#f4f1ea',
      'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 14, 0, 15.5, ['coalesce', ['get', 'render_height'], 7]],
      'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
      'fill-extrusion-opacity': 0.8,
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

export async function initVisitMap(root) {
  const holder = root.querySelector('.vm__map');
  const open = root.querySelector('[data-open]');
  if (open) { const o = openLine(); open.textContent = o.text; open.classList.toggle('is-open', o.open); }
  if (!holder || !webgl()) return;

  // Start loading only when the map is about to scroll into view.
  await new Promise((r) => { const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) { io.disconnect(); r(); } }, { rootMargin: '300px' }); io.observe(holder); });

  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = `${VENDOR}maplibre-gl.css`; document.head.append(css);
  let ml, THREE, BUILDERS, style;
  try {
    [ml, THREE, { BUILDERS }, style] = await Promise.all([
      import(/* @vite-ignore */ `${VENDOR}maplibre-gl.mjs`), import('three'), import('../world/buildings.js'), loadStyle(),
    ]);
  } catch (err) { console.error(err); return; }   // the photo behind the map stays as the fallback

  const along = measure(ROUTE);
  const map = new ml.Map({
    container: holder, style,
    center: along(0.45).p, zoom: phone ? 15.4 : 15.9, pitch: 48, bearing: VIEW.bearing + 30,
    maxBounds: [[55.225, 25.195], [55.27, 25.228]], minZoom: 14, maxZoom: 19.5,
    cooperativeGestures: true, attributionControl: { compact: true }, canvasContextAttributes: { antialias: true },
  });
  map.addControl(new ml.NavigationControl({ visualizePitch: true, showCompass: true }), 'top-right');

  map.on('load', () => {
    map.setLight({ anchor: 'map', color: '#fff6e6', intensity: 0.42, position: [1.4, 210, 40] });
    map.addSource('route', { type: 'geojson', data: { type: 'Feature', geometry: { type: 'LineString', coordinates: ROUTE.slice(0, 2) } } });
    map.addSource('dot', { type: 'geojson', data: { type: 'Feature', geometry: { type: 'Point', coordinates: ROUTE[0] } } });
    map.addLayer({ id: 'route-glow', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#e8cf9f', 'line-width': ['interpolate', ['linear'], ['zoom'], 15, 6, 19, 18], 'line-blur': 6, 'line-opacity': 0.55 } });
    map.addLayer({ id: 'route', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#b08d57', 'line-width': ['interpolate', ['linear'], ['zoom'], 15, 2.5, 19, 6], 'line-dasharray': [0, 2, 2] } });
    map.addLayer({ id: 'route-dot', type: 'circle', source: 'dot',
      paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 15, 4, 19, 8], 'circle-color': '#0b2236', 'circle-stroke-color': '#e8cf9f', 'circle-stroke-width': 3 } });
    map.addLayer(clinicLayer(ml, THREE, BUILDERS.clinic));

    // Floating photo of the real facade above the building
    const card = document.createElement('figure');
    card.className = 'vm-photo';
    card.innerHTML = `<img src="/visit/facade.jpg" alt="The front of Duval Clinic on Jumeira Street" width="720" height="480" /><figcaption><b>${CLINIC.short}</b><span>On Jumeira Street</span></figcaption>`;
    const pin = document.createElement('div');   // MapLibre positions this with transform; the card floats inside it
    pin.className = 'vm-pin';
    pin.append(card);
    new ml.Marker({ element: pin, anchor: 'bottom', offset: [0, phone ? -92 : -118] }).setLngLat(MODEL.at).addTo(map);

    const done = () => { card.classList.add('is-on'); root.classList.add('is-ready'); sway(); };
    if (reduced) {
      map.getSource('route').setData({ type: 'Feature', geometry: { type: 'LineString', coordinates: ROUTE } });
      map.getSource('dot').setData({ type: 'Feature', geometry: { type: 'Point', coordinates: ROUTE.at(-1) } });
      map.jumpTo({ center: MODEL.at, zoom: phone ? 18.2 : 18.75, pitch: 60, bearing: VIEW.bearing, padding: FRAME });
      done();
      return;
    }

    // 1) The route draws itself towards the door while the camera glides down to the clinic.
    const t0 = performance.now(), DRAW = 3600;
    const draw = (now) => {
      const t = Math.min(1, (now - t0) / DRAW), e = 1 - Math.pow(1 - t, 3);
      const { p, upto } = along(e);
      map.getSource('route').setData({ type: 'Feature', geometry: { type: 'LineString', coordinates: upto.length > 1 ? upto : ROUTE.slice(0, 2) } });
      map.getSource('dot').setData({ type: 'Feature', geometry: { type: 'Point', coordinates: p } });
      if (t < 1) requestAnimationFrame(draw); else glide();
    };
    requestAnimationFrame(draw);
    map.flyTo({ center: MODEL.at, zoom: phone ? 18.2 : 18.75, pitch: 62, bearing: VIEW.bearing, padding: FRAME, duration: 5200, curve: 1.2, essential: true });
    map.once('moveend', done);
  });

  // 2) Afterwards: the dashes keep moving towards the door and the dot drives the route again every few seconds.
  function glide() {
    const steps = [[0, 4, 3], [0.5, 4, 2.5], [1, 4, 2], [1.5, 4, 1.5], [2, 4, 1], [2.5, 4, 0.5], [3, 4, 0], [0, 0.5, 3, 3.5], [0, 1, 3, 3], [0, 1.5, 3, 2.5], [0, 2, 3, 2], [0, 2.5, 3, 1.5], [0, 3, 3, 1], [0, 3.5, 3, 0.5]];
    let k = 0, lastDash = 0, runStart = performance.now();
    const tick = (now) => {
      if (!map.getLayer('route')) return;
      if (now - lastDash > 70) { k = (k + 1) % steps.length; map.setPaintProperty('route', 'line-dasharray', steps[k]); lastDash = now; }
      const t = ((now - runStart) % 7000) / 7000;
      const e = t < 0.75 ? 0.5 - 0.5 * Math.cos((Math.PI * t) / 0.75) : 1;
      map.getSource('dot').setData({ type: 'Feature', geometry: { type: 'Point', coordinates: along(e).p } });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // 3) A slow sway around the facade, until the visitor takes over.
  function sway() {
    if (reduced) return;
    let stop = false; const t0 = performance.now();
    ['dragstart', 'zoomstart', 'rotatestart', 'pitchstart', 'wheel', 'touchstart'].forEach((ev) => map.on(ev, (e) => { if (e.originalEvent) stop = true; }));
    const tick = (now) => {
      if (stop) return;
      if (!map.isMoving()) map.setBearing(VIEW.bearing + Math.sin((now - t0) / 6000) * 16);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}
