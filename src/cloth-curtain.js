// The curtain as real cloth: two silk panels simulated as particle grids (Verlet integration with
// distance constraints, the same idea as a soft-body cloth, without a physics library).
// The top edge hangs from hooks on a rail. Opening moves the panels sideways exactly like the original
// curtain (locked to the rail, the hem curving slightly behind); the physics shapes the pleats, the sway
// and the light brush of the mouse.
// Same interface as curtain.js: render({ time, open, motion, mouseX, mouseY }), plus dispose().

import * as THREE from 'three';

// ---------- Tuning ----------
const GRAVITY = -7.5;        // world units / s² (screen height = 2 units)
const AIR = 0.986;           // velocity kept per step
const ITERATIONS = 10;       // constraint passes per frame (higher = stiffer silk)
const FULLNESS = 1.4;        // fabric is 40% wider than the rail span when closed, so it always has folds
const FOLD_SPAN = 0.42;      // world units between two hooks of the same side (about one fold)
const HOOK_EVERY = 4;        // columns between hooks
const OPEN_GATHER = 0.72;    // fully open, each panel's inner edge has travelled 72% of the half-width
const PUSH_RADIUS = 0.26;    // mouse influence, world units
const PUSH_STRENGTH = 0.16;  // a gentle brush, not a shove

// ---------- Silk shading (ported from the shader curtain) ----------
const VERT = /* glsl */ `
attribute float aU;          // 0 outer edge .. 1 inner edge
attribute float aV;          // 0 rod .. 1 hem
varying vec3 vN;
varying float vU, vV, vZ;
void main() {
  vN = normal;
  vU = aU; vV = aV; vZ = position.z;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const FRAG = /* glsl */ `
uniform vec2 uRes;
uniform vec2 uMouse;
uniform float uTime;
uniform float uFold;
varying vec3 vN;
varying float vU, vV, vZ;

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec2 p = vec2(gl_FragCoord.x / uRes.x, 1.0 - gl_FragCoord.y / uRes.y);
  float aspect = uRes.x / uRes.y;
  vec3 N = normalize(vN);
  if (N.z < 0.0) N = -N;
  // Fine weave ripple so close up it still reads as silk.
  N = normalize(N + vec3(sin(vU * 420.0 + vV * 3.0) * 0.012, 0.0, 0.0));
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 T = normalize(vec3(0.0, 1.0, 0.0) - N * N.y);   // threads run down the drop

  vec3 albedo = vec3(0.36, 0.62, 1.00);      // the loading screen's blue (#3a6799 to #4677ab) once lit
  vec3 sheen  = vec3(0.66, 0.80, 1.00);      // white-blue silk highlight
  vec3 col = vec3(0.0);

  // Key spotlight from the right, following the cursor a little.
  vec2 kp = vec2(0.80 + (uMouse.x - 0.5) * 0.10, 0.42 + (uMouse.y - 0.5) * 0.08);
  vec3 L = normalize(vec3((kp - p) * vec2(aspect, -1.0), 0.55));
  vec3 H = normalize(L + V);
  float d = length((p - kp) * vec2(aspect * 0.85, 1.0));
  float spot = exp(-d * d * 2.2);
  float diff = pow(max(dot(N, L) * 0.6 + 0.4, 0.0), 2.0);
  float th = dot(T, H);
  float aniso = pow(sqrt(max(1.0 - th * th, 0.0)), 50.0);
  float tight = pow(max(dot(N, H), 0.0), 60.0);
  col += albedo * diff * (0.42 + 1.1 * spot) * vec3(0.75, 0.95, 1.1);
  col += sheen * (aniso * 0.42 + tight * 0.7) * (0.09 + 1.2 * spot);

  // Soft fill from the upper left.
  vec3 L2 = normalize(vec3(-0.6, 0.7, 0.6));
  col += albedo * max(dot(N, L2), 0.0) * 0.35;
  float th2 = dot(T, normalize(L2 + V));
  col += sheen * pow(sqrt(max(1.0 - th2 * th2, 0.0)), 70.0) * 0.06;

  // Occlusion in the valleys of the folds (further back = darker).
  float ao = smoothstep(-1.0, 0.8, vZ / max(uFold, 0.015));
  col *= mix(0.3, 1.0, ao);

  // Darker at the rod and at the floor, rolled hem on the inner edge.
  col *= mix(0.55, 1.0, smoothstep(0.0, 0.16, vV));
  col *= mix(1.0, 0.55, smoothstep(0.78, 1.0, vV));
  col = mix(col, col * 0.45, smoothstep(0.985, 1.0, vU));

  // Film grain, vignette, gentle filmic curve.
  col += (hash(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) * 0.018;
  float vig = smoothstep(1.25, 0.35, length((p - 0.5) * vec2(1.1, 1.3)));
  col *= mix(0.72, 1.0, vig);
  col = col / (1.0 + col * 0.6);
  col = pow(max(col, 0.0), vec3(0.92));
  gl_FragColor = vec4(col, 1.0);
}`;

// Shadow the panels throw onto the stage, in the gap between them.
const SHADOW_FRAG = /* glsl */ `
uniform vec2 uRes;
uniform float uL, uR;   // inner edges in screen 0..1
void main() {
  float x = gl_FragCoord.x / uRes.x;
  float dl = x - uL, dr = uR - x;
  float s = (dl > 0.0 && dr > 0.0) ? 0.55 * (exp(-dl * 28.0) + exp(-dr * 28.0)) : 0.0;
  gl_FragColor = vec4(0.0, 0.0, 0.0, clamp(s, 0.0, 0.8));
}`;

// ---------- One panel of cloth ----------

class Panel {
  /** side: -1 left, +1 right. */
  constructor(side, aspect, rows, material) {
    this.side = side;
    const outer = aspect + 0.1;                    // rail end, well off screen so the outer hem never shows
    const span = outer + 0.04;                     // closed: outer edge to past the centre (panels overlap)
    const folds = Math.max(3, Math.round(span / FOLD_SPAN));
    const cols = folds * 2 * HOOK_EVERY + 1;       // hooks alternate front/back: 2 hooks per fold
    const fabric = span * FULLNESS;
    Object.assign(this, { aspect, outer, cols, rows, segX: fabric / (cols - 1), segY: 2.16 / (rows - 1) });

    const n = cols * rows;
    this.pos = new Float32Array(n * 3);
    this.prev = new Float32Array(n * 3);
    const u = new Float32Array(n), v = new Float32Array(n);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const i = r * cols + c; u[i] = c / (cols - 1); v[i] = r / (rows - 1); }

    // Constraints: [a, b, rest, mode] packed. Cloth resists stretching but not squeezing (it folds instead),
    // so the links across and down only pull (mode 1). A skip-one link down the drop pushes and pulls
    // (mode 0) so the silk keeps some body instead of crumpling like paper.
    const links = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (c + 1 < cols) links.push(i, i + 1, this.segX, 1);
      if (r + 1 < rows) links.push(i, i + cols, this.segY, 1);
      if (r + 2 < rows) links.push(i, i + 2 * cols, this.segY * 2, 0);
    }
    this.links = new Float32Array(links);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aU', new THREE.BufferAttribute(u, 1));
    geo.setAttribute('aV', new THREE.BufferAttribute(v, 1));
    const idx = [];
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c, b = a + 1, d = a + cols, e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
    geo.setIndex(idx);
    this.mesh = new THREE.Mesh(geo, material);
    this.mesh.frustumCulled = false;

    this.fold = 0;
    this.pin(0);
    // Start hanging straight down from the rail, already pleated like the top.
    for (let r = 1; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = (r * cols + c) * 3;
      this.pos[i] = this.pos[c * 3];
      this.pos[i + 1] = 1.08 - r * this.segY;
      this.pos[i + 2] = this.pos[c * 3 + 2];
    }
    this.prev.set(this.pos);
    // Let it settle into its hang before anyone sees it.
    for (let k = 0; k < 90; k++) this.step(1 / 60, 1 / 60, 0, 0);
    geo.computeVertexNormals();
  }

  /** Place the top row on the rail: hooks spread between the outer end and the inner edge, pleated. */
  pin(open) {
    const { cols, outer, side, pos } = this;
    const xo = side * outer;
    const xi = side * (-0.04 + outer * OPEN_GATHER * open);
    const hooks = (cols - 1) / HOOK_EVERY;
    const dx = Math.abs(xi - xo) / hooks;
    const len = this.segX * HOOK_EVERY;
    // Fabric between two hooks is longer than their spacing; the spare length becomes pleat depth.
    this.fold = Math.min(0.16, 0.5 * Math.sqrt(Math.max(len * len - dx * dx, 0)));
    for (let c = 0; c < cols; c++) {
      const t = c / (cols - 1);
      pos[c * 3] = xo + (xi - xo) * t;
      pos[c * 3 + 1] = 1.08;
      pos[c * 3 + 2] = this.fold * Math.cos((Math.PI * c) / HOOK_EVERY);
    }
    this.innerX = xi;
    // The original curtain's hem curve: the bottom trails toward the middle mid-way through opening.
    this.lag = 0.07 * this.aspect * Math.sin(Math.PI * open);
  }

  /** One time-corrected Verlet step, then constraint passes. */
  step(dt, dtPrev, time, wind) {
    const { pos, prev, cols, links } = this;
    const n = pos.length / 3;
    const ratio = dt / dtPrev, g = GRAVITY * dt * dt;
    const { rows, side, lag } = this;
    for (let i = cols; i < n; i++) {           // row 0 is pinned to the rail
      const k = i * 3, c = i % cols, r = (i - c) / cols;
      // Sideways position is set, not simulated: each column sits under its hook (original opening).
      const u = c / (cols - 1), v = r / (rows - 1);
      const x = pos[c * 3] - side * lag * u * v * v;
      pos[k] = prev[k] = x;
      const y = pos[k + 1], z = pos[k + 2];
      const gust = wind * Math.sin(time * 0.7 + x * 1.6 + y * 0.9) * dt * dt * (i / n);
      pos[k + 1] = y + (y - prev[k + 1]) * AIR * ratio + g;
      pos[k + 2] = z + (z - prev[k + 2]) * AIR * ratio + gust;
      prev[k + 1] = y; prev[k + 2] = z;
    }
    for (let it = 0; it < ITERATIONS; it++) {
      for (let l = 0; l < links.length; l += 4) {
        const a = links[l], b = links[l + 1], rest = links[l + 2];
        const ka = a * 3, kb = b * 3;
        const dx = pos[kb] - pos[ka], dy = pos[kb + 1] - pos[ka + 1], dz = pos[kb + 2] - pos[ka + 2];
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        if (links[l + 3] === 1 && dist <= rest) continue;   // slack: let it fold
        const diff = (dist - rest) / dist;
        const pa = a >= cols, pb = b >= cols;   // top row does not move
        const wa = pa ? (pb ? 0.5 : 1) : 0, wb = pb ? (pa ? 0.5 : 1) : 0;
        pos[ka + 1] += dy * diff * wa; pos[ka + 2] += dz * diff * wa;   // x stays on the rail's path
        pos[kb + 1] -= dy * diff * wb; pos[kb + 2] -= dz * diff * wb;
      }
    }
  }

  /** The mouse brushing past pushes the silk back a little. */
  push(px, py, vx, vy, dt) {
    const { pos, cols } = this;
    const speed = Math.min(Math.hypot(vx, vy), 3);
    if (speed < 0.05) return;
    const n = pos.length / 3, r2 = PUSH_RADIUS * PUSH_RADIUS;
    for (let i = cols; i < n; i++) {
      const k = i * 3, dx = pos[k] - px, dy = pos[k + 1] - py, d2 = dx * dx + dy * dy;
      if (d2 > r2) continue;
      const f = (1 - d2 / r2) ** 2 * PUSH_STRENGTH * speed * dt;
      pos[k + 2] -= f * 0.12;
      pos[k + 1] += vy * f * 0.02;
    }
  }

  sync() {
    const geo = this.mesh.geometry;
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
  }
}

// ---------- Curtain ----------

/** Returns null if WebGL is unavailable (the caller falls back to the shader curtain). */
export function createClothCurtain(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  } catch { return null; }
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  // Narrow lens far back: the silk looks flat-on like the old curtain, but folds still have depth.
  const camera = new THREE.PerspectiveCamera(20, 1, 0.1, 50);
  camera.position.set(0, 0, 1 / Math.tan(THREE.MathUtils.degToRad(10)));

  const uniforms = { uRes: { value: new THREE.Vector2() }, uMouse: { value: new THREE.Vector2(0.5, 0.5) }, uTime: { value: 0 }, uFold: { value: 0.05 } };
  const silk = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, side: THREE.DoubleSide });

  const shadowU = { uRes: uniforms.uRes, uL: { value: 0.5 }, uR: { value: 0.5 } };
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.999, 1.0); }', fragmentShader: SHADOW_FRAG,
    uniforms: shadowU, transparent: true, depthWrite: false, depthTest: true, // sits at the back: the silk hides it
  }));
  shadow.frustumCulled = false;
  shadow.renderOrder = -1;
  scene.add(shadow);

  let panels = [];
  let aspect = 0;
  const small = () => window.innerWidth < 760;
  function build() {
    panels.forEach((p) => { scene.remove(p.mesh); p.mesh.geometry.dispose(); });
    const rows = small() ? 30 : 40;
    panels = [new Panel(-1, aspect, rows, silk), new Panel(1, aspect, rows, silk)];
    panels.forEach((p) => scene.add(p.mesh));
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small() ? 1.5 : 1.75));
    renderer.setSize(w, h, false);
    renderer.getDrawingBufferSize(uniforms.uRes.value);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (Math.abs(camera.aspect - aspect) > 0.01) { aspect = camera.aspect; build(); }
  }
  resize();
  window.addEventListener('resize', resize);

  // Raw pointer in world units, with velocity, for brushing the silk.
  const pointer = { x: 0, y: 0, vx: 0, vy: 0, t: 0, seen: false };
  const onMove = (e) => {
    const now = performance.now() / 1000;
    const x = (e.clientX / window.innerWidth * 2 - 1) * aspect, y = -(e.clientY / window.innerHeight * 2 - 1);
    if (pointer.seen) {
      const dt = Math.max(now - pointer.t, 1 / 240);
      pointer.vx = pointer.vx * 0.5 + ((x - pointer.x) / dt) * 0.5;
      pointer.vy = pointer.vy * 0.5 + ((y - pointer.y) / dt) * 0.5;
    }
    Object.assign(pointer, { x, y, t: now, seen: true });
  };
  window.addEventListener('pointermove', onMove, { passive: true });

  let lastTime = null, dtPrev = 1 / 60;
  function render({ time, open, motion = 1, mouseX = 0.5, mouseY = 0.5 }) {
    resize();
    const dt = lastTime === null ? 1 / 60 : Math.min(1 / 30, Math.max(1 / 240, time - lastTime));
    lastTime = time;
    // The pointer's velocity fades if it stops moving.
    if (performance.now() / 1000 - pointer.t > 0.05) { pointer.vx *= 0.8; pointer.vy *= 0.8; }

    for (const p of panels) {
      p.pin(open);
      p.step(dt, dtPrev, time, motion * 0.9);
      if (motion && pointer.seen) p.push(pointer.x, pointer.y, pointer.vx, pointer.vy, dt);
      p.sync();
    }
    dtPrev = dt;

    uniforms.uTime.value = time;
    uniforms.uMouse.value.set(mouseX, mouseY);
    uniforms.uFold.value = Math.max(panels[0].fold, 0.02);
    shadowU.uL.value = 0.5 + panels[0].innerX / (2 * aspect);
    shadowU.uR.value = 0.5 + panels[1].innerX / (2 * aspect);
    renderer.render(scene, camera);
  }

  function dispose() {
    window.removeEventListener('resize', resize);
    window.removeEventListener('pointermove', onMove);
    panels.forEach((p) => p.mesh.geometry.dispose());
    silk.dispose();
    shadow.geometry.dispose();
    shadow.material.dispose();
    renderer.dispose();
  }

  return { render, dispose };
}
