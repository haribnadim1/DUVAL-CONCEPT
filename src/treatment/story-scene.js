// Runs a treatment's step story: the 3D scene beside "How it works" that changes as the steps scroll past.
// Each story lives in stories/<name>.js and exports a default async function:
//   build({ scene, renderer, accent, reduced }) -> { view: { w, h, target: [x, y, z], lift }, update(s, time) }
// `s` is the step as a continuous number: 0 = first step, 1 = second ... (fractions between steps).

import * as THREE from 'three';
import { studio } from './tooth-parts.js';

const STORIES = import.meta.glob('./stories/*.js');

export async function createStoryScene(canvas, name, { accent = '#e9a93a', reduced = false } = {}) {
  const load = STORIES[`./stories/${name}.js`];
  if (!load) return null;
  let st;
  try { st = await studio(canvas); } catch { return null; }
  const { renderer, scene } = st;
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
  const story = await (await load()).default({ scene, renderer, accent: new THREE.Color(accent), reduced });
  const { w, h, target, lift = 0.25 } = story.view;

  let s = 0, sTarget = 0;
  function resize() {
    const cw = canvas.clientWidth || 1, ch = canvas.clientHeight || 1;
    renderer.setSize(cw, ch, false);
    camera.aspect = cw / ch;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const d = Math.max(h / (2 * tan), w / (2 * tan * camera.aspect));
    camera.position.set(target[0], target[1] + d * lift, target[2] + d);
    camera.lookAt(target[0], target[1], target[2]);
    camera.updateProjectionMatrix();
  }
  resize();

  return {
    setProgress(v) { sTarget = v; },
    render(time) {
      s += (sTarget - s) * 0.08;
      story.update(s, time);
      renderer.render(scene, camera);
    },
    resize, dispose: st.dispose,
  };
}
