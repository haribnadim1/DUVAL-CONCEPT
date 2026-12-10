// Crowns: one back tooth between two neighbours.
// 0 check: a broken corner -> 1 the tooth is shaped down -> 2 a ring of light scans it
// -> 3 the new crown appears above, turning -> 4 it comes down and fits.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { materials } from '../tooth-parts.js';
import { molarGeometry, molarRoots, tintY, mats } from '../anatomy.js';
import { molar, MOLAR_ENAMEL, floor, halo, scanRing, sparkles, ramp, bump } from './kit.js';

export default async function build({ scene, accent, reduced }) {
  const group = new THREE.Group();
  scene.add(group);
  const gum = new THREE.Mesh(new RoundedBoxGeometry(7.6, 0.7, 2.4, 4, 0.22), mats.gum());
  gum.position.y = -0.3;
  group.add(gum);
  for (const x of [-2.35, 2.35]) {
    const m = molar();
    m.group.position.x = x;
    m.roots.visible = false;   // hidden in the gum
    group.add(m.group);
  }

  const brokenMat = materials.enamel(), stumpMat = materials.enamel();
  Object.assign(brokenMat, { transparent: true });
  Object.assign(stumpMat, { transparent: true });
  const broken = new THREE.Mesh(tintY(molarGeometry({ chip: 1 }), MOLAR_ENAMEL), brokenMat);
  const stump = new THREE.Mesh(tintY(molarGeometry({ prep: 1 }), MOLAR_ENAMEL), stumpMat);
  const roots = new THREE.Mesh(molarRoots(), materials.root());
  roots.visible = false;
  group.add(broken, stump, roots);

  const capMat = materials.porcelain();
  Object.assign(capMat, { transparent: true });
  const cap = new THREE.Mesh(tintY(molarGeometry({ scale: 1.03 }), [[0, '#f4ecdc'], [0.8, '#fbf8f2'], [1.4, '#ffffff']]), capMat);
  group.add(cap);

  const ring = scanRing(accent, 1.35);
  group.add(ring);
  const chipGlow = halo(scene, accent, 1.8, [0.7, 1.2, 0.4]);
  const shine = sparkles(scene, '#ffffff', [new THREE.Vector3(-0.3, 1.6, 0.4), new THREE.Vector3(0.4, 1.55, 0.1), new THREE.Vector3(0.1, 1.65, -0.3)]);
  floor(scene, -0.42, 10, 3, 0.13);

  return {
    view: { w: 7.8, h: 4.4, target: [0, 0.6, 0], lift: 0.5 },
    update(s, t) {
      const prep = ramp(s, 0.4, 1);
      brokenMat.opacity = 1 - prep; broken.visible = prep < 0.99;
      stumpMat.opacity = prep; stump.visible = prep > 0.01;
      brokenMat.depthWrite = prep < 0.5; stumpMat.depthWrite = prep >= 0.5;
      chipGlow.material.opacity = (1 - prep) * (0.4 + 0.3 * Math.sin(t * 2.5));
      const scan = bump(s, 1.3, 1.7, 2.4, 2.7);
      ring.material.opacity = scan;
      ring.position.y = 0.1 + (0.5 + 0.5 * Math.sin(t * 2.2)) * 1.1;
      const made = ramp(s, 2.4, 2.9);
      const fit = ramp(s, 3.3, 3.95);
      cap.visible = made > 0.01;
      capMat.opacity = made;
      cap.position.y = (1 - fit) * 1.8;
      cap.rotation.y = (1 - fit) * (reduced ? 0 : t * 0.6);
      shine.update(t, ramp(s, 3.9, 4.3));
      group.rotation.y = reduced ? 0.25 : 0.25 + Math.sin(t * 0.28) * 0.2;
    },
  };
}
