// Six upper front teeth that go through the veneer process as the visitor scrolls the steps.
// setProgress(s) takes a continuous step value: 0 consultation, 1 design, 2 preparing, 3 making, 4 fitting, 5 review.
//   0  natural teeth: uneven lengths, a small gap, a warmer shade
//   1  the planned shape appears as a gold outline over each tooth
//   2  the front of each tooth is reshaped a little (thinner, matte)
//   3  the finished veneers float in front of the teeth
//   4  the veneers move onto the teeth
//   5  done: a slow turn so the light runs across the new smile

import * as THREE from 'three';
import { crownGeometry, shellGeometry, rimPoints, materials, ENAMEL, PORCELAIN, studio, floorShadow } from './tooth-parts.js';

const smooth = THREE.MathUtils.smoothstep;

// Right half of the smile, from the middle out: central, lateral, canine. Mirrored for the left half.
// w = width, h = planned length, natural = the length and tilt the tooth has before treatment.
const TEETH = [
  { w: 1, h: 2.1, natural: { h: 1.92, tilt: 0.05, shift: 0.07 } },
  { w: 0.78, h: 1.78, natural: { h: 1.6, tilt: -0.08, shift: 0.02 } },
  { w: 0.86, h: 1.95, natural: { h: 1.88, tilt: 0.04, shift: 0 } },
];

export async function createSmileScene(canvas, { reduced = false } = {}) {
  let st;
  try { st = await studio(canvas); } catch { return null; }
  const { renderer, scene } = st;
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 80);

  const arch = new THREE.Group();
  scene.add(arch);

  const natural = materials.enamel();
  natural.color.set('#f1e3c4');                         // a warmer, darker shade before treatment
  const prepped = new THREE.MeshPhysicalMaterial({ color: '#efe2c8', roughness: 0.75, vertexColors: true });
  const veneerMat = materials.porcelain();
  // The planned shape, drawn on screen: a gold outline and a faint gold fill
  const lineMat = new THREE.MeshBasicMaterial({ color: '#e0951c', transparent: true, opacity: 0, depthWrite: false, depthTest: false, toneMapped: false });
  const ghostMat = new THREE.MeshBasicMaterial({ color: '#f3b94a', transparent: true, opacity: 0, depthWrite: false, toneMapped: false });

  const teeth = [];
  let x = 0;
  TEETH.forEach((t, k) => {
    for (const side of [1, -1]) {
      const cx = side * (x + t.w * 0.86 + (k === 0 ? t.natural.shift : 0));
      const z = -0.32 * cx * cx;                                   // curve of the arch
      const turn = -side * Math.atan(0.64 * Math.abs(cx)) * 1.05;   // face along the arch
      const g = new THREE.Group();
      g.position.set(cx, 0, z);
      g.rotation.y = turn;
      arch.add(g);

      const crown = new THREE.Mesh(crownGeometry({ w: t.w, h: t.natural.h, colors: ENAMEL }), natural);
      crown.rotation.z = side * t.natural.tilt * 0.5;
      g.add(crown);

      const shellGeo = shellGeometry({ w: t.w, h: t.h, depth: 0.08, lift: 0.01, inset: 1.01, colors: PORCELAIN });
      const veneer = new THREE.Mesh(shellGeo, veneerMat);
      g.add(veneer);

      const wire = new THREE.Group();
      const rim = new THREE.CatmullRomCurve3(rimPoints({ w: t.w * 1.01, h: t.h, lift: 0.16 }), true);
      wire.add(new THREE.Mesh(new THREE.TubeGeometry(rim, 160, 0.03, 6, true), lineMat));
      const ghost = new THREE.Mesh(shellGeo, ghostMat);
      ghost.position.z = 0.04;
      wire.add(ghost);
      wire.children[0].renderOrder = 3;
      g.add(wire);

      teeth.push({ g, crown, veneer, wire, side, k });
    }
    x += t.w * 1.72;
  });

  const shadow = floorShadow(11, 3, 0.14);
  shadow.position.set(0, -0.35, -1.2);
  scene.add(shadow);

  let s = 0, sTarget = 0, width = 1, height = 1;

  function resize() {
    width = canvas.clientWidth || 1; height = canvas.clientHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const d = Math.max(3.4 / (2 * tan), 8.6 / (2 * tan * camera.aspect));
    camera.position.set(0, 1.6, d);
    camera.lookAt(0, 0.95, -0.7);
    camera.updateProjectionMatrix();
  }
  resize();

  function render(time) {
    s += (sTarget - s) * 0.08;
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
      // Veneers: hidden, then floating in front with a slight stagger, then set onto the teeth
      const lag = (Math.abs(t.g.position.x) / 4) * 0.25;
      const fly = 1 - smooth(fit, lag, Math.min(1, 0.75 + lag));
      t.veneer.visible = made > 0.01;
      t.veneer.scale.setScalar(0.6 + 0.4 * made);
      t.veneer.position.set(0, 0.25 * fly * made + (reduced ? 0 : Math.sin(time * 0.9 + t.g.position.x) * 0.05 * fly), 1.5 * fly);
      t.veneer.material.opacity = made;
    }
    veneerMat.transparent = made < 0.99;
    veneerMat.opacity = made;
    arch.rotation.y = reduced ? 0 : Math.sin(time * 0.35) * (0.05 + 0.13 * done);
    arch.position.y = reduced ? 0 : Math.sin(time * 0.6) * 0.03;
    renderer.render(scene, camera);
  }

  return { setProgress(v) { sTarget = v; }, render, resize, dispose: st.dispose };
}
