// Veneers: six front teeth. 0 natural (uneven, warmer) -> 1 the planned shape in gold outline -> 2 front reshaped
// -> 3 veneers float in front -> 4 veneers move onto the teeth -> 5 done, a slow turn.

import * as THREE from 'three';
import { shellGeometry, rimPoints, materials, ENAMEL, PORCELAIN } from '../tooth-parts.js';
import { frontRow, floor, smooth } from './kit.js';

export default async function build({ scene, accent, reduced }) {
  const natural = materials.enamel();
  natural.color.set('#f1e3c4');                         // a warmer shade before treatment
  const prepped = new THREE.MeshPhysicalMaterial({ color: '#efe2c8', roughness: 0.75, vertexColors: true });
  const veneerMat = materials.porcelain();
  const lineMat = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0, depthWrite: false, depthTest: false, toneMapped: false });
  const ghostMat = new THREE.MeshBasicMaterial({ color: accent.clone().lerp(new THREE.Color('#ffffff'), 0.35), transparent: true, opacity: 0, depthWrite: false, toneMapped: false });

  const row = frontRow({ material: natural, colors: ENAMEL });
  scene.add(row.group);
  const teeth = row.teeth.map((t) => {
    const shellGeo = shellGeometry({ w: t.spec.w, h: t.spec.h, depth: 0.08, lift: 0.01, inset: 1.01, colors: PORCELAIN });
    const veneer = new THREE.Mesh(shellGeo, veneerMat);
    const wire = new THREE.Group();
    const rim = new THREE.CatmullRomCurve3(rimPoints({ w: t.spec.w * 1.01, h: t.spec.h, lift: 0.16 }), true);
    const line = new THREE.Mesh(new THREE.TubeGeometry(rim, 160, 0.03, 6, true), lineMat);
    line.renderOrder = 3;
    const ghost = new THREE.Mesh(shellGeo, ghostMat);
    ghost.position.z = 0.04;
    wire.add(line, ghost);
    t.g.add(veneer, wire);
    return { ...t, veneer, wire };
  });
  floor(scene, -0.35, 11, 3, 0.14).position.z = -1.2;

  return {
    view: { w: 8.6, h: 3.4, target: [0, 0.95, -0.7], lift: 0.2 },
    update(s, time) {
      const design = smooth(s, 0.45, 1.1) * (1 - smooth(s, 2.2, 2.8));
      const prep = smooth(s, 1.55, 2.3);
      const made = smooth(s, 2.55, 3.2);
      const fit = smooth(s, 3.5, 4.4);
      const done = smooth(s, 4.5, 5);
      lineMat.opacity = design;
      ghostMat.opacity = design * 0.32;
      for (const t of teeth) {
        t.crown.material = prep > 0.5 ? prepped : natural;
        t.crown.scale.z = 1 - 0.12 * prep;
        const lag = (Math.abs(t.x) / 4) * 0.25;
        const fly = 1 - smooth(fit, lag, Math.min(1, 0.75 + lag));
        t.veneer.visible = made > 0.01;
        t.veneer.scale.setScalar(0.6 + 0.4 * made);
        t.veneer.position.set(0, 0.25 * fly * made + (reduced ? 0 : Math.sin(time * 0.9 + t.x) * 0.05 * fly), 1.5 * fly);
      }
      veneerMat.transparent = made < 0.99;
      veneerMat.opacity = made;
      row.group.rotation.y = reduced ? 0 : Math.sin(time * 0.35) * (0.05 + 0.13 * done);
      row.group.position.y = reduced ? 0 : Math.sin(time * 0.6) * 0.03;
    },
  };
}
