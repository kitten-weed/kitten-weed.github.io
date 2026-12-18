/*
 * polyfork-loader.js - lazy Polyfork model loader for ST0MP (and future STAY AWAKE apps).
 * ES module. The page supplies an import map for "three" and "three/addons/".
 *
 * Models come from the Polyfork CDN, with the repo's existing assets/polyfork
 * copies as a fallback if the CDN is unreachable. Raw model files are never copied
 * by this script. If every source fails, the caller's fallback primitive stays
 * in place and the game keeps running.
 */
import * as THREE from 'three';

export const POLYFORK_BASE = 'https://polyfork.dev/c/e36b1e4b94c5fe56f811e4892b2604b901d9bcf3/';
const LOCAL_BASE = new URL('../r4tmaker/assets/polyfork/', import.meta.url).href;

const moduleCache = new Map();
const protoCache = new Map();

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then((v) => { clearTimeout(timer); resolve(v); }, (e) => { clearTimeout(timer); reject(e); });
  });
}

async function importAsset(slug) {
  if (moduleCache.has(slug)) return moduleCache.get(slug);
      const bases = [POLYFORK_BASE, LOCAL_BASE];
  const job = (async () => {
    let lastErr = null;
    for (const base of bases) {
      try {
        const mod = await withTimeout(import(`${base}${slug}.mjs`), 7000);
        if (mod && (mod.default || mod.createAsset)) return mod;
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error(`No Polyfork module for ${slug}`);
  })();
  moduleCache.set(slug, job);
  job.catch(() => moduleCache.delete(slug));
  return job;
}

function makePrototype(raw, style) {
  const box = new THREE.Box3().setFromObject(raw);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  // Fit the largest dimension to 1 so wide models cannot sprawl past their slot.
  const s = 1 / Math.max(size.x, size.y, size.z, 0.001);
  raw.scale.setScalar(s);
  raw.position.set(-center.x * s, -box.min.y * s, -center.z * s);
  raw.updateMatrixWorld(true);

  const edgeMat = new THREE.LineBasicMaterial({
    color: style.edge ?? 0xf2eee6,
    transparent: true,
    opacity: style.edgeOpacity ?? 0.72,
  });

  raw.traverse((c) => {
    if (!c.isMesh) return;
    c.material = style.material;
    c.castShadow = style.castShadow !== false;
    c.receiveShadow = style.receiveShadow === true;
    if (style.edges !== false && c.geometry && c.geometry.attributes.position && c.geometry.attributes.position.count < 5000) {
      try {
        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(c.geometry, style.edgeThreshold ?? 35), edgeMat);
        edges.frustumCulled = false;
        edges.renderOrder = 1;
        c.add(edges);
      } catch (_) { /* edge outlines are optional */ }
    }
  });

  const proto = new THREE.Group();
  proto.add(raw);
  return proto;
}

export async function getPrototype(slug, styleKey, style) {
  const key = `${slug}|${styleKey}`;
  if (protoCache.has(key)) return protoCache.get(key);
  const job = (async () => {
    const mod = await importAsset(slug);
    const create = mod.default || mod.createAsset;
    const raw = create();
    if (!raw || !raw.isObject3D) throw new Error(`Bad model ${slug}`);
    return makePrototype(raw, style);
  })();
  protoCache.set(key, job);
  job.catch(() => protoCache.delete(key));
  return job;
}

/*
 * Put the real model into `slot` when it arrives. `buildFallback` runs first and
 * stays if the model fails. Returns a promise that resolves to true on success.
 */
export function attachModel(slot, slug, opts) {
  const { styleKey, style, height = 1, buildFallback } = opts;
  slot.userData.__token = (slot.userData.__token || 0) + 1;
  const token = slot.userData.__token;
  slot.userData.modelState = 'loading';
  slot.userData.slug = slug;
  if (!slot.children.length && buildFallback) slot.add(buildFallback());

  const job = (async () => {
    try {
      const proto = await getPrototype(slug, styleKey, style);
      if (!slot.userData || slot.userData.__token !== token) return false;
      const inst = proto.clone(true);
      inst.scale.setScalar(height);
      slot.clear();
      slot.add(inst);
      slot.userData.modelState = 'real';
      return true;
    } catch (_) {
      if (slot.userData && slot.userData.__token === token) {
        slot.userData.modelState = 'fallback';
        if (!slot.children.length && buildFallback) slot.add(buildFallback());
      }
      return false;
    }
  })();
  return job;
}

export function disposeStyleCaches() {
  // Prototypes and modules are shared for the whole session; call only on teardown.
  for (const job of protoCache.values()) {
    job.then((proto) => {
      proto.traverse((c) => {
        if (c.isMesh && c.geometry) c.geometry.dispose();
      });
    }).catch(() => {});
  }
  protoCache.clear();
  moduleCache.clear();
}

export { THREE };
