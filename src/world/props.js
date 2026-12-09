import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { R, elevation } from './planet.js';
import { PLACES } from './places.js';
import { mulberry32 } from './noise.js';

const BASE = `${import.meta.env.BASE_URL}models/`;

// Kenney's default mint palette, remapped to a warm Jumeirah palette (material name -> colour).
const PALETTE = {
  leafsGreen: '#4f9a45', leafsDark: '#3f7f3c', grass: '#7cae4f', woodBark: '#9b6b45', wood: '#a77a52',
  dirt: '#cdbb98', stone: '#cfc6b4', snow: '#ffffff',
};

/** Load a Kenney GLB and bake it into one geometry with vertex colours (one draw call per model). */
async function loadMerged(loader, file, overrides = {}) {
  const gltf = await loader.loadAsync(BASE + file);
  gltf.scene.updateMatrixWorld(true);
  const parts = [];
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    let g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    if (g.index) g = g.toNonIndexed();
    // Split by material group if needed.
    const groups = g.groups.length ? g.groups : [{ start: 0, count: g.attributes.position.count, materialIndex: 0 }];
    for (const grp of groups) {
      const sub = new THREE.BufferGeometry();
      const pos = g.attributes.position.array.slice(grp.start * 3, (grp.start + grp.count) * 3);
      const nor = g.attributes.normal.array.slice(grp.start * 3, (grp.start + grp.count) * 3);
      sub.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      sub.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      const mat = mats[grp.materialIndex] || mats[0];
      const hex = overrides[mat.name] || PALETTE[mat.name];
      const c = hex ? new THREE.Color(hex) : (mat.color || new THREE.Color(1, 1, 1));
      const col = new Float32Array(grp.count * 3);
      for (let i = 0; i < grp.count; i++) col.set([c.r, c.g, c.b], i * 3);
      sub.setAttribute('color', new THREE.BufferAttribute(col, 3));
      parts.push(sub);
    }
  });
  const geo = mergeGeometries(parts);
  geo.computeBoundingBox();
  return geo;
}

function windMaterial(uniforms, strength) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, flatShading: true });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTime = uniforms.uTime;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float ph = dot(instanceMatrix[3].xyz, vec3(1.3, 1.7, 2.1));
        #else
          float ph = 0.0;
        #endif
        float k = max(position.y - 0.35, 0.0) * ${strength.toFixed(3)};
        transformed.x += sin(uTime * 1.3 + ph) * k + sin(uTime * 2.9 + ph * 1.7) * k * 0.3;
        transformed.z += cos(uTime * 1.1 + ph * 0.8) * k * 0.6;`);
  };
  return mat;
}

const keepOut = (d, extra = 0) => PLACES.some((p) => d.angleTo(p.dir) < p.flat + extra);

function randomDir(rand) {
  // Uniform on the sphere.
  const u = rand() * 2 - 1, t = rand() * Math.PI * 2, s = Math.sqrt(1 - u * u);
  return new THREE.Vector3(s * Math.cos(t), u, s * Math.sin(t));
}

/**
 * Scatter several models as instanced meshes.
 * spec: { files, count, height:[min,max], accept(d,e) }
 */
function scatter(group, geos, material, spec, rand) {
  const placements = geos.map(() => []);
  let tries = 0;
  const up = new THREE.Vector3(0, 1, 0);
  while (placements.reduce((a, p) => a + p.length, 0) < spec.count && tries < spec.count * 60) {
    tries++;
    const d = randomDir(rand);
    const e = elevation(d);
    if (!spec.accept(d, e, rand)) continue;
    if (keepOut(d, spec.keepOut ?? 0.03)) continue;
    const gi = Math.floor(rand() * geos.length);
    const g = geos[gi];
    const h = g.boundingBox.max.y - g.boundingBox.min.y || 1;
    const target = spec.height[0] + rand() * (spec.height[1] - spec.height[0]);
    const s = target / h;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromUnitVectors(up, d).multiply(new THREE.Quaternion().setFromAxisAngle(up, rand() * Math.PI * 2));
    // Slight lean so nothing looks stamped.
    q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), (rand() - 0.5) * (spec.lean ?? 0.12)));
    m.compose(d.clone().multiplyScalar(R + e - 0.03), q, new THREE.Vector3(s, s * (0.9 + rand() * 0.2), s));
    placements[gi].push(m);
  }
  geos.forEach((g, i) => {
    if (!placements[i].length) return;
    const im = new THREE.InstancedMesh(g, material, placements[i].length);
    const tint = new THREE.Color();
    placements[i].forEach((m, k) => {
      im.setMatrixAt(k, m);
      const v = 0.88 + rand() * 0.2;
      im.setColorAt(k, tint.setRGB(v, v * (0.97 + rand() * 0.05), v * 0.95));
    });
    im.castShadow = spec.castShadow ?? true;
    im.receiveShadow = true;
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    group.add(im);
  });
}

export async function buildProps(manager, uniforms) {
  const loader = new GLTFLoader(manager);
  const L = (f) => loadMerged(loader, `nature/${f}.glb`);
  const LR = (f) => loadMerged(loader, `nature/${f}.glb`, { dirt: '#d6c7a6', grass: '#8fae5a' });
  const [palms, bushes, rocks, flowers, grass] = await Promise.all([
    Promise.all(['tree_palmTall', 'tree_palmDetailedTall', 'tree_palmBend', 'tree_palmShort', 'tree_palmDetailedShort', 'tree_palm'].map(L)),
    Promise.all(['plant_bush', 'plant_bushDetailed', 'plant_bushLarge', 'plant_bushSmall'].map(L)),
    Promise.all(['rock_largeA', 'rock_largeC', 'rock_smallA', 'rock_smallC'].map(LR)),
    Promise.all(['flower_redA', 'flower_yellowA', 'flower_purpleA'].map(L)),
    Promise.all(['grass', 'grass_large'].map(L)),
  ]);

  const group = new THREE.Group();
  group.name = 'props';
  const rand = mulberry32(42);
  const palmMat = windMaterial(uniforms, 0.05);
  const plantMat = windMaterial(uniforms, 0.03);
  const still = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true });

  // Palms: beaches and parks, in loose groves.
  // Palms line the beaches and gather in groves (noise mask), not a carpet.
  const grove = (d) => Math.sin(d.x * 9.1 + d.z * 3.7) * Math.cos(d.y * 8.3 - d.x * 2.9);
  scatter(group, palms, palmMat, { count: 230, height: [0.42, 0.78], lean: 0.25,
    accept: (d, e, r) => e > 0.02 && e < 0.6 && (e < 0.1 ? r() < 0.7 : grove(d) > 0.25) }, rand);
  scatter(group, bushes, plantMat, { count: 320, height: [0.1, 0.24],
    accept: (d, e, r) => e > 0.1 && e < 0.8 && (grove(d) > -0.1 || r() < 0.3) }, rand);
  scatter(group, flowers, plantMat, { count: 380, height: [0.05, 0.09], castShadow: false,
    accept: (d, e) => e > 0.14 && e < 0.6 && grove(d) < 0.1 }, rand);
  scatter(group, grass, plantMat, { count: 700, height: [0.04, 0.09], castShadow: false,
    accept: (d, e) => e > 0.1 && e < 0.7 }, rand);
  scatter(group, rocks, still, { count: 70, height: [0.06, 0.18], lean: 0.6,
    accept: (d, e) => (e > -0.06 && e < 0.04) || e > 0.5 }, rand);

  return group;
}

/** A few boats circling in deep water, plus moored boats for the pier. */
export async function buildBoats(manager) {
  const loader = new GLTFLoader(manager);
  const [sail, speed, row] = await Promise.all(['boat-sail-a', 'boat-speed-a', 'boat-row-small'].map((f) => loader.loadAsync(`${BASE}water/${f}.glb`)));
  for (const g of [sail, speed, row]) g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { sail: sail.scene, speed: speed.scene, row: row.scene };
}

export function makeBoatRoutes(templates, rand = mulberry32(9)) {
  const routes = [];
  const up = new THREE.Vector3(0, 1, 0);
  let tries = 0;
  while (routes.length < 5 && tries < 4000) {
    tries++;
    const c = randomDir(rand);
    if (elevation(c) > -0.5) continue;
    const radius = 0.12 + rand() * 0.1;
    // Basis around the centre.
    const t1 = new THREE.Vector3().crossVectors(c, Math.abs(c.y) < 0.9 ? up : new THREE.Vector3(1, 0, 0)).normalize();
    const t2 = new THREE.Vector3().crossVectors(c, t1).normalize();
    let ok = true;
    for (let a = 0; a < Math.PI * 2; a += 0.3) {
      const d = c.clone().multiplyScalar(Math.cos(radius)).add(t1.clone().multiplyScalar(Math.sin(radius) * Math.cos(a))).add(t2.clone().multiplyScalar(Math.sin(radius) * Math.sin(a))).normalize();
      if (elevation(d) > -0.18) { ok = false; break; }
    }
    if (!ok) continue;
    const tpl = routes.length % 2 === 0 ? templates.sail : templates.speed;
    const obj = tpl.clone();
    obj.scale.setScalar(tpl === templates.sail ? 0.16 : 0.13);
    const holder = new THREE.Group();
    holder.add(obj);
    routes.push({ c, t1, t2, radius, speed: (0.05 + rand() * 0.05) * (rand() < 0.5 ? -1 : 1), phase: rand() * 6.28, obj: holder });
  }
  return routes;
}

const _bd = new THREE.Vector3(), _bp = new THREE.Vector3(), _bf = new THREE.Vector3(), _bo = new THREE.Vector3(), _bm = new THREE.Matrix4();
function onRoute(r, a, out) {
  return out.copy(r.c).multiplyScalar(Math.cos(r.radius))
    .addScaledVector(r.t1, Math.sin(r.radius) * Math.cos(a))
    .addScaledVector(r.t2, Math.sin(r.radius) * Math.sin(a)).normalize();
}
export function updateBoats(routes, time) {
  for (const r of routes) {
    const a = r.phase + time * r.speed;
    onRoute(r, a, _bd);
    onRoute(r, a - 0.01 * Math.sign(r.speed), _bp);
    const bob = Math.sin(time * 2 + r.phase) * 0.01;
    r.obj.position.copy(_bd).multiplyScalar(R + 0.01 + bob);
    _bf.copy(_bd).sub(_bp).normalize().negate();
    _bm.lookAt(_bo.set(0, 0, 0), _bf, _bd);
    r.obj.quaternion.setFromRotationMatrix(_bm);
    r.obj.rotateZ(Math.sin(time * 1.6 + r.phase) * 0.05);
  }
}
