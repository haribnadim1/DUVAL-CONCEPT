// Silk stage curtain, drawn in one full-screen WebGL2 fragment shader.
// Two panels hang from the top, sway gently, and gather toward the sides as `open` goes 0 -> 1.

const VERT = `#version 300 es
in vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2  uRes;
uniform float uTime;
uniform float uOpen;    // 0 closed, 1 fully parted (top of the curtain)
uniform float uHem;     // same for the bottom edge, which trails the top on a spring
uniform float uMotion;  // 0 = reduced motion, 1 = normal
uniform float uKick;    // extra billow while the curtain is being pulled
uniform vec2  uMouse;   // 0..1, y down
out vec4 outColor;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}

// Fold height of a panel. s: distance along the fabric from the outer edge, in screen heights
// (fixed fabric width, so folds keep a real size on any screen). v: 0 top -> 1 bottom.
float folds(float s, float v, float seed){
  float t = uTime;
  float m = uMotion * (1.0 + uKick * 2.5);
  // Hung from the top: the hem moves, the rod does not.
  float hang = v * v;
  float sway = m * hang * (0.010 * sin(t * 0.55 + s * 2.1 + seed)
                         + 0.006 * sin(t * 0.93 + s * 5.3 + seed * 2.0)
                         + 0.003 * sin(t * 1.7  + v * 4.0 + s * 9.0));
  float x = s + sway;
  // Folds flare a little toward the floor.
  x *= 1.0 - 0.06 * v;
  float irregular = noise(vec2(x * 2.2 + seed, 0.5)) * 2.6;
  float h = 0.0;
  h += sin(x * 6.28318 * 4.6 + irregular + seed) * 1.0;          // main folds, about one per 0.22 screen heights
  h += sin(x * 6.28318 * 2.1 + seed * 1.7 + v * 0.7) * 0.6;       // big swells
  h += sin(x * 6.28318 * 9.8 + 1.7 + seed + noise(vec2(x * 6.0, v * 1.5 + seed)) * 2.5) * 0.16;
  // Slow ripple travelling down the silk.
  h += m * 0.05 * sin(x * 6.28318 * 14.0 - t * 1.2 + v * 6.0 + seed);
  // Fine weave variation.
  h += (noise(vec2(x * 90.0, v * 3.0 + seed)) - 0.5) * 0.03;
  return h;
}

vec3 shadePanel(float u, float v, float panelW, float seed, vec2 p, float aspect){
  // Fabric is half the screen wide when closed; gathering squeezes it into panelW.
  float fabric = max(0.5 * aspect, 0.85); // phones keep several folds per panel
  float sF = u * fabric;
  float e = 0.0015;
  float h   = folds(sF, v, seed);
  float hU  = folds(sF + e, v, seed);
  float hV  = folds(sF, v + e, seed);
  // Screen-space slopes: the narrower the panel, the steeper the gathered folds.
  float squeeze = 0.5 / max(panelW, 0.05);
  float dx = (hU - h) / e * squeeze * 0.06;
  float dy = (hV - h) / e * 0.004;
  vec3 N = normalize(vec3(-dx, -dy, 1.0));
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 T = normalize(vec3(0.0, 1.0, dy)); // threads run down the drop

  vec3 albedo = vec3(0.020, 0.072, 0.135);   // deep Duval navy
  vec3 sheen  = vec3(0.50, 0.86, 0.95);      // teal-white silk highlight
  vec3 col = vec3(0.0);

  // Key spotlight from the right, following the cursor a little.
  vec2 kp = vec2(0.80 + (uMouse.x - 0.5) * 0.10, 0.42 + (uMouse.y - 0.5) * 0.08);
  vec3 L = normalize(vec3((kp - p) * vec2(aspect, -1.0), 0.55));
  vec3 H = normalize(L + V);
  float d = length((p - kp) * vec2(aspect * 0.85, 1.0));
  float spot = exp(-d * d * 2.2);
  float diff = pow(max(dot(N, L) * 0.6 + 0.4, 0.0), 2.0);
  float th = dot(T, H);
  float aniso = pow(sqrt(max(1.0 - th * th, 0.0)), 50.0);           // Kajiya-Kay silk band
  float tight = pow(max(dot(N, H), 0.0), 60.0);
  col += albedo * diff * (0.35 + 3.2 * spot) * vec3(0.75, 0.95, 1.1);
  col += sheen * (aniso * 0.42 + tight * 0.7) * (0.09 + 1.2 * spot);

  // Soft fill from the upper left.
  vec3 L2 = normalize(vec3(-0.6, 0.7, 0.6));
  float diff2 = max(dot(N, L2), 0.0);
  col += albedo * diff2 * 0.35;
  float th2 = dot(T, normalize(L2 + V));
  col += sheen * pow(sqrt(max(1.0 - th2 * th2, 0.0)), 70.0) * 0.06;

  // Occlusion in the valleys of the folds.
  float ao = smoothstep(-1.9, 1.3, h);
  col *= mix(0.22, 1.0, ao);

  // Darker at the rod and at the floor.
  col *= mix(0.35, 1.0, smoothstep(0.0, 0.16, v));
  col *= mix(1.0, 0.55, smoothstep(0.78, 1.0, v));
  return col;
}

void main(){
  vec2 frag = gl_FragCoord.xy;
  vec2 p = vec2(frag.x / uRes.x, 1.0 - frag.y / uRes.y); // y down
  float aspect = uRes.x / uRes.y;
  float o = uOpen;
  float v = p.y;

  // Inner edge of the left panel: the rod sets the top, the hem spring sets the bottom, silk curves between.
  float edgeSway = uMotion * 0.004 * sin(uTime * 0.6 + v * 2.2) * v;
  float edge = mix(o, uHem, v * v) * 0.36;
  float xL = 0.5 - edge + edgeSway + 0.002;
  float xR = 0.5 + edge - edgeSway * 0.8 - 0.002;

  float px = 1.0 / uRes.x;
  vec4 c = vec4(0.0);

  if (p.x < xL + px) {
    float u = clamp(p.x / xL, 0.0, 1.0);
    vec3 col = shadePanel(u, v, xL, 0.0, p, aspect);
    // Rolled hem on the inner edge.
    float hem = smoothstep(0.985, 1.0, u);
    col = mix(col, col * 0.45, hem);
    float a = 1.0 - smoothstep(xL - px, xL + px, p.x);
    c = vec4(col * a, a);
  } else if (p.x > xR - px) {
    float u = clamp((1.0 - p.x) / (1.0 - xR), 0.0, 1.0);
    vec3 col = shadePanel(u, v, 1.0 - xR, 3.7, p, aspect);
    float hem = smoothstep(0.985, 1.0, u);
    col = mix(col, col * 0.45, hem);
    float a = smoothstep(xR - px, xR + px, p.x);
    c = vec4(col * a, a);
  }

  // Shadow the curtains throw onto the stage.
  float gapL = p.x - xL, gapR = xR - p.x;
  if (gapL > 0.0 && gapR > 0.0) {
    float s = 0.55 * (exp(-gapL * 28.0) + exp(-gapR * 28.0));
    c = vec4(0.0, 0.0, 0.0, clamp(s, 0.0, 0.8));
  }

  // Film grain and vignette on the fabric.
  float g = hash(frag + fract(uTime) * 91.0) - 0.5;
  c.rgb += g * 0.018 * c.a;
  float vig = smoothstep(1.25, 0.35, length((p - 0.5) * vec2(1.1, 1.3)));
  c.rgb *= mix(0.55, 1.0, vig);

  // Gentle filmic curve.
  c.rgb = c.rgb / (1.0 + c.rgb * 0.6);
  c.rgb = pow(c.rgb, vec3(0.92));
  outColor = c;
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw new Error(log || 'shader compile failed');
  }
  return s;
}

export function createCurtain(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;

  let prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link failed');
  } catch (err) {
    console.warn('[curtain] WebGL fallback:', err);
    return null;
  }

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.useProgram(prog);

  const u = {};
  for (const name of ['uRes', 'uTime', 'uOpen', 'uHem', 'uMotion', 'uKick', 'uMouse']) u[name] = gl.getUniformLocation(prog, name);

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 760 ? 1.5 : 1.75);
    const w = Math.round(canvas.clientWidth * dpr);
    const h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  }

  function render({ time, open, hem = open, motion, kick, mouseX, mouseY }) {
    resize();
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.uRes, canvas.width, canvas.height);
    gl.uniform1f(u.uTime, time);
    gl.uniform1f(u.uOpen, open);
    gl.uniform1f(u.uHem, hem);
    gl.uniform1f(u.uMotion, motion);
    gl.uniform1f(u.uKick, kick);
    gl.uniform2f(u.uMouse, mouseX, mouseY);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  return { render };
}
