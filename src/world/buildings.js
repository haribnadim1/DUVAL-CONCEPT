import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { REVIEW_THEMES } from './places.js';
import { CLINIC } from '../config.js';

// Buildings are modelled in code so they belong to Duval: white plaster, navy glass, gold details.
export const M = {
  plaster: new THREE.MeshStandardMaterial({ color: '#f5f1e8', roughness: 0.85 }),
  plasterWarm: new THREE.MeshStandardMaterial({ color: '#ece3d2', roughness: 0.9 }),
  stone: new THREE.MeshStandardMaterial({ color: '#d9ccb2', roughness: 0.95 }),
  glass: new THREE.MeshStandardMaterial({ color: '#1f3e57', roughness: 0.15, metalness: 0.2, emissive: '#0b2236', emissiveIntensity: 0.25 }),
  glassLight: new THREE.MeshStandardMaterial({ color: '#9fd6e2', roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.55 }),
  gold: new THREE.MeshStandardMaterial({ color: '#d9c4a0', roughness: 0.32, metalness: 0.75 }),
  navy: new THREE.MeshStandardMaterial({ color: '#16314a', roughness: 0.6 }),
  wood: new THREE.MeshStandardMaterial({ color: '#b98a5c', roughness: 0.85 }),
  woodDark: new THREE.MeshStandardMaterial({ color: '#8c6440', roughness: 0.9 }),
  water: new THREE.MeshStandardMaterial({ color: '#5fc6d1', roughness: 0.1, metalness: 0.1 }),
  lamp: new THREE.MeshStandardMaterial({ color: '#fff1cf', emissive: '#ffd99a', emissiveIntensity: 8 }),
  canvas: new THREE.MeshStandardMaterial({ color: '#fbfaf5', roughness: 0.8, side: THREE.DoubleSide }),
};

export function box(w, h, d, mat, x = 0, y = 0, z = 0, r = 0.02) {
  const m = new THREE.Mesh(r > 0 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y + h / 2, z);
  return m;
}
export function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 24) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y + h / 2, z);
  return m;
}

function signTexture(text) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#0b2236'; g.fillRect(0, 0, 512, 128);
  g.fillStyle = '#e6d3ae';
  g.font = '500 78px "Cormorant Garamond", Georgia, serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 256, 70);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function finish(g) {
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// Duval logo strokes (traced from the facade sign), viewBox -2 0 98 38.
const LOGO_PATHS = [
  'M 16.3 28 a 7.7 7.7 0 1 1 0 -0.01', 'M16.7 2 V36', 'M24.3 19.5 V28 a7.7 7.7 0 0 0 15.4 0 V19.5 M39.7 28 V36',
  'M45.5 19.5 L53.5 36 L61.5 19.5', 'M67 36 L75 19.5 L83 36', 'M89.7 2 V36',
];
function logoAlpha() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 400;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 400);
  g.setTransform(10, 0, 0, 10, 30, 10);
  g.strokeStyle = '#fff'; g.lineWidth = 2.6; g.lineCap = 'butt'; g.lineJoin = 'miter';
  for (const d of LOGO_PATHS) g.stroke(new Path2D(d));
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
  return t;
}
function stripes(vertical, n = 9) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#f7f4ee'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < n; i++) {
    const p = (i + 0.5) * (128 / n);
    const grd = vertical ? g.createLinearGradient(p - 5, 0, p + 5, 0) : g.createLinearGradient(0, p - 4, 0, p + 4);
    grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(0.5, 'rgba(60,50,40,0.22)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    if (vertical) g.fillRect(p - 5, 0, 10, 128); else g.fillRect(0, p - 4, 128, 8);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * 01: the Duval clinic, modelled from the DSLR photos of 252 Jumeira Street (dslr/ext-01, ext-05):
 * a white two-storey classical facade; a projecting central bay with fluted pilasters, a cornice and the
 * gold "duval" letters over a tall window and glass doors with gold "d" handles up three steps; two framed
 * side bays (keystone, panel, upper window, spandrel, ground window); a low front wall of capped piers with
 * glass between, a bronze "duval" sign on the pier beside the gate, and the white astronaut at the door.
 * Built facing +Z, origin at ground level, about 3 units wide.
 */
function clinic() {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: '#fbfaf6', roughness: 0.78 });
  const whiteShade = new THREE.MeshStandardMaterial({ color: '#ebe6dc', roughness: 0.88 });
  const glass = new THREE.MeshStandardMaterial({ color: '#2b3f4c', roughness: 0.08, metalness: 0.35, emissive: '#0d1a24', emissiveIntensity: 0.4 });
  const fence = new THREE.MeshStandardMaterial({ color: '#cfe3e6', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.28 });
  const paving = new THREE.MeshStandardMaterial({ color: '#c9b9a3', roughness: 0.95 });
  const pavingDark = new THREE.MeshStandardMaterial({ color: '#a8977f', roughness: 0.95 });
  const gold = new THREE.MeshStandardMaterial({ color: '#c9a46a', roughness: 0.3, metalness: 0.85 });
  const fluteV = new THREE.MeshStandardMaterial({ map: stripes(true, 8), roughness: 0.8 });
  const fluteH = new THREE.MeshStandardMaterial({ map: stripes(false, 6), roughness: 0.8 });
  const alpha = logoAlpha();
  const logoGold = new THREE.MeshStandardMaterial({ color: '#c9a46a', metalness: 0.85, roughness: 0.3, alphaMap: alpha, alphaTest: 0.5 });
  const logoBronze = new THREE.MeshStandardMaterial({ color: '#3d3026', metalness: 0.6, roughness: 0.45, alphaMap: alpha, alphaTest: 0.5 });
  const B = (w, h, d, m, x, y, z) => g.add(box(w, h, d, m, x, y, z, 0));
  const F = 0.7; // facade plane

  // Forecourt paving and plinth
  B(3.3, 0.04, 1.2, paving, 0, -0.03, F + 0.55);
  for (let i = -3; i <= 3; i++) B(0.03, 0.041, 1.2, pavingDark, i * 0.45, -0.03, F + 0.55);
  B(2.3, 0.06, 1.5, whiteShade, 0, 0, 0);

  // Main block with flat roof and a slight parapet
  B(2.2, 1.55, 1.4, white, 0, 0.06, 0);
  B(2.24, 0.04, 1.44, whiteShade, 0, 1.6, 0);

  // Side bays: raised frames with panels, windows and a small keystone
  for (const sx of [-1, 1]) {
    const cx = sx * 0.69, z = F + 0.03;
    B(0.47, 1.53, 0.06, white, cx, 0.06, F);                // frame body
    B(0.07, 0.07, 0.04, whiteShade, cx, 1.55, z + 0.02);       // keystone
    // Top recessed panel with molding
    B(0.4, 0.34, 0.012, whiteShade, cx, 1.17, z + 0.005);
    B(0.34, 0.28, 0.012, white, cx, 1.2, z + 0.012);
    // Upper window
    B(0.38, 0.35, 0.02, glass, cx, 0.78, z + 0.006);
    B(0.42, 0.025, 0.04, whiteShade, cx, 0.765, z + 0.01);
    // Spandrel panel
    B(0.38, 0.14, 0.018, whiteShade, cx, 0.615, z + 0.01);
    B(0.32, 0.09, 0.012, white, cx, 0.64, z + 0.02);
    // Ground window
    B(0.38, 0.37, 0.02, glass, cx, 0.225, z + 0.006);
  }

  // Central bay: projects forward and rises above the roof line
  const cz = F + 0.08;
  B(0.8, 1.6, 0.16, white, 0, 0.06, F + 0.02);
  // Fluted pilasters with capitals
  for (const sx of [-1, 1]) {
    const px = sx * 0.29;
    g.add(box(0.19, 1.32, 0.08, fluteV, px, 0.06, cz + 0.02, 0));
    g.add(box(0.21, 0.15, 0.09, fluteH, px, 1.38, cz + 0.02, 0));
  }
  // Cornice
  B(0.98, 0.05, 0.3, whiteShade, 0, 1.53, cz);
  B(1.02, 0.07, 0.34, white, 0, 1.58, cz);
  B(0.96, 0.025, 0.28, whiteShade, 0, 1.65, cz);
  // Logo panel with the gold letters
  B(0.38, 0.36, 0.02, white, 0, 1.15, cz + 0.005);
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.132), logoGold);
  logo.position.set(0, 1.33, cz + 0.068); // letters stand proud of the panel, like the real sign
  logo.castShadow = true;
  g.add(logo);
  // Tall upper window, band, glass doors with gold handles
  B(0.38, 0.34, 0.02, glass, 0, 0.78, cz - 0.004);
  B(0.4, 0.16, 0.03, whiteShade, 0, 0.615, cz);
  B(0.42, 0.48, 0.02, glass, 0, 0.135, cz - 0.004);
  B(0.012, 0.48, 0.03, whiteShade, 0, 0.135, cz + 0.005); // door split
  for (const sx of [-1, 1]) {
    g.add(cyl(0.006, 0.006, 0.24, gold, sx * 0.035, 0.26, cz + 0.035, 8));
    g.add(cyl(0.006, 0.006, 0.06, gold, sx * 0.055, 0.42, cz + 0.035, 8)); // little crossbar of the "d"
  }
  // Three steps
  for (let i = 0; i < 3; i++) B(0.56 + i * 0.04, 0.045, 0.1, white, 0, i * 0.045, cz + 0.08 + (2 - i) * 0.1);

  // Front wall: capped piers with glass panes between
  const pz = F + 0.62;
  const pier = (x, w) => {
    B(w, 0.44, 0.24, white, x, 0, pz);
    B(w + 0.05, 0.035, 0.29, whiteShade, x, 0.44, pz);
    B(w + 0.02, 0.02, 0.26, white, x, 0.475, pz);
    B(w - 0.08, 0.32, 0.01, whiteShade, x, 0.06, pz + 0.12); // inset panel
  };
  pier(-0.52, 0.42); pier(0.52, 0.42); pier(-1.28, 0.32); pier(1.28, 0.32);
  for (const sx of [-1, 1]) B(0.42, 0.36, 0.015, fence, sx * 0.9, 0.04, pz);
  // Bronze sign on the right pier, utility box on the left one
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.12), logoBronze);
  sign.position.set(0.52, 0.27, pz + 0.131);
  g.add(sign);
  B(0.13, 0.17, 0.02, new THREE.MeshStandardMaterial({ color: '#9b9d9c', roughness: 0.6 }), -0.52, 0.1, pz + 0.125);

  // The white astronaut beside the door
  const astro = new THREE.Group();
  const suit = new THREE.MeshStandardMaterial({ color: '#f2f2f0', roughness: 0.55 });
  astro.add(cyl(0.035, 0.03, 0.08, suit, 0, 0.03, 0, 12));
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), suit); helmet.position.y = 0.15; astro.add(helmet);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12, 0, Math.PI), new THREE.MeshStandardMaterial({ color: '#1d2a33', roughness: 0.1, metalness: 0.4 }));
  visor.position.set(0, 0.152, 0.016); astro.add(visor);
  astro.position.set(-0.13, 0.135, cz + 0.16);
  g.add(astro);

  return finish(g);
}

/** 02: smile design studio, a round glass pavilion with a gold smile arc. */
function studio() {
  const g = new THREE.Group();
  g.add(cyl(0.9, 0.95, 0.08, M.stone, 0, 0, 0, 40));
  g.add(cyl(0.6, 0.6, 0.55, M.glassLight, 0, 0.08, 0, 40));
  g.add(cyl(0.12, 0.12, 0.55, M.plaster, 0, 0.08, 0, 16));
  g.add(cyl(0.78, 0.78, 0.07, M.plaster, 0, 0.63, 0, 40));
  g.add(cyl(0.79, 0.79, 0.015, M.gold, 0, 0.7, 0, 40));
  // Columns
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.add(cyl(0.025, 0.025, 0.55, M.plaster, Math.cos(a) * 0.7, 0.08, Math.sin(a) * 0.7, 10));
  }
  // The smile: a gold arc on the roof with design guide lines. It turns slowly (see main.js).
  const smile = new THREE.Group();
  smile.name = 'smileArc';
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 12, 48, Math.PI), M.gold);
  arc.rotation.z = Math.PI;
  smile.add(arc);
  const guide = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.012, 0.012), M.gold);
  smile.add(guide);
  const mid = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.62, 0.012), M.gold);
  mid.position.y = -0.17;
  smile.add(mid);
  smile.position.set(0, 1.25, 0);
  g.add(smile);
  return finish(g);
}

/** 03: treatment pavilion, six columns for six treatments, with a reflecting pool. */
function pavilion() {
  const g = new THREE.Group();
  g.add(box(1.9, 0.1, 1.4, M.stone, 0, 0, 0));
  g.add(box(1.1, 0.02, 0.4, M.water, 0, 0.1, 0.42, 0));
  // Two rows of three columns.
  for (let i = 0; i < 3; i++) for (const z of [-0.35, 0.05]) {
    g.add(cyl(0.06, 0.07, 0.62, M.plaster, -0.65 + i * 0.65, 0.1, z, 16));
  }
  g.add(box(1.75, 0.08, 0.75, M.plaster, 0, 0.72, -0.15));
  g.add(box(1.78, 0.02, 0.78, M.gold, 0, 0.8, -0.15, 0));
  g.add(box(0.9, 0.35, 0.3, M.plasterWarm, 0, 0.1, -0.5));
  return finish(g);
}

/** 04: arrivals pier. Built along +Z (out to sea). */
function pier() {
  const g = new THREE.Group();
  const deckLen = 2.4;
  g.add(box(0.42, 0.05, deckLen, M.wood, 0, 0.06, deckLen / 2 - 0.2, 0.01));
  for (let z = 0; z < deckLen; z += 0.4) {
    g.add(cyl(0.025, 0.025, 0.3, M.woodDark, -0.19, -0.2, z, 8));
    g.add(cyl(0.025, 0.025, 0.3, M.woodDark, 0.19, -0.2, z, 8));
  }
  // End platform with an arrivals kiosk and a flag
  g.add(box(0.9, 0.05, 0.6, M.wood, 0, 0.06, deckLen - 0.1, 0.01));
  g.add(box(0.36, 0.3, 0.3, M.plaster, -0.2, 0.11, deckLen - 0.1));
  g.add(box(0.4, 0.04, 0.34, M.navy, -0.2, 0.41, deckLen - 0.1));
  g.add(cyl(0.012, 0.012, 0.7, M.gold, 0.3, 0.11, deckLen - 0.1, 8));
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.13), M.canvas);
  flag.position.set(0.41, 0.73, deckLen - 0.1);
  flag.name = 'flag';
  g.add(flag);
  // Lanterns along the deck
  for (let z = 0.4; z < deckLen - 0.3; z += 0.6) {
    g.add(cyl(0.008, 0.008, 0.2, M.navy, 0.2, 0.11, z, 6));
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), M.lamp);
    l.position.set(0.2, 0.33, z);
    g.add(l);
  }
  return finish(g);
}

/** 05: lighthouse, white with navy bands and a warm lamp. */
function lighthouse() {
  const g = new THREE.Group();
  g.add(cyl(0.5, 0.55, 0.1, M.stone, 0, 0, 0, 24));
  g.add(cyl(0.2, 0.3, 1.5, M.plaster, 0, 0.1, 0, 24));
  g.add(cyl(0.255, 0.268, 0.16, M.navy, 0, 0.45, 0, 24));
  g.add(cyl(0.225, 0.238, 0.16, M.navy, 0, 0.95, 0, 24));
  g.add(cyl(0.29, 0.29, 0.04, M.gold, 0, 1.6, 0, 24));
  g.add(cyl(0.14, 0.14, 0.2, M.lamp, 0, 1.64, 0, 16));
  g.add(cyl(0.0, 0.2, 0.2, M.navy, 0, 1.84, 0, 16));
  g.add(cyl(0.01, 0.01, 0.12, M.gold, 0, 2.04, 0, 6));
  // Keeper's house
  g.add(box(0.55, 0.3, 0.4, M.plaster, 0.55, 0.1, 0.1));
  g.add(box(0.6, 0.05, 0.45, M.navy, 0.55, 0.4, 0.1));
  return finish(g);
}


/**
 * 06: open-air cinema by the beach (Reviews and videos). A big screen cycles the Google rating and the
 * review themes, a marquee of warm bulbs runs above it, and curved rows of benches face the screen.
 * group.userData.update(time) animates the screen and the bulbs (called from the frame loop).
 */
function cinema() {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: '#f7f5ef', roughness: 0.8 });
  const navy = new THREE.MeshStandardMaterial({ color: '#0f2a42', roughness: 0.55 });
  const deck = new THREE.MeshStandardMaterial({ color: '#cdb89a', roughness: 0.9 });
  const cushion = new THREE.MeshStandardMaterial({ color: '#16314a', roughness: 0.75 });
  const gold = new THREE.MeshStandardMaterial({ color: '#c9a46a', roughness: 0.3, metalness: 0.85 });

  // Deck
  g.add(box(2.3, 0.06, 1.9, deck, 0, 0, 0.1, 0.02));
  // Screen: frame on two posts, slight backward lean
  const scr = new THREE.Group();
  scr.position.set(0, 0.06, -0.62);
  scr.rotation.x = -0.06;
  g.add(scr);
  scr.add(box(0.08, 1.25, 0.08, white, -0.86, 0, 0, 0.01));
  scr.add(box(0.08, 1.25, 0.08, white, 0.86, 0, 0, 0.01));
  scr.add(box(1.72, 0.98, 0.05, navy, 0, 0.3, 0, 0.015));
  // Screen surface (canvas, glowing)
  const c = document.createElement('canvas'); c.width = 1024; c.height = 560;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const screenMat = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 1.15, roughness: 0.6 });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.875), screenMat);
  screen.position.set(0, 0.79, 0.027);
  screen.userData.keep = true;
  scr.add(screen);
  // Marquee with bulbs and gold letters
  const mq = document.createElement('canvas'); mq.width = 1024; mq.height = 160;
  const m = mq.getContext('2d');
  m.fillStyle = '#0b2236'; m.fillRect(0, 0, 1024, 160);
  m.fillStyle = '#e8d3a8'; m.textAlign = 'center'; m.textBaseline = 'middle';
  m.font = '500 84px "Cormorant Garamond", Georgia, serif';
  m.fillText(`${CLINIC.rating.toFixed(1)} ★ on Google`, 512, 84);
  const mqTex = new THREE.CanvasTexture(mq); mqTex.colorSpace = THREE.SRGBColorSpace;
  scr.add(box(1.4, 0.24, 0.07, navy, 0, 1.28, 0, 0.015));
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.2), new THREE.MeshStandardMaterial({ map: mqTex, emissive: '#ffffff', emissiveMap: mqTex, emissiveIntensity: 0.35, roughness: 0.5 }));
  sign.position.set(0, 1.4, 0.037);
  scr.add(sign);
  const bulbs = [];
  const bulbGeo = new THREE.SphereGeometry(0.018, 8, 6);
  for (let i = 0; i < 18; i++) {
    const mat = new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffd99a', emissiveIntensity: 2.5 });
    const b = new THREE.Mesh(bulbGeo, mat);
    b.userData.keep = true; // animated
    const x = -0.66 + (i / 17) * 1.32;
    b.position.set(x, i % 2 ? 1.53 : 1.29, 0.045);
    if (i % 2) b.position.y = 1.53; else b.position.y = 1.29;
    scr.add(b);
    bulbs.push(b);
  }
  scr.add(box(1.46, 0.02, 0.09, gold, 0, 1.52, 0, 0));
  scr.add(box(1.46, 0.02, 0.09, gold, 0, 1.27, 0, 0));
  // Curved rows of benches facing the screen
  for (let row = 0; row < 3; row++) {
    const r = 1.05 + row * 0.32;
    const n = 4 + row;
    for (let i = 0; i < n; i++) {
      const a = (i - (n - 1) / 2) * (0.62 / n) * 1.6;
      const bx = Math.sin(a) * r, bz = -0.62 + Math.cos(a) * r;
      const bench = new THREE.Group();
      bench.position.set(bx, 0.06, bz);
      bench.rotation.y = a;
      bench.add(box(0.26, 0.09, 0.14, white, 0, 0, 0, 0.012));
      bench.add(box(0.24, 0.025, 0.12, cushion, 0, 0.09, 0, 0.01));
      bench.add(box(0.26, 0.12, 0.03, white, 0, 0.09, 0.07, 0.01));
      g.add(bench);
    }
  }
  // Two lanterns at the front corners
  for (const sx of [-1, 1]) {
    g.add(cyl(0.012, 0.012, 0.36, navy, sx * 1.02, 0.06, 0.95, 6));
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), M.lamp);
    l.position.set(sx * 1.02, 0.45, 0.95);
    g.add(l);
  }

  // Screen slides: rating, then each theme. Redrawn at ~12 fps for a soft progress line.
  const slides = [{ big: `${CLINIC.rating.toFixed(1)}`, small: `${CLINIC.reviewCount} Google reviews`, stars: true }]
    .concat(REVIEW_THEMES.map((t) => ({ theme: t })));
  let last = -1;
  function draw(t) {
    t = Math.max(0, t);
    const per = 4.2, idx = Math.floor(t / per) % slides.length, f = (t % per) / per;
    const s = slides[idx];
    const grd = ctx.createLinearGradient(0, 0, 1024, 560);
    grd.addColorStop(0, '#0f2c44'); grd.addColorStop(1, '#071626');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, 1024, 560);
    // soft spotlight
    const rg = ctx.createRadialGradient(700, 160, 0, 700, 160, 520);
    rg.addColorStop(0, 'rgba(143,227,242,0.18)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, 1024, 560);
    const fade = Math.min(1, f * 6, (1 - f) * 6);
    ctx.globalAlpha = fade;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (s.stars) {
      ctx.fillStyle = '#f2e6cc'; ctx.font = '300 220px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(s.big, 512, 230);
      ctx.fillStyle = '#d9c4a0'; ctx.font = '64px Georgia, serif';
      ctx.fillText('★★★★★', 512, 378);
      ctx.fillStyle = 'rgba(234,244,247,0.8)'; ctx.font = '500 34px "Albert Sans Variable", Arial, sans-serif';
      ctx.fillText(s.small, 512, 450);
    } else {
      ctx.fillStyle = '#d9c4a0'; ctx.font = '600 26px "Albert Sans Variable", Arial, sans-serif';
      ctx.fillText('WHAT PATIENTS MENTION MOST', 512, 150);
      ctx.fillStyle = '#f2e6cc'; ctx.font = 'italic 400 78px "Cormorant Garamond", Georgia, serif';
      // wrap to two lines
      const words = s.theme.split(' '); let line = '', lines = [];
      for (const w of words) { const tl = line ? line + ' ' + w : w; if (ctx.measureText(tl).width > 860 && line) { lines.push(line); line = w; } else line = tl; }
      lines.push(line);
      lines.forEach((ln, i) => ctx.fillText(ln, 512, 290 + (i - (lines.length - 1) / 2) * 92));
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(217,196,160,0.25)'; ctx.fillRect(312, 520, 400, 3);
    ctx.fillStyle = '#d9c4a0'; ctx.fillRect(312, 520, 400 * f, 3);
    tex.needsUpdate = true;
  }
  draw(0);
  g.userData.update = (t) => {
    const frame = Math.floor(t * 12);
    if (frame !== last) { last = frame; draw(t); }
    bulbs.forEach((b, i) => { b.material.emissiveIntensity = 1.2 + 1.8 * (0.5 + 0.5 * Math.sin(t * 4 - i * 0.7)); });
  };
  return finish(g);
}

export const BUILDERS = { clinic, studio, pavilion, pier, lighthouse, cinema };
export const BUILDING_SCALE = { clinic: 0.62, studio: 0.9, pavilion: 0.9, pier: 0.85, lighthouse: 0.95, cinema: 0.8 };
