// Whitening: six front teeth, gum and a shade guide.
// 0 shade check: the marker sits on a darker tab -> 1 the gums are covered -> 2 gel goes on -> 3 the gel works and the
// teeth lighten -> 4 gel and cover gone, the marker moves to a lighter tab.

import * as THREE from 'three';
import { shellGeometry, materials } from '../tooth-parts.js';
import { gumArch, shadeGuide, mats } from '../anatomy.js';
import { frontRow, frontGum, floor, sparkles, ramp } from './kit.js';

export default async function build({ scene, accent, reduced }) {
  const enamel = materials.enamel();
  const before = new THREE.Color('#eedcb0'), after = new THREE.Color('#ffffff');
  const row = frontRow({ material: enamel, natural: false });
  scene.add(row.group);
  const gum = frontGum(mats.gum());
  scene.add(gum);

  // Gum cover: a second, slightly larger roll in a soft blue
  const pts = [];
  for (let x = -4.5; x <= 4.5; x += 0.4) pts.push(new THREE.Vector3(x, 0.06, -0.32 * x * x + 0.09));
  const coverMat = new THREE.MeshPhysicalMaterial({ color: '#7fb4d8', roughness: 0.5, transparent: true, opacity: 0 });
  const cover = new THREE.Mesh(gumArch(pts, { r: 0.47, squash: 0.66 }), coverMat);
  scene.add(cover);

  // Gel on each tooth
  const gelMat = new THREE.MeshPhysicalMaterial({ color: accent.clone().lerp(new THREE.Color('#ffffff'), 0.55), roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0, depthWrite: false, emissive: accent, emissiveIntensity: 0 });
  const gels = row.teeth.map((t) => {
    const gel = new THREE.Mesh(shellGeometry({ w: t.spec.w, h: t.spec.h * 0.92, depth: 0.08, lift: 0.01 }), gelMat);
    gel.position.y = t.spec.h * 0.06;
    t.g.add(gel);
    return gel;
  });

  const guide = shadeGuide();
  guide.group.position.set(0, -0.95, 1.6);
  guide.group.rotation.x = -0.35;
  scene.add(guide.group);

  const shine = sparkles(scene, '#ffffff', row.teeth.map((t) => new THREE.Vector3(t.x - 0.1, 1.4, t.z + 0.55)));
  floor(scene, -1.4, 11, 3.6, 0.12).position.z = -0.6;

  return {
    view: { w: 8.6, h: 4.8, target: [0, 0.35, -0.2], lift: 0.2 },
    update(s, t) {
      const cov = ramp(s, 0.4, 0.95) * (1 - ramp(s, 3.4, 3.9));
      coverMat.opacity = cov * 0.92;
      cover.visible = cov > 0.01;
      const gel = ramp(s, 1.4, 1.95) * (1 - ramp(s, 3.4, 3.9));
      gelMat.opacity = gel * 0.42;
      gels.forEach((g) => { g.visible = gel > 0.01; });
      const work = ramp(s, 2.3, 3.1);
      gelMat.emissiveIntensity = gel * (0.25 + 0.3 * Math.sin(t * 3) ** 2) * (s > 2.2 ? 1 : 0.3);
      enamel.color.copy(before).lerp(after, work);
      // marker: from tab 1 to tab 5
      const k = 1 + 4 * ramp(s, 3.4, 3.95);
      guide.marker.position.x = guide.x(k);
      shine.update(t, ramp(s, 3.6, 4));
      const turn = reduced ? 0 : Math.sin(t * 0.3) * 0.06;
      row.group.rotation.y = turn; gum.rotation.y = turn; cover.rotation.y = turn;
    },
  };
}
