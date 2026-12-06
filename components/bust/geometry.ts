import * as THREE from "three";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/**
 * Where the real head lives. Flip HAS_HEAD to true once public/models/ayush-head.glb is in the repo;
 * until then the bust is a mannequin built from primitives (and the page makes no request for it).
 */
export const HEAD_URL = "/models/ayush-head.glb";
const HAS_HEAD = false;
/** Every bust is scaled to this height (world units) and centred on the origin. */
const HEIGHT = 2.6;

/** Strip a geometry down to position + normal, non-indexed, so different sources can merge. */
function plain(g: THREE.BufferGeometry, m?: THREE.Matrix4) {
  let out = g.index ? g.toNonIndexed() : g.clone();
  if (m) out.applyMatrix4(m);
  const keep = new THREE.BufferGeometry();
  keep.setAttribute("position", out.getAttribute("position"));
  if (!out.getAttribute("normal")) out.computeVertexNormals();
  keep.setAttribute("normal", out.getAttribute("normal"));
  out = keep;
  return out;
}

/** A head-and-shoulders mannequin: good enough to design around, obviously not a person. */
function mannequin(): THREE.BufferGeometry {
  const part = (g: THREE.BufferGeometry, pos: [number, number, number], scale: [number, number, number] = [1, 1, 1], rot: [number, number, number] = [0, 0, 0]) => {
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...pos),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
      new THREE.Vector3(...scale),
    );
    return plain(g, m);
  };
  const s = (r: number) => new THREE.SphereGeometry(r, 64, 48);
  return mergeGeometries([
    part(s(1), [0, 0.55, 0], [0.74, 0.92, 0.84]), // cranium
    part(s(1), [0, 0.05, 0.08], [0.6, 0.62, 0.7]), // jaw and cheeks
    part(new THREE.ConeGeometry(0.12, 0.34, 24), [0, 0.3, 0.8], [1, 1, 0.9], [Math.PI / 2 - 0.25, 0, 0]), // nose
    part(s(0.16), [-0.74, 0.35, 0], [0.45, 1, 0.8]), // ears
    part(s(0.16), [0.74, 0.35, 0], [0.45, 1, 0.8]),
    part(new THREE.CylinderGeometry(0.3, 0.36, 0.8, 48, 1, true), [0, -0.55, -0.02]), // neck
    part(s(1), [0, -1.15, -0.05], [1.55, 0.42, 0.7]), // shoulders
  ])!;
}

async function loadHead(): Promise<THREE.BufferGeometry | null> {
  try {
    if (!HAS_HEAD) return null;
    const gltf = await new GLTFLoader().loadAsync(HEAD_URL);
    gltf.scene.updateMatrixWorld(true);
    const parts: THREE.BufferGeometry[] = [];
    gltf.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh && mesh.geometry) parts.push(plain(mesh.geometry, mesh.matrixWorld));
    });
    return parts.length ? mergeGeometries(parts) : null;
  } catch {
    return null;
  }
}

export type BustPoints = {
  /** where each dot sits on the bust */
  target: Float32Array;
  /** surface normal at that dot (for shading) */
  normal: Float32Array;
  /** where each dot starts: a loose cloud of noise */
  start: Float32Array;
  /** 0..1 per dot: stagger, size and colour picks */
  seed: Float32Array;
  real: boolean;
};

/** Sample `n` dots evenly over the surface of the head (or the mannequin). */
export async function bustPoints(n: number): Promise<BustPoints> {
  const loaded = await loadHead();
  const geo = loaded ?? mannequin();

  // centre it and scale to a fixed height
  geo.computeBoundingBox();
  const box = geo.boundingBox!;
  const size = new THREE.Vector3();
  const centre = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(centre);
  const k = HEIGHT / size.y;
  geo.translate(-centre.x, -centre.y, -centre.z);
  geo.scale(k, k, k);

  const sampler = new MeshSurfaceSampler(new THREE.Mesh(geo)).build();
  const p = new THREE.Vector3();
  const nrm = new THREE.Vector3();
  const target = new Float32Array(n * 3);
  const normal = new Float32Array(n * 3);
  const start = new Float32Array(n * 3);
  const seed = new Float32Array(n);
  let s = 0x9e3779b9;
  const rand = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = 0; i < n; i++) {
    sampler.sample(p, nrm);
    target.set([p.x, p.y, p.z], i * 3);
    normal.set([nrm.x, nrm.y, nrm.z], i * 3);
    // noise: a wide, flat slab of static in front of and around the bust
    start.set([(rand() - 0.5) * 9, (rand() - 0.5) * 5.5, (rand() - 0.5) * 3], i * 3);
    seed[i] = rand();
  }
  geo.dispose();
  return { target, normal, start, seed, real: !!loaded };
}
