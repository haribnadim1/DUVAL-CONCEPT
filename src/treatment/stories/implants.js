// Implants: three back-tooth places in a block of bone, the middle one empty.
// 0 planning: the implant and tooth appear as an outline in the gap -> 1 the implant turns down into the bone
// -> 2 healing: the bone around it glows as it grows on -> 3 the abutment goes on -> 4 the new crown comes down.

import * as THREE from 'three';
import { materials } from '../tooth-parts.js';
import { molarGeometry, implantGeometry, abutmentGeometry, boneGeometry, tintY, mats } from '../anatomy.js';
import { molar, MOLAR_ENAMEL, floor, halo, ramp } from './kit.js';

export default async function build({ scene, accent, reduced }) {
  const group = new THREE.Group();
  scene.add(group);
  const GUM_TOP = 0.2;

  const boneMat = mats.bone();
  Object.assign(boneMat, { transparent: true, opacity: 1 });
  const bone = new THREE.Mesh(boneGeometry({ w: 7.4, h: 2.4, d: 2.5 }), boneMat);
  bone.position.y = -0.15;
  const gumMat = mats.gum();
  Object.assign(gumMat, { transparent: true });
  const gum = new THREE.Mesh(boneGeometry({ w: 7.5, h: 0.4, d: 2.6 }), gumMat);
  gum.position.y = GUM_TOP;
  group.add(bone, gum);

  for (const x of [-2.4, 2.4]) {
    const m = molar();
    m.group.position.set(x, GUM_TOP - 0.15, 0);
    group.add(m.group);
  }

  // Planning outline: see-through implant and tooth in the accent colour
  const ghostMat = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  const ghost = new THREE.Group();
  const gImplant = new THREE.Mesh(implantGeometry(), ghostMat);
  const gCrown = new THREE.Mesh(molarGeometry(), ghostMat);
  gCrown.position.y = 0.7;
  ghost.add(gImplant, gCrown);
  ghost.position.y = GUM_TOP - 0.25;
  group.add(ghost);

  const ti = mats.titanium();
  const implant = new THREE.Mesh(implantGeometry(), ti);
  const abutment = new THREE.Mesh(abutmentGeometry(), mats.titanium());
  const crown = new THREE.Mesh(tintY(molarGeometry(), MOLAR_ENAMEL), materials.porcelain());
  group.add(implant, abutment, crown);

  const heal = halo(scene, accent, 3, [0, -0.9, 0.6]);
  floor(scene, -2.8, 10, 3, 0.12);

  return {
    view: { w: 7.4, h: 5.6, target: [0, -0.4, 0], lift: 0.32 },
    update(s, t) {
      const plan = 1 - ramp(s, 0.55, 0.95);
      ghostMat.opacity = plan * (0.28 + 0.12 * Math.sin(t * 2.5));
      ghost.visible = plan > 0.01;
      const place = ramp(s, 0.45, 1);
      implant.visible = place > 0.01;
      implant.position.y = GUM_TOP - 0.25 + (1 - place) * 2.4;
      implant.rotation.y = place * Math.PI * 6;
      const see = ramp(s, 0.3, 0.7) * (1 - ramp(s, 3.4, 3.9));
      boneMat.opacity = 1 - see * 0.62;
      gumMat.opacity = 1 - see * 0.7;
      boneMat.depthWrite = gumMat.depthWrite = see < 0.05;
      const healing = ramp(s, 1.4, 1.9) * (1 - ramp(s, 2.4, 2.8));
      heal.material.opacity = healing * (0.55 + 0.35 * Math.sin(t * 2));
      ti.emissive.copy(accent); ti.emissiveIntensity = healing * 0.4;
      const ab = ramp(s, 2.3, 2.9);
      abutment.visible = ab > 0.01;
      abutment.position.y = GUM_TOP - 0.21 + (1 - ab) * 1.6;
      const cr = ramp(s, 3.3, 3.95);
      crown.visible = cr > 0.01;
      crown.position.y = GUM_TOP + 0.1 + (1 - cr) * 2;
      group.rotation.y = reduced ? -0.35 : -0.35 + Math.sin(t * 0.25) * 0.15;
    },
  };
}
