// Every part that can appear in a page's exploded "layers" section, by name.
// A page's data file lists the part names in order (src/treatment/data/*.js -> layers.parts[].part).
// Each builder returns { obj, glow }: the 3D object and the materials that light up when the part is active.
// To add a part: write a builder here, using shapes from tooth-parts.js or anatomy.js.

import * as THREE from 'three';
import { CROWN_H, crownFront, crownGeometry, shellGeometry, rootGeometry, materials, ENAMEL, PORCELAIN } from './tooth-parts.js';
import { molarGeometry, molarRoots, pulpGeometry, implantGeometry, abutmentGeometry, boneGeometry, crustGeometry, plugGeometry, collarGeometry, socketGeometry, tintY, mats } from './anatomy.js';

const MOLAR_ENAMEL = [[0, '#ead6ae'], [0.7, '#f3ead8'], [1.4, '#f8f3ea']];
const MOLAR_PORCELAIN = [[0, '#f4ecdc'], [0.8, '#fbf8f2'], [1.4, '#ffffff']];

const group = (...meshes) => { const g = new THREE.Group(); meshes.forEach((m) => g.add(m)); return g; };

/** Little bubbles caught in a resin layer on a front tooth. */
function bubbles(count = 60, seed = 5) {
  const m = new THREE.Matrix4(); let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.9 }), count);
  for (let i = 0; i < count; i++) {
    const v = 0.1 + rnd() * 0.8, x = (rnd() * 2 - 1) * (0.55 + 0.25 * v), r = 0.012 + rnd() ** 3 * 0.025;
    m.makeScale(r, r, r).setPosition(x, v * CROWN_H, crownFront(x, v, 0.4) + 0.05);
    mesh.setMatrixAt(i, m);
  }
  return mesh;
}

export const PARTS = {
  // ---------- Front tooth (veneers, cleaning, whitening) ----------
  tooth() {
    const enamel = materials.enamel(), root = materials.root();
    return { obj: group(new THREE.Mesh(crownGeometry({ colors: ENAMEL }), enamel), new THREE.Mesh(rootGeometry(), root)), glow: [enamel] };
  },
  bond() {
    const m = materials.bond();
    return { obj: group(new THREE.Mesh(shellGeometry({ depth: 0.08 }), m), bubbles()), glow: [m] };
  },
  veneer() {
    const m = materials.porcelain();
    return { obj: group(new THREE.Mesh(shellGeometry({ depth: 0.09, colors: PORCELAIN }), m)), glow: [m] };
  },
  plaque() {
    const m = mats.plaque();
    return { obj: group(new THREE.Mesh(shellGeometry({ depth: 0.07, lift: 0.01 }), m)), glow: [m] };
  },
  tartar() {
    const m = mats.tartar();
    const crust = new THREE.Mesh(crustGeometry({ width: 1.25, y: 0.2, z: 0.36 }), m);
    crust.scale.set(1.2, 1.9, 1.6);
    return { obj: group(crust), glow: [m] };
  },
  stain() {
    const m = mats.stain();
    return { obj: group(new THREE.Mesh(shellGeometry({ depth: 0.05, lift: 0.01 }), m)), glow: [m] };
  },
  enamelShell() {
    const m = new THREE.MeshPhysicalMaterial({ color: '#f6f4ee', roughness: 0.18, clearcoat: 1, transparent: true, opacity: 0.78, depthWrite: false, emissive: '#000', emissiveIntensity: 0 });
    return { obj: group(new THREE.Mesh(shellGeometry({ depth: 0.16, lift: 0 }), m)), glow: [m] };
  },
  dentinFront() {
    const m = mats.dentin();
    return { obj: group(new THREE.Mesh(crownGeometry(), m), new THREE.Mesh(rootGeometry(), m)), glow: [m] };
  },

  // ---------- Back tooth (consultation, X-ray, root canal, fillings, crowns, implants) ----------
  molarCrown() {
    const m = materials.enamel();
    return { obj: group(new THREE.Mesh(tintY(molarGeometry(), MOLAR_ENAMEL), m)), glow: [m] };
  },
  molar() {
    const m = materials.enamel(), r = materials.root();
    return { obj: group(new THREE.Mesh(tintY(molarGeometry(), MOLAR_ENAMEL), m), new THREE.Mesh(molarRoots(), r)), glow: [m] };
  },
  roots() {
    const m = materials.root();
    return { obj: group(new THREE.Mesh(molarRoots(), m)), glow: [m] };
  },
  dentin() {
    const m = mats.dentin();
    const crown = new THREE.Mesh(molarGeometry({ scale: 0.84, cusps: 0.16 }), m);
    return { obj: group(crown, new THREE.Mesh(molarRoots({ scale: 0.92 }), m)), glow: [m] };
  },
  pulp() {
    const m = mats.pulp();
    return { obj: group(new THREE.Mesh(pulpGeometry({ len: 1.05 }), m)), glow: [m] };   // canals end inside the dentin roots when the layers join
  },
  molarCavity() {
    const m = materials.enamel(), r = materials.root();
    return { obj: group(new THREE.Mesh(tintY(molarGeometry({ cavity: 1 }), MOLAR_ENAMEL), m), new THREE.Mesh(molarRoots(), r)), glow: [m] };
  },
  filling() {
    const m = mats.composite();
    return { obj: group(new THREE.Mesh(plugGeometry(), m)), glow: [m] };
  },
  fillingBond() {
    const m = materials.bond();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.5, 0.05, 48), m);
    disc.scale.set(1.02, 1, 0.92);
    disc.position.y = 0.6;
    return { obj: group(disc), glow: [m] };
  },
  crownCap() {
    const m = materials.porcelain();
    return { obj: group(new THREE.Mesh(tintY(molarGeometry({ scale: 1.04 }), MOLAR_PORCELAIN), m)), glow: [m] };
  },
  cement() {
    const m = materials.bond();
    return { obj: group(new THREE.Mesh(molarGeometry({ scale: 0.97, prep: 0.75 }), m)), glow: [m] };
  },
  stump() {
    const m = materials.enamel(), r = materials.root();
    return { obj: group(new THREE.Mesh(tintY(molarGeometry({ prep: 1 }), MOLAR_ENAMEL), m), new THREE.Mesh(molarRoots(), r)), glow: [m] };
  },
  abutment() {
    const m = mats.titanium();
    return { obj: group(new THREE.Mesh(abutmentGeometry(), m)), glow: [m] };
  },
  implant() {
    const m = mats.titanium();
    return { obj: group(new THREE.Mesh(implantGeometry(), m)), glow: [m] };
  },

  // ---------- Around the teeth ----------
  gum() {
    const m = mats.gum();
    m.side = THREE.DoubleSide;
    return { obj: group(new THREE.Mesh(collarGeometry(), m)), glow: [m] };
  },
  bone() {
    const m = mats.bone();
    m.side = THREE.DoubleSide;
    return { obj: group(new THREE.Mesh(socketGeometry(), m)), glow: [m] };
  },
};
