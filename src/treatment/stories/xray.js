// X-ray: a back tooth in its bone, with neighbours.
// 0 positioning: a sensor slides in behind -> 1 taking the image: a short beam of light
// -> 2 the image: everything turns to an X-ray, roots, pulp and bone show -> 3 reading it: marks on what matters.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { materials } from '../tooth-parts.js';
import { molarGeometry, molarRoots, pulpGeometry, boneGeometry, mats } from '../anatomy.js';
import { molar, floor, lightCone, ramp, bump } from './kit.js';

export default async function build({ scene, accent, reduced }) {
  const group = new THREE.Group();
  scene.add(group);
  const xBright = mats.xray('#d8efff'), xRoot = mats.xray('#9fd2ff'), xBone = mats.xray('#5f8fb8'), xPulp = mats.xray('#ffffff');

  const boneMat = mats.bone();
  boneMat.transparent = true;
  const bone = new THREE.Mesh(boneGeometry({ w: 7.2, h: 2.2, d: 2.4 }), boneMat);
  bone.position.y = 0.05;
  group.add(bone);
  const gumMat = mats.gum();
  gumMat.transparent = true;
  const gum = new THREE.Mesh(boneGeometry({ w: 7.3, h: 0.42, d: 2.5 }), gumMat);
  gum.position.y = 0.3;
  group.add(gum);

  const teeth = [-2.25, 0, 2.25].map((x) => {
    const m = molar({ crownMat: materials.enamel(), rootMat: materials.root() });
    m.group.position.x = x;
    group.add(m.group);
    // X-ray twin of the same tooth
    const ghost = new THREE.Group();
    ghost.add(new THREE.Mesh(m.crown.geometry, xBright), new THREE.Mesh(m.roots.geometry, xRoot), new THREE.Mesh(pulpGeometry(), xPulp));
    ghost.position.x = x;
    ghost.visible = false;
    group.add(ghost);
    return { ...m, ghost, x };
  });
  const boneGhost = new THREE.Mesh(bone.geometry, xBone);
  boneGhost.position.copy(bone.position);
  boneGhost.visible = false;
  group.add(boneGhost);

  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(30, 18), new THREE.MeshBasicMaterial({ color: '#0b2236', transparent: true, opacity: 0, depthWrite: false }));
  backdrop.position.set(0, 0, -4);
  scene.add(backdrop);

  // Sensor plate behind the middle tooth
  const sensor = new THREE.Mesh(new RoundedBoxGeometry(2.2, 2.6, 0.16, 4, 0.08), new THREE.MeshPhysicalMaterial({ color: '#1c3346', roughness: 0.4, clearcoat: 0.6 }));
  sensor.position.set(0, 0.3, -1.4);
  scene.add(sensor);
  const sensorGlow = new THREE.Mesh(new THREE.PlaneGeometry(2, 2.4), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0, toneMapped: false }));
  sensorGlow.position.set(0, 0.3, -1.3);
  scene.add(sensorGlow);

  // The beam, from the front towards the sensor
  const beam = lightCone(accent, { r: 1.1, h: 4.6 });
  beam.rotation.x = Math.PI / 2;
  beam.position.set(0, 0.4, 3.4);
  scene.add(beam);

  // Marks: the tip of a root, and the space between two teeth
  const ring = (x, y, z) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 8, 48), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0, toneMapped: false, depthTest: false }));
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  };
  const marks = [ring(0.42, -1.45, 0.6), ring(1.12, 1.1, 0.8)];

  floor(scene, -2.3, 10, 3, 0.12);

  return {
    view: { w: 7.6, h: 5.2, target: [0, -0.1, 0], lift: 0.14 },
    update(s, t) {
      const slide = 1;
      sensor.position.x = (1 - slide) * 5;
      sensor.visible = slide > 0.01;
      const shot = bump(s, 0.7, 1, 1.3, 1.7);
      const flash = shot * (0.6 + 0.4 * Math.sin(t * 9) ** 2);
      beam.material.opacity = flash * 0.2;
      sensorGlow.material.opacity = flash * 0.5;
      const x = ramp(s, 1.3, 1.9);
      backdrop.material.opacity = x * 0.97;
      for (const m of [xBright, xRoot, xBone, xPulp]) m.uniforms.uOpacity.value = x;
      xBone.uniforms.uOpacity.value = x * 0.55;
      teeth.forEach((tt) => { tt.ghost.visible = x > 0.02; tt.group.visible = x < 0.98; });
      boneGhost.visible = x > 0.02;
      bone.visible = x < 0.98;
      boneMat.opacity = 1 - x;
      gumMat.opacity = 1 - x; gum.visible = x < 0.98;
      sensor.material.opacity = 1;
      const read = ramp(s, 2.35, 2.85);
      marks.forEach((m, i) => { m.material.opacity = read * (0.75 + 0.25 * Math.sin(t * 3 + i)); m.scale.setScalar(0.7 + 0.3 * read); });
      group.rotation.y = reduced ? 0 : Math.sin(t * 0.25) * 0.08;
    },
  };
}
