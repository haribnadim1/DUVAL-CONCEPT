// Real loading progress. Each step reports when it has actually finished; the loader never runs ahead.
const steps = new Map();
const listeners = new Set();

function emit() { const v = total(); listeners.forEach((fn) => fn(v)); }

/** Register a step with a weight. Returns { set(fraction), done() }. */
export function step(name, weight) {
  if (!steps.has(name)) steps.set(name, { weight, value: 0 });
  const s = steps.get(name);
  return {
    set(f) { s.value = Math.max(s.value, Math.min(1, f)); emit(); },
    done() { s.value = 1; emit(); },
  };
}

export function total() {
  let w = 0, v = 0;
  for (const s of steps.values()) { w += s.weight; v += s.weight * s.value; }
  return w ? v / w : 0;
}

export function onProgress(fn) { listeners.add(fn); fn(total()); return () => listeners.delete(fn); }

// Steps are declared up front so the total is honest from the first frame.
export const LOAD = {
  code: step('code', 12),       // JavaScript arrived and started
  fonts: step('fonts', 8),
  terrain: step('terrain', 14), // island geometry built
  models: step('models', 46),   // 3D model files downloaded and parsed
  compile: step('compile', 14), // shaders compiled on the GPU
  frame: step('frame', 6),      // first full frame drawn
};
