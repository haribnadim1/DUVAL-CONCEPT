// Fillings: one back tooth, seen from above at an angle.
// 0 decay: a dark patch in the biting surface -> 1 numbing -> 2 removing: the decay goes, a clean cavity is left
// -> 3 filling: composite builds up in layers, each set with a flash of blue curing light -> 4 polished: it shines.

import * as THREE from 'three';
import { materials } from '../tooth-parts.js';
import { molarGeometry, molarRoots, plugGeometry, tintY, mats } from '../anatomy.js';
import { MOLAR_ENAMEL, floor, halo, lightCone, sparkles, ramp } from './kit.js';

export default async function build({ scene, accent, reduced }) {
  const group = new THREE.Group();
  scene.add(group);
  const tooth = new THREE.Mesh(tintY(molarGeometry({ cavity: 1 }), MOLAR_ENAMEL), materials.enamel());
  const roots = new THREE.Mesh(molarRoots(), materials.root());
  group.add(tooth, roots);

  const decay = new THREE.Mesh(plugGeometry(), mats.decay());
  decay.scale.set(0.98, 0.86, 0.98);
  group.add(decay);
  const fillMat = mats.composite();
  fillMat.emissive.copy(accent);
  const fill = new THREE.Mesh(plugGeometry(), fillMat);
  group.add(fill);

  // Curing light from above
  const cone = lightCone(accent, { r: 0.75, h: 2.4 });
  cone.position.set(0, 3.7, 0);
  scene.add(cone);
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.2, 24), new THREE.MeshPhysicalMaterial({ color: '#2a2f3a', roughness: 0.3, metalness: 0.4, transparent: true, opacity: 0 }));
  tip.position.set(0, 4.3, 0);
  scene.add(tip);

  const warn = halo(scene, new THREE.Color('#b0703a'), 2, [0, 1.4, 0]);
  const shine = sparkles(scene, '#ffffff', [new THREE.Vector3(-0.2, 1.42, 0.25), new THREE.Vector3(0.25, 1.38, -0.1), new THREE.Vector3(0.05, 1.45, 0.05), new THREE.Vector3(0.45, 1.3, 0.3)]);
  floor(scene, -1.7, 6, 2.6, 0.13);

  return {
    view: { w: 3.6, h: 3.3, target: [0, 0.55, 0], lift: 0.7 },
    update(s, t) {
      const remove = ramp(s, 1.3, 2);
      decay.scale.set(0.98 * (1 - remove * 0.3), 0.86 * (1 - remove), 0.98 * (1 - remove * 0.3));
      decay.visible = remove < 0.98;
      warn.material.opacity = (1 - remove) * (0.35 + 0.25 * Math.sin(t * 2.5));
      // three layers, each grows then gets a light flash
      const f = ramp(s, 2.2, 3.1);
      const layers = Math.min(3, f * 3);
      const level = Math.floor(layers) + ramp(layers % 1, 0, 0.55);
      fill.visible = f > 0.01;
      fill.scale.set(1, Math.max(0.001, Math.min(1, level / 3)), 1);
      fill.position.y = 0.62 * (1 - fill.scale.y);
      const flash = f > 0.01 && f < 0.999 ? ramp(layers % 1, 0.55, 0.7) * (1 - ramp(layers % 1, 0.85, 1)) : 0;
      const lamp = ramp(s, 2.1, 2.3) * (1 - ramp(s, 3.1, 3.3));
      cone.material.opacity = flash * 0.5 + lamp * 0.05;
      tip.material.opacity = lamp;
      tip.visible = lamp > 0.01;
      fillMat.emissiveIntensity = flash * 0.7;
      shine.update(t, ramp(s, 3.3, 3.8));
      group.rotation.y = reduced ? 0.4 : 0.4 + t * 0.12;
    },
  };
}
