// Root canal: one back tooth, see-through so the pulp shows.
// 0 diagnosis: the pulp glows and pulses, a glow at a root tip -> 1 numbing: the pulse calms
// -> 2 cleaning: an opening on top, the pulp is cleared from the top down -> 3 filling: the canals fill from the
// bottom up -> 4 restoring: a crown comes down and closes the tooth.

import * as THREE from 'three';
import { materials } from '../tooth-parts.js';
import { molarGeometry, molarRoots, pulpGeometry, tintY, mats } from '../anatomy.js';
import { MOLAR_ENAMEL, floor, halo, ramp } from './kit.js';

export default async function build({ scene, renderer, accent, reduced }) {
  renderer.localClippingEnabled = true;
  const group = new THREE.Group();
  scene.add(group);

  const shellMat = materials.enamel();
  Object.assign(shellMat, { transparent: true, opacity: 0.32, depthWrite: false });
  const rootMat = materials.root();
  Object.assign(rootMat, { transparent: true, opacity: 0.3, depthWrite: false });
  const crown = new THREE.Mesh(tintY(molarGeometry(), MOLAR_ENAMEL), shellMat);
  const roots = new THREE.Mesh(molarRoots(), rootMat);
  crown.renderOrder = 2; roots.renderOrder = 2;

  // The pulp is drawn below a moving plane: clearing moves it down, filling moves a second one up
  const clearPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 2);
  const fillPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), -2);
  const pulpMat = mats.pulp();
  pulpMat.emissive.copy(accent);
  pulpMat.clippingPlanes = [clearPlane];
  const pulp = new THREE.Mesh(pulpGeometry(), pulpMat);
  const fillMat = mats.gutta();
  fillMat.clippingPlanes = [fillPlane];
  const fill = new THREE.Mesh(pulpGeometry(), fillMat);
  fill.scale.set(0.9, 1, 0.9);
  // The opening in the top
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.3, 32), new THREE.MeshBasicMaterial({ color: '#3a2a1c', transparent: true, opacity: 0 }));
  hole.rotation.x = -Math.PI / 2;
  hole.position.y = 1.22;
  group.add(pulp, fill, crown, roots, hole);

  // The new crown
  const capMat = materials.porcelain();
  Object.assign(capMat, { transparent: true, opacity: 0 });
  const cap = new THREE.Mesh(tintY(molarGeometry({ scale: 1.05 }), [[0, '#f4ecdc'], [0.8, '#fbf8f2'], [1.4, '#ffffff']]), capMat);
  cap.position.y = -0.04;
  group.add(cap);

  const tipGlow = halo(scene, accent, 2.2, [0.55, -1.3, 0.2]);
  floor(scene, -1.9, 6, 2.4, 0.13);

  return {
    view: { w: 4, h: 3.9, target: [0, -0.15, 0], lift: 0.22 },
    update(s, t) {
      const calm = ramp(s, 0.5, 1);
      const pulse = 0.5 + 0.5 * Math.sin(t * (4 - 2.5 * calm));
      const clean = ramp(s, 1.3, 2);
      const filled = ramp(s, 2.3, 3);
      const close = ramp(s, 3.3, 3.95);
      pulpMat.emissiveIntensity = (1 - clean) * (0.25 + (1 - calm) * 0.6 * pulse);
      tipGlow.material.opacity = (1 - clean) * (0.35 + (1 - calm) * 0.55 * pulse);
      clearPlane.constant = 1.7 - clean * 4;       // visible below this height
      fillPlane.constant = -2.1 + filled * 3.1;
      fill.visible = filled > 0.01;
      hole.material.opacity = ramp(s, 1.3, 1.5) * (1 - close);
      cap.position.y = -0.04 + (1 - close) * 1.4;
      capMat.opacity = ramp(s, 3.3, 3.5);
      cap.visible = capMat.opacity > 0.01;
      group.rotation.y = reduced ? 0.3 : 0.3 + Math.sin(t * 0.3) * 0.25;
    },
  };
}
