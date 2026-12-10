// Consultation: six front teeth and gum.
// 0 talk: a calm smile -> 1 examination: a line of light sweeps across, each tooth lights as it is checked
// -> 2 photos and X-rays: the view turns into an X-ray, roots show -> 3 options: marks on the teeth that need care.

import * as THREE from 'three';
import { rootGeometry, materials } from '../tooth-parts.js';
import { mats } from '../anatomy.js';
import { frontRow, frontGum, floor, ramp, bump } from './kit.js';

export default async function build({ scene, accent, reduced }) {
  const enamel = materials.enamel();
  const xray = mats.xray('#bfe4ff');
  const row = frontRow({ material: enamel });
  scene.add(row.group);
  const gumMat = mats.gum();
  gumMat.transparent = true;
  const gum = frontGum(gumMat);
  scene.add(gum);

  // X-ray view: dark backdrop, glowing crowns and roots
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(30, 16), new THREE.MeshBasicMaterial({ color: '#0b2236', transparent: true, opacity: 0, depthWrite: false }));
  backdrop.position.set(0, 0.5, -4);
  scene.add(backdrop);
  const rootX = mats.xray('#9fd2ff');
  const xteeth = row.teeth.map((t) => {
    const ghost = new THREE.Group();
    ghost.add(new THREE.Mesh(t.crown.geometry, xray), new THREE.Mesh(rootGeometry({ w: t.spec.w, len: 2.3 }), rootX));
    ghost.position.copy(t.g.position); ghost.rotation.copy(t.g.rotation);
    ghost.visible = false;
    scene.add(ghost);
    return ghost;
  });

  // The checking light: a thin upright bar that sweeps across
  const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 3.2), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0, toneMapped: false, depthTest: false }));
  bar.position.set(0, 1, 0.9);
  scene.add(bar);

  // Marks on two teeth that need attention: a ring and a dot
  const marks = [row.teeth[1], row.teeth[4]].map((t) => {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.022, 8, 48), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0, toneMapped: false }));
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0, toneMapped: false }));
    g.add(ring, dot);
    g.position.set(t.x, 1.25, t.z + 0.75);
    scene.add(g);
    return { g, ring, dot };
  });

  floor(scene, -0.45, 11, 3, 0.13).position.z = -1.2;

  return {
    view: { w: 8.8, h: 4.2, target: [0, 0.75, -0.6], lift: 0.2 },
    update(s, t) {
      const exam = bump(s, 0.5, 0.9, 1.6, 1.9);
      const x = ramp(s, 1.3, 1.85) * (1 - ramp(s, 2.4, 2.85));
      // examination sweep, repeating while on that step
      const sx = (((t * 0.45) % 1) * 2 - 1) * 4.6;
      bar.position.x = sx;
      bar.material.opacity = exam * 0.85;
      for (const tooth of row.teeth) {
        const near = Math.max(0, 1 - Math.abs(tooth.x - sx) / 0.9);
        tooth.crown.scale.setScalar(1 + exam * near * 0.04);
      }
      // X-ray
      backdrop.material.opacity = x * 0.96;
      xray.uniforms.uOpacity.value = x; rootX.uniforms.uOpacity.value = x * 0.9;
      xteeth.forEach((g) => { g.visible = x > 0.02; });
      row.group.visible = x < 0.98;
      gumMat.opacity = 1 - x;
      // plan marks
      marks.forEach((m, i) => {
        const a = ramp(s, 2.4 + i * 0.12, 2.75 + i * 0.12);
        m.ring.material.opacity = a; m.dot.material.opacity = a;
        m.ring.scale.setScalar(0.6 + 0.4 * a + (reduced ? 0 : Math.sin(t * 2 + i) * 0.04 * a));
      });
      row.group.rotation.y = reduced ? 0 : Math.sin(t * 0.3) * 0.06;
      gum.rotation.y = row.group.rotation.y;
      xteeth.forEach((g, i) => { g.rotation.y = row.teeth[i].turn; });
    },
  };
}
