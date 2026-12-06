import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Buildings are modelled in code so they belong to Duval: white plaster, navy glass, gold details.
const M = {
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

function box(w, h, d, mat, x = 0, y = 0, z = 0, r = 0.02) {
  const m = new THREE.Mesh(r > 0 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y + h / 2, z);
  return m;
}
function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 24) {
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

function finish(g) {
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

/** 01: the Duval clinic, a two-storey modern villa with a gold-lettered sign. */
function clinic() {
  const g = new THREE.Group();
  g.add(box(2.2, 0.08, 1.7, M.stone, 0, 0, 0.1, 0.02));
  // Ground floor
  g.add(box(1.8, 0.55, 1.2, M.plaster, 0, 0.08, 0));
  g.add(box(1.2, 0.36, 0.02, M.glass, -0.15, 0.16, 0.6, 0));
  g.add(box(0.26, 0.42, 0.02, M.glass, 0.58, 0.08, 0.6, 0)); // door
  // Upper floor, set back, with long window
  g.add(box(1.5, 0.48, 1.0, M.plaster, 0.1, 0.63, -0.08));
  g.add(box(1.25, 0.2, 0.02, M.glass, 0.1, 0.79, 0.42, 0));
  // Roof slab and terrace rail
  g.add(box(1.7, 0.06, 1.15, M.plasterWarm, 0.1, 1.11, -0.08));
  g.add(box(1.8, 0.05, 0.03, M.gold, 0, 0.63, 0.6, 0));
  // Sign
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.155), new THREE.MeshStandardMaterial({ map: signTexture('duval'), roughness: 0.4 }));
  sign.position.set(-0.2, 0.71, 0.615);
  g.add(sign);
  // Planters
  g.add(box(0.18, 0.1, 0.18, M.stone, -0.85, 0.08, 0.72));
  g.add(box(0.18, 0.1, 0.18, M.stone, 0.85, 0.08, 0.72));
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
  const light = new THREE.PointLight('#ffd9a0', 2.2, 3.5, 2);
  light.position.set(0, 1.7, 0);
  light.castShadow = false;
  g.add(light);
  return finish(g);
}

export const BUILDERS = { clinic, studio, pavilion, pier, lighthouse };
export const BUILDING_SCALE = { clinic: 0.95, studio: 0.9, pavilion: 0.9, pier: 0.85, lighthouse: 0.95 };
