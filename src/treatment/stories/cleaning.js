// Cleaning: six front teeth and gum, with plaque and tartar.
// 0 check: gums red and puffy -> 1 tartar removed, sweeping across -> 2 deep clean: gum turns see-through, deposits on
// the roots are cleared -> 3 polish: the film lifts and the teeth shine -> 4 healthy pink gums.

import * as THREE from 'three';
import { shellGeometry, rootGeometry, materials } from '../tooth-parts.js';
import { crustGeometry, mats } from '../anatomy.js';
import { frontRow, frontGum, floor, sparkles, ramp } from './kit.js';

export default async function build({ scene, accent, reduced }) {
  const row = frontRow({ material: materials.enamel() });
  scene.add(row.group);
  const gumMat = mats.gum();
  gumMat.transparent = true;
  const gum = frontGum(gumMat);
  scene.add(gum);
  const healthy = new THREE.Color('#e29b97'), sore = new THREE.Color('#d0605c');

  const tartarMat = mats.tartar(), plaqueMat = mats.plaque(), rootMat = materials.root();
  rootMat.transparent = true;
  const deep = mats.tartar();
  deep.color.set('#8a6a3c');
  const teeth = row.teeth.map((t, i) => {
    const crust = new THREE.Mesh(crustGeometry({ count: 26, width: t.spec.w * 1.1, y: 0.16, spread: 0.18, z: 0.34, size: 0.06, seed: 11 + i * 7 }), tartarMat);
    const film = new THREE.Mesh(shellGeometry({ w: t.spec.w, h: t.spec.natural.h, depth: 0.04, lift: 0.005 }), plaqueMat);
    const root = new THREE.Mesh(rootGeometry({ w: t.spec.w, len: 2 }), rootMat);
    const under = new THREE.Mesh(crustGeometry({ count: 14, width: t.spec.w * 0.7, y: -0.45, spread: 0.3, z: 0.22, size: 0.05, seed: 3 + i * 5 }), deep);
    root.visible = under.visible = false;
    t.g.add(crust, film, root, under);
    return { ...t, crust, film, root, under };
  });
  const shine = sparkles(scene, '#ffffff', row.teeth.map((t) => new THREE.Vector3(t.x + 0.15, 1.2, t.z + 0.55)));

  floor(scene, -0.45, 11, 3, 0.13).position.z = -1.2;

  return {
    view: { w: 8.8, h: 4, target: [0, 0.55, -0.6], lift: 0.22 },
    update(s, t) {
      // sweep: each tooth is cleaned when the sweep passes its x
      const sweep1 = ramp(s, 0.4, 1.1) * 10 - 5;
      const deepOn = ramp(s, 1.3, 1.8) * (1 - ramp(s, 2.4, 2.8));
      const sweep2 = ramp(s, 1.7, 2.2) * 10 - 5;
      const polish = ramp(s, 2.4, 3);
      for (const tt of teeth) {
        const c1 = ramp(sweep1 - tt.x, -0.4, 0.4);
        tt.crust.scale.setScalar(Math.max(0.001, 1 - c1));
        tt.crust.visible = c1 < 0.99;
        tt.root.visible = tt.under.visible = deepOn > 0.01;
        rootMat.opacity = deepOn;
        const c2 = ramp(sweep2 - tt.x, -0.4, 0.4);
        tt.under.scale.setScalar(Math.max(0.001, 1 - c2));
        tt.film.visible = polish < 0.99;
      }
      plaqueMat.opacity = 0.72 * (1 - polish);
      gumMat.opacity = 1 - deepOn * 0.75;
      gumMat.depthWrite = deepOn < 0.1;
      const calm = ramp(s, 1.3, 3.6);
      gumMat.color.copy(sore).lerp(healthy, calm);
      gum.scale.set(1, 1 + (1 - calm) * 0.08, 1 + (1 - calm) * 0.06);
      shine.update(t, ramp(s, 2.6, 3.1));
      const turn = reduced ? 0 : Math.sin(t * 0.3) * 0.07;
      row.group.rotation.y = turn; gum.rotation.y = turn;
    },
  };
}
