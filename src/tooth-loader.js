// Loading tooth: a lower first molar (two roots) as a glass shell, filling with a pearl liquid
// from the root tips to the cusps as the site loads. One raymarched WebGL2 shader, no libraries,
// so it appears the instant the page opens.

const VERT = `#version 300 es
in vec2 aPos; void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uFill;   // 0 empty .. 1 full
uniform float uSlosh;  // extra wave while the level rises
uniform vec2 uMouse;
out vec4 outColor;

const float BOTTOM = -1.14;  // root tips
const float TOP = 0.66;      // cusp tips

float smin(float a, float b, float k){ float h = clamp(0.5 + 0.5*(b-a)/k, 0.0, 1.0); return mix(b, a, h) - k*h*(1.0-h); }
float smax(float a, float b, float k){ return -smin(-a, -b, k); }
float sdEllipsoid(vec3 p, vec3 r){ float k0 = length(p/r); float k1 = length(p/(r*r)); return k0*(k0-1.0)/k1; }
float sdRoundCone(vec3 p, vec3 a, vec3 b, float r1, float r2){
  vec3 ba = b - a; float l2 = dot(ba,ba); float rr = r1 - r2; float a2 = l2 - rr*rr; float il2 = 1.0/l2;
  vec3 pa = p - a; float y = dot(pa,ba); float z = y - l2; vec3 xv = pa*l2 - ba*y; float x2 = dot(xv,xv);
  float y2 = y*y*l2; float z2 = z*z*l2; float k = sign(rr)*rr*rr*x2;
  if (sign(z)*a2*z2 > k) return sqrt(x2 + z2)*il2 - r2;
  if (sign(y)*a2*y2 < k) return sqrt(x2 + y2)*il2 - r1;
  return (sqrt(x2*a2*il2) + y*rr)*il2 - r1;
}
float sdCapsule(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p-a, ba = b-a; float h = clamp(dot(pa,ba)/dot(ba,ba),0.0,1.0); return length(pa-ba*h)-r; }

// Lower first molar: wide crown with five cusps (three buccal, two lingual), a central groove,
// a narrower neck, and two roots (mesial and distal) curving gently distally.
float tooth(vec3 p){
  // Crown body
  float d = sdEllipsoid(p - vec3(0.0, 0.22, 0.0), vec3(0.62, 0.36, 0.50));
  float occl = sdEllipsoid(p - vec3(0.0, 0.38, 0.0), vec3(0.58, 0.22, 0.46));
  d = smin(d, occl, 0.12);
  // Cusps
  d = smin(d, length(p - vec3(-0.34, 0.52,  0.20)) - 0.17, 0.10);
  d = smin(d, length(p - vec3( 0.02, 0.54,  0.24)) - 0.17, 0.10);
  d = smin(d, length(p - vec3( 0.36, 0.50,  0.18)) - 0.15, 0.10);
  d = smin(d, length(p - vec3(-0.26, 0.54, -0.20)) - 0.18, 0.10);
  d = smin(d, length(p - vec3( 0.24, 0.54, -0.20)) - 0.18, 0.10);
  // Central groove and fossa
  d = smax(d, -sdCapsule(p, vec3(-0.42, 0.66, 0.0), vec3(0.42, 0.66, 0.0), 0.06), 0.07);
  d = smax(d, -(length(p - vec3(0.0, 0.70, 0.0)) - 0.12), 0.06);
  // Neck and root trunk: narrower than the crown, the roots split a little below it
  float neck = sdEllipsoid(p - vec3(0.0, -0.14, 0.0), vec3(0.47, 0.32, 0.39));
  d = smin(d, neck, 0.16);
  // Two roots, mesial and distal: broad, flattened front to back, rounded tips, curving gently distally
  vec3 q = p * vec3(1.0, 1.0, 0.82);
  float mesial = sdRoundCone(q, vec3(-0.25, -0.25, 0.0), vec3(-0.21, -1.02, 0.0), 0.24, 0.11);
  float distal = sdRoundCone(q, vec3( 0.25, -0.25, 0.0), vec3( 0.33, -0.96, 0.0), 0.23, 0.10);
  d = smin(d, mesial, 0.12);
  d = smin(d, distal, 0.12);
  return d;
}

mat3 rotY(float a){ float c = cos(a), s = sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
mat3 rotX(float a){ float c = cos(a), s = sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }

float level(vec3 p){
  float l = mix(BOTTOM, TOP + 0.02, uFill);
  float w = 0.018 + uSlosh * 0.05;
  return l + w * sin(p.x * 7.0 + uTime * 2.2) + w * 0.8 * sin(p.z * 8.0 - uTime * 1.7);
}
// Liquid: the inside of the shell, below the waving level.
float liquid(vec3 p){ return max(tooth(p) + 0.035, p.y - level(p)); }

vec3 nTooth(vec3 p){ vec2 e = vec2(0.0015, 0.0); return normalize(vec3(tooth(p+e.xyy)-tooth(p-e.xyy), tooth(p+e.yxy)-tooth(p-e.yxy), tooth(p+e.yyx)-tooth(p-e.yyx))); }
vec3 nLiquid(vec3 p){ vec2 e = vec2(0.0015, 0.0); return normalize(vec3(liquid(p+e.xyy)-liquid(p-e.xyy), liquid(p+e.yxy)-liquid(p-e.yxy), liquid(p+e.yyx)-liquid(p-e.yyx))); }

vec3 env(vec3 r){
  // Soft studio: bright top, teal-dark sides, warm floor bounce.
  float t = r.y * 0.5 + 0.5;
  vec3 c = mix(vec3(0.03, 0.08, 0.13), vec3(0.75, 0.86, 0.9), smoothstep(0.35, 1.0, t));
  c += vec3(0.95, 0.8, 0.65) * 0.25 * smoothstep(0.2, 0.0, t);
  c += vec3(1.0) * 2.0 * pow(max(dot(r, normalize(vec3(0.6, 0.7, 0.5))), 0.0), 60.0);
  return c;
}

void main(){
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  vec3 ro = vec3(0.0, -0.22, 3.7);
  vec3 rd = normalize(vec3(uv * 0.9, -1.6));
  // Object rotation: slow turn plus a little mouse tilt.
  mat3 R = rotY(uTime * 0.35 + (uMouse.x - 0.5) * 0.6) * rotX(0.18 + (uMouse.y - 0.5) * 0.25);
  mat3 Ri = transpose(R);
  vec3 o = Ri * ro, d = Ri * rd;

  vec4 col = vec4(0.0);
  float t = 0.0; bool hit = false;
  for (int i = 0; i < 110; i++){
    vec3 p = o + d * t;
    float h = tooth(p);
    if (h < 0.0012){ hit = true; break; }
    t += h * 0.9;
    if (t > 7.0) break;
  }
  if (hit){
    vec3 p = o + d * t;
    vec3 n = nTooth(p);
    vec3 v = -d;
    float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    vec3 L = normalize(vec3(0.6, 0.8, 0.6));
    vec3 refl = env(reflect(d, n));

    // Look inside for the liquid (no bending, the shell is thin).
    vec3 inside = vec3(0.0); float insideA = 0.0;
    float t2 = 0.01;
    for (int i = 0; i < 70; i++){
      vec3 q = p + d * t2;
      float h = liquid(q);
      if (h < 0.0015){
        vec3 ln = nLiquid(q);
        bool surface = ln.y > 0.6 && abs(q.y - level(q)) < 0.02;
        float dif = max(dot(ln, L), 0.0) * 0.6 + 0.4;
        float sss = pow(max(dot(-d, L) * 0.5 + 0.5, 0.0), 2.0);
        vec3 pearl = vec3(1.08, 1.05, 1.0) * dif + vec3(1.0, 0.86, 0.72) * 0.16 * sss;
        pearl += vec3(0.55, 0.8, 0.85) * 0.12 * (1.0 - dif);
        if (surface) pearl += vec3(1.0, 0.97, 0.9) * (0.25 + 0.6 * pow(max(dot(reflect(d, ln), L), 0.0), 30.0));
        inside = pearl; insideA = 1.0;
        break;
      }
      t2 += max(h, 0.004);
      if (t2 > 2.5) break;
    }
    // Is this point of the shell itself below the level? Then the shell looks wet and white.
    float below = smoothstep(0.015, -0.015, p.y - level(p));
    // Glass shell: mostly clear, bright at grazing angles.
    float dif = max(dot(n, L), 0.0) * 0.55 + 0.45;
    vec3 frost = vec3(0.86, 0.92, 0.96) * dif;          // milky white shell
    vec3 glass = mix(frost, refl, 0.25 + 0.5 * fres);
    float glassA = 0.42 + 0.5 * fres;
    float spec = pow(max(dot(reflect(-L, n), v), 0.0), 80.0);
    vec3 c = mix(vec3(0.0), inside, insideA);
    float a = max(insideA, 0.0);
    c = c * (1.0 - glassA) + glass * glassA;
    a = a + glassA * (1.0 - a);
    c += spec * 1.2 * a;
    // Meniscus line where the level meets the shell.
    float men = smoothstep(0.03, 0.0, abs(p.y - level(p))) * step(0.001, uFill) * step(uFill, 0.999);
    c += vec3(1.0, 0.92, 0.75) * men * 0.6 * a;
    c = mix(c, c * 1.05, below);
    col = vec4(c, a);
  }
  // Tone and output (premultiplied).
  col.rgb = col.rgb / (1.0 + col.rgb * 0.35);
  col.rgb = pow(col.rgb, vec3(0.95));
  outColor = col; // colour is already premultiplied by coverage above
}`;

function sh(gl, type, src) {
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'compile');
  return s;
}

export function createToothLoader(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  let prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link');
  } catch (e) { console.warn('[tooth loader]', e); return null; }
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  for (const n of ['uRes', 'uTime', 'uFill', 'uSlosh', 'uMouse']) U[n] = gl.getUniformLocation(prog, n);

  return {
    render({ time, fill, slosh, mouseX, mouseY }) {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(U.uRes, w, h);
      gl.uniform1f(U.uTime, time);
      gl.uniform1f(U.uFill, fill);
      gl.uniform1f(U.uSlosh, slosh);
      gl.uniform2f(U.uMouse, mouseX, mouseY);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
