/*
 * ST0MP procedural city builder.
 * Every run grows a different dense toy city from the room's Parkfork pool:
 * a grid of 24-28 destructible blocks, 40+ street props, reactive lamp pools,
 * hit wobble, damage beacons, base rings and multi-stage collapse.
 * Real models stream in through shared/polyfork-loader.js; fallback primitives
 * hold the silhouette until they arrive.
 */
import * as THREE from 'three';
import { attachModel } from '../../shared/polyfork-loader.js';

export const ARENA_HALF = 19.5;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (rng, a, b) => a + rng() * (b - a);
function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function makeCheckerTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#111521'; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#1b2030'; x.fillRect(0, 0, 128, 128); x.fillRect(128, 128, 128, 128);
  x.strokeStyle = 'rgba(185,200,240,0.16)'; x.lineWidth = 2;
  x.strokeRect(0, 0, 128, 128); x.strokeRect(128, 0, 128, 128); x.strokeRect(0, 128, 128, 128); x.strokeRect(128, 128, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(15, 15);
  t.anisotropy = 4;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeRoadTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#0d1019'; x.fillRect(0, 0, 64, 512);
  x.fillStyle = 'rgba(255,207,74,0.8)';
  for (let y = 16; y < 512; y += 96) x.fillRect(30, y, 4, 44);
  x.fillStyle = 'rgba(200,210,235,0.12)';
  x.fillRect(3, 0, 2, 512); x.fillRect(59, 0, 2, 512);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 8);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeGlowTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.28, 'rgba(255,255,255,0.5)');
  g.addColorStop(0.65, 'rgba(255,255,255,0.14)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function fallbackBlock(style, height, width = 1.7) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(width, height, width), style.material);
  m.position.y = height / 2;
  m.castShadow = true;
  const g = new THREE.Group(); g.add(m);
  const line = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 30), new THREE.LineBasicMaterial({ color: style.edgeColor || 0xf2eee6, transparent: true, opacity: style.edgeOpacity ?? 0.6 }));
  m.add(line);
  return g;
}

function fallbackSmall(style, height, variant = 0) {
  const g = new THREE.Group();
  const geo = variant % 3 === 0 ? new THREE.CylinderGeometry(0.2, 0.3, height, 6) : variant % 3 === 1 ? new THREE.BoxGeometry(0.4, height, 0.4) : new THREE.ConeGeometry(0.32, height, 5);
  const m = new THREE.Mesh(geo, style.material);
  m.position.y = height / 2; m.castShadow = true; g.add(m);
  return g;
}

const SKY_KEYS = [
  { t: 0.0, top: '#0b1023', horizon: '#793d3a', fog: '#171420', stars: 0.16 },
  { t: 0.24, top: '#05070f', horizon: '#1b2646', fog: '#0a0e19', stars: 0.85 },
  { t: 0.62, top: '#04060e', horizon: '#19264f', fog: '#080c16', stars: 1.0 },
  { t: 0.9, top: '#12163b', horizon: '#67406f', fog: '#141221', stars: 0.5 },
  { t: 1.0, top: '#23356b', horizon: '#f2925a', fog: '#282232', stars: 0.14 },
];

export function createCityWorld({ scene, cityDef, atlas, styles, seed = 1337 }) {
  const root = new THREE.Group();
  root.name = `city:${cityDef.id}`;
  scene.add(root);
  const accent = new THREE.Color(cityDef.accent || '#ffcf4a');
  const hotRed = new THREE.Color(0xff3b2f);
  const citySeed = ((cityDef.number || 1) * 9176 + 31) >>> 0;
  const mix = Math.imul((seed >>> 0) || 1, 2654435761) >>> 0;
  const rng = mulberry32((citySeed ^ mix) >>> 0);
  let clock = 0;

  // ---------- ground + roads ----------
  const groundMat = new THREE.MeshStandardMaterial({ map: makeCheckerTexture(), roughness: 0.9, metalness: 0.04, color: 0xffffff });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(76, 76), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);

  const roadTex = makeRoadTexture();
  const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.82, metalness: 0.08, color: 0xffffff });
  const avenue = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 54), roadMat);
  avenue.rotation.x = -Math.PI / 2;
  avenue.position.set(0, 0.012, 0);
  avenue.receiveShadow = true;
  root.add(avenue);

  // narrow procedural alleys between the generated lots
  const alleyMat = new THREE.MeshStandardMaterial({ color: 0x0c0f18, roughness: 0.92, metalness: 0.04 });
  const dashMat = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.5 });
  const zebraMat = new THREE.MeshBasicMaterial({ color: 0xd8d2c0, transparent: true, opacity: 0.5 });
  const CROSS_Z = [-13.625, -9.775, -5.925, 5.925, 9.775, 13.625];
  const CROSS_W = 1.15;
  const RING = 18.15, RING_W = 1.5;
  function addStrip(w, d, x, z, y = 0.011) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), alleyMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    root.add(m);
    return m;
  }
  // cross streets with dashes and zebra crossings at the avenue
  for (const cz of CROSS_Z) {
    addStrip(54, CROSS_W, 0, cz, 0.0115);
    for (let x = -16.8; x <= 16.8; x += 1.6) {
      if (Math.abs(x) < 2.6) continue;
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.014, 0.07), dashMat);
      dash.position.set(x, 0.02, cz);
      root.add(dash);
    }
    for (const sx of [-2.55, 2.55]) {
      for (let k = -1.5; k <= 1.5; k++) {
        const zebra = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.014, 0.11), zebraMat);
        zebra.position.set(sx, 0.021, cz + k * 0.24);
        root.add(zebra);
      }
    }
  }
  // outer ring road around the whole city
  for (const s of [-1, 1]) {
    addStrip(RING_W, 54, s * RING, 0, 0.0105);
    addStrip(54, RING_W, 0, s * RING, 0.0105);
    for (let z = -16.8; z <= 16.8; z += 1.6) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.014, 0.72), dashMat);
      dash.position.set(s * RING, 0.019, z);
      root.add(dash);
    }
    for (let x = -16.8; x <= 16.8; x += 1.6) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.014, 0.07), dashMat);
      dash.position.set(x, 0.019, s * RING);
      root.add(dash);
    }
  }
  const curbMat = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.26 });
  for (const cx of [-1.78, 1.78]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.016, 50), curbMat);
    strip.position.set(cx, 0.03, 0);
    root.add(strip);
  }

  // ---------- sky dome ----------
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      topColor: { value: new THREE.Color(SKY_KEYS[0].top) },
      horizonColor: { value: new THREE.Color(SKY_KEYS[0].horizon) },
      offset: { value: 18 },
      exponent: { value: 0.95 },
    },
    vertexShader: `varying vec3 vWorld; void main(){ vWorld = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 topColor; uniform vec3 horizonColor; uniform float offset; uniform float exponent; varying vec3 vWorld; void main(){ float h = normalize(vWorld + vec3(0.0, offset, 0.0)).y; float k = pow(max(h, 0.0), exponent); gl_FragColor = vec4(mix(horizonColor, topColor, k), 1.0); }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(130, 24, 16), skyMat);
  root.add(sky);

  const starGeo = new THREE.BufferGeometry();
  const starPos = [];
  for (let i = 0; i < 460; i++) {
    const a = rng() * Math.PI * 2;
    const y = 0.12 + rng() * 0.88;
    const r = Math.sqrt(Math.max(0.01, 1 - y * y)) * 110;
    starPos.push(Math.cos(a) * r, y * 110, Math.sin(a) * r);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xd8e2ff, size: 0.34, sizeAttenuation: true, transparent: true, opacity: 0.7, depthWrite: false, fog: false });
  const stars = new THREE.Points(starGeo, starMat);
  root.add(stars);

  const moon = new THREE.Mesh(new THREE.CircleGeometry(4.2, 32), new THREE.MeshBasicMaterial({ color: 0xf1e8d2, fog: false }));
  moon.position.set(-34, 42, -68);
  moon.lookAt(0, 3, 0);
  root.add(moon);

  // ---------- background skyline ----------
  const skyline = new THREE.Group();
  root.add(skyline);
  const skyMatBox = new THREE.MeshBasicMaterial({ color: 0x070a13, fog: true });
  const winMat = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.5, fog: true });
  const winMat2 = new THREE.MeshBasicMaterial({ color: 0xffcf4a, transparent: true, opacity: 0.34, fog: true });
  const winGeo = new THREE.BoxGeometry(0.16, 0.22, 0.05);
  const towers = 38;
  for (let i = 0; i < towers; i++) {
    const ang = (i / towers) * Math.PI * 2 + 0.13 + rand(rng, -0.03, 0.03);
    const rad = 31 + rng() * 14;
    const w = 3.0 + rng() * 4.4;
    const d = 3.0 + rng() * 4.4;
    const h = 6 + rng() * 17;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), skyMatBox);
    b.position.set(x, h / 2 - 0.2, z);
    b.rotation.y = -ang;
    skyline.add(b);
    const dirx = -x / rad, dirz = -z / rad;
    const count = 4 + Math.floor(rng() * 6);
    for (let k = 0; k < count; k++) {
      const win = new THREE.Mesh(winGeo, rng() < 0.75 ? winMat : winMat2);
      const wy = 1.2 + rng() * (h - 2.2);
      win.position.set(x + dirx * (Math.abs(Math.cos(ang)) * w * 0.5 + 0.06), wy, z + dirz * (Math.abs(Math.sin(ang)) * d * 0.5 + 0.06));
      win.lookAt(x + dirx * 30, wy, z + dirz * 30);
      skyline.add(win);
    }
  }

  // ---------- accent lights ----------
  const neonL = new THREE.PointLight(accent, 12, 28, 1.6);
  neonL.position.set(-14, 4.5, -12);
  root.add(neonL);
  const neonR = new THREE.PointLight(accent, 10, 26, 1.7);
  neonR.position.set(14, 3.8, 12);
  root.add(neonR);

  // ============================================================
  // Procedural city lots: 36-40 dense destructible blocks
  // ============================================================
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x272d40, roughness: 0.9, metalness: 0.06 });
  const ringGeo = new THREE.RingGeometry(0.86, 1, 44);
  const beaconGeo = new THREE.SphereGeometry(0.095, 8, 6);
  const blocks = [];
  const buildingPool = (cityDef.buildingPool && cityDef.buildingPool.length) ? cityDef.buildingPool : cityDef.blocks;
  const smallPool = (cityDef.smallPool && cityDef.smallPool.length) ? cityDef.smallPool : cityDef.set;
  const bag = [];
  function nextBuilding() {
    if (!bag.length) bag.push(...shuffle(buildingPool.slice(), rng));
    return bag.pop() || buildingPool[0];
  }
  const gridCenters = [4.0, 7.85, 11.7, 15.55];
  const quadrants = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  const parks = [];
  const parkMat = new THREE.MeshStandardMaterial({ color: 0x1b3a2b, roughness: 0.95, metalness: 0.02 });
  const parkEdgeMat = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.3 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3a2a1e, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f6b45, roughness: 0.85 });
  function buildPark(x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.03, 2.86), parkEdgeMat);
    rim.position.y = 0.015;
    g.add(rim);
    const lawn = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.06, 2.7), parkMat);
    lawn.position.y = 0.03;
    lawn.receiveShadow = true;
    g.add(lawn);
    const trees = 2 + Math.floor(rng() * 2);
    for (let i = 0; i < trees; i++) {
      const tx = rand(rng, -0.8, 0.8), tz = rand(rng, -0.8, 0.8);
      const th = rand(rng, 0.55, 0.95);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, th * 0.5, 6), trunkMat);
      trunk.position.set(tx, 0.06 + th * 0.25, tz);
      g.add(trunk);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.3, th, 6), leafMat);
      crown.position.set(tx, 0.06 + th * 0.5 + th * 0.45, tz);
      crown.castShadow = true;
      g.add(crown);
    }
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.07, 0.2), trunkMat);
    bench.position.set(rand(rng, -0.6, 0.6), 0.2, 0.95);
    g.add(bench);
    root.add(g);
    parks.push({ x, z });
  }
  let ordinal = 0;
  for (const [sx, sz] of quadrants) {
    const slots = [];
    for (const gx of gridCenters) for (const gz of gridCenters) {
      const x = sx * (gx + rand(rng, -0.16, 0.16));
      const z = sz * (gz + rand(rng, -0.16, 0.16));
      if (Math.hypot(x, z - 7.5) < 3.4) continue; // spawn plaza stays open
      slots.push({ x, z });
    }
    shuffle(slots, rng);
    const count = 9 + (rng() < 0.3 ? 1 : 0); // 9-10 per quadrant -> 36-40 blocks
    const chosen = slots.slice(0, count);
    if (rng() < 0.55) {
      const pi = Math.floor(rng() * chosen.length);
      const park = chosen[pi];
      chosen.splice(pi, 1);
      buildPark(park.x, park.z);
    }
    for (const cell of chosen) {
      const def = nextBuilding();
      const style = styles.block[ordinal % styles.block.length];
      const height = clamp(def.height * rand(rng, 0.9, 1.14) + rand(rng, -0.08, 0.16), 1.95, 4.95);
      const radius = clamp(0.84 + height * 0.118, 1.0, 1.34);
      const baseYaw = rand(rng, -0.24, 0.24);
      const group = new THREE.Group();
      group.position.set(cell.x, 0, cell.z);
      group.rotation.y = baseYaw;
      root.add(group);

      const plateSize = clamp(radius * 2.42, 2.7, 3.35);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(plateSize, 0.07, plateSize), sidewalkMat);
      plate.position.y = 0.035;
      plate.receiveShadow = true;
      group.add(plate);

      const slot = new THREE.Group();
      group.add(slot);
      attachModel(slot, def.slug, {
        styleKey: style.key, style: style.style, height,
        buildFallback: () => fallbackBlock(style, height, clamp(radius * 1.35, 1.5, 1.95)),
      });

      // reactive damage beacon on the roof
      const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff8a5c, transparent: true, opacity: 0, depthWrite: false });
      const beacon = new THREE.Mesh(beaconGeo, beaconMat);
      beacon.position.y = height + 0.16;
      beacon.visible = false;
      group.add(beacon);

      // reactive ground ring (lives outside the block so it stays flat during collapse)
      const ringMat = new THREE.MeshBasicMaterial({
        color: accent.clone(), transparent: true, opacity: 0, side: THREE.DoubleSide,
        depthWrite: false, blending: THREE.AdditiveBlending,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(cell.x, 0.082, cell.z);
      ring.scale.setScalar(radius + 0.72);
      ring.visible = false;
      root.add(ring);

      const maxHp = Math.round(120 + height * 58);
      const value = Math.round((height * 900 + radius * 600) / 10) * 10;
      blocks.push({
        index: ordinal, slug: def.slug, title: def.title, group, slot, plate, x: cell.x, z: cell.z,
        radius, height, baseYaw, hp: maxHp, maxHp, value, destroyed: false, collapseT: 0,
        fallAxis: rng() < 0.5 ? 1 : -1, fallMode: Math.floor(rng() * 3),
        tiltX: 0, tiltZ: 0, tiltVX: 0, tiltVZ: 0, squash: 0, hitFlash: 0,
        beacon, beaconMat, ring, ringMat,
      });
      ordinal++;
    }
  }

  // ============================================================
  // Reactive street lamps (light pools + proximity flicker)
  // ============================================================
  const glowTex = makeGlowTexture();
  const lampPoleGeo = new THREE.CylinderGeometry(0.028, 0.045, 1.3, 6);
  const lampHeadGeo = new THREE.SphereGeometry(0.085, 8, 6);
  const lampGlowGeo = new THREE.PlaneGeometry(2.7, 2.7);
  const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x2a2f42, roughness: 0.65, metalness: 0.35 });
  const lamps = [];
  const lampSpots = [];
  for (const lx of [-2.02, 2.02]) {
    for (const lz of [-16.2, -11.4, -9.775, -6.6, -1.8, 3.2, 9.775, 15.6]) {
      lampSpots.push([lx, lz]);
    }
  }
  for (let i = 0; i < lampSpots.length; i++) {
    const [x, z] = lampSpots[i];
    if (blocks.some((b) => Math.hypot(x - b.x, z - b.z) < b.radius + 0.3)) continue;
    const warm = i % 3 === 0 ? accent.clone() : new THREE.Color(0xffdf9e);
    const pole = new THREE.Mesh(lampPoleGeo, lampPoleMat);
    pole.position.set(x, 0.65, z);
    root.add(pole);
    const capMat = new THREE.MeshBasicMaterial({ color: warm.clone() });
    const cap = new THREE.Mesh(lampHeadGeo, capMat);
    cap.position.set(x, 1.33, z);
    root.add(cap);
    const glowMat = new THREE.MeshBasicMaterial({
      map: glowTex, color: warm.clone(), transparent: true, opacity: 0.26,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
    });
    const glow = new THREE.Mesh(lampGlowGeo, glowMat);
    glow.rotation.x = -Math.PI / 2;
    glow.position.set(x, 0.022, z);
    root.add(glow);
    lamps.push({ x, z, phase: rng() * Math.PI * 2, capMat, glowMat, baseColor: warm, pole });
  }
  for (const lx of [-15.45, -13.625, -11.55, -7.35, -5.925, 5.925, 7.35, 11.55, 13.625, 15.45]) {
    for (const lz of [-2.0, 2.0]) {
      const x = lx + rand(rng, -0.2, 0.2);
      const z = lz + rand(rng, -0.2, 0.2);
      if (blocks.some((b) => Math.hypot(x - b.x, z - b.z) < b.radius + 0.55)) continue;
      if (lamps.some((l) => Math.hypot(x - l.x, z - l.z) < 0.9)) continue;
      const warm = lamps.length % 4 === 0 ? accent.clone() : new THREE.Color(0xffdf9e);
      const pole = new THREE.Mesh(lampPoleGeo, lampPoleMat);
      pole.position.set(x, 0.65, z);
      root.add(pole);
      const capMat = new THREE.MeshBasicMaterial({ color: warm.clone() });
      const cap = new THREE.Mesh(lampHeadGeo, capMat);
      cap.position.set(x, 1.33, z);
      root.add(cap);
      const glowMat = new THREE.MeshBasicMaterial({
        map: glowTex, color: warm.clone(), transparent: true, opacity: 0.22,
        blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
      });
      const glow = new THREE.Mesh(lampGlowGeo, glowMat);
      glow.rotation.x = -Math.PI / 2;
      glow.position.set(x, 0.022, z);
      root.add(glow);
      lamps.push({ x, z, phase: rng() * Math.PI * 2, capMat, glowMat, baseColor: warm, pole });
    }
  }

  // ============================================================
  // Procedural street clutter: 118-139 small real props across the map
  // ============================================================
  const setPieces = [];
  const clutterTarget = Math.min(139, 118 + Math.floor(rng() * 22));
  let guard = 0;
  while (setPieces.length < clutterTarget && guard++ < 9000 && smallPool.length) {
    const x = rand(rng, -16.9, 16.9);
    const z = rand(rng, -16.9, 16.9);
    if (Math.abs(x) < 2.35) continue; // keep the central avenue clear
    if (CROSS_Z.some((cz) => Math.abs(z - cz) < 0.95)) continue; // cross streets
    if (Math.hypot(x, z - 7.5) < 2.6) continue; // spawn plaza
    if (blocks.some((b) => Math.hypot(x - b.x, z - b.z) < b.radius + 0.36)) continue;
    if (parks.some((p) => Math.abs(x - p.x) < 1.75 && Math.abs(z - p.z) < 1.75)) continue;
    if (lamps.some((l) => Math.hypot(x - l.x, z - l.z) < 0.7)) continue;
    if (setPieces.some((p) => Math.hypot(x - p.x, z - p.z) < 0.62)) continue;
    const def = smallPool[Math.floor(rng() * smallPool.length)];
    const height = clamp(def.height * rand(rng, 0.82, 1.18), 0.42, 1.32);
    const style = styles.set;
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    const baseYaw = rand(rng, 0, Math.PI * 2);
    group.rotation.y = baseYaw;
    root.add(group);
    const slot = new THREE.Group();
    group.add(slot);
    attachModel(slot, def.slug, {
      styleKey: style.key, style: style.style, height, castShadow: false,
      buildFallback: () => fallbackSmall(style, height, setPieces.length),
    });
    setPieces.push({ group, slot, x, z, slug: def.slug, baseYaw });
  }

  // ============================================================
  // Intro brick wall: the rat smashes through it on every map start
  // ============================================================
  const introWall = new THREE.Group();
  introWall.position.set(0, 0, 5.15);
  root.add(introWall);
  const brickGeo = new THREE.BoxGeometry(0.4, 0.2, 0.24);
  const brickMats = [
    new THREE.MeshStandardMaterial({ color: 0xc4553c, roughness: 0.88, metalness: 0.02 }),
    new THREE.MeshStandardMaterial({ color: 0x9c3d2c, roughness: 0.9, metalness: 0.02 }),
  ];
  const wallBricks = [];
  const WALL_COLS = 8, WALL_ROWS = 6;
  for (let r = 0; r < WALL_ROWS; r++) {
    for (let c = 0; c < WALL_COLS; c++) {
      const m = new THREE.Mesh(brickGeo, brickMats[(r + c) % 2]);
      const bx = (c - (WALL_COLS - 1) / 2) * 0.43 + (r % 2 ? 0.215 : 0);
      const by = 0.12 + r * 0.215;
      m.position.set(bx, by, 0);
      m.castShadow = true;
      introWall.add(m);
      wallBricks.push({ mesh: m, x: bx, y: by, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, t: 0, flying: false });
    }
  }
  let wallBroken = false;
  function smashIntroWall(dirZ = -1) {
    if (wallBroken) return;
    wallBroken = true;
    for (const b of wallBricks) {
      b.flying = true;
      b.t = 0;
      b.vx = rand(rng, -3.2, 3.2);
      b.vy = rand(rng, 1.6, 5.2);
      b.vz = dirZ * rand(rng, 2.2, 6.5);
      b.rx = rand(rng, -7, 7);
      b.ry = rand(rng, -5, 5);
      b.rz = rand(rng, -7, 7);
    }
  }

  // ============================================================
  // Per-frame updates: block springs, collapse, lamps, sky twinkle
  // ============================================================
  function hitBlock(b, strength, fromX, fromZ) {
    if (!b || b.destroyed || b.collapseT > 0) return;
    const str = clamp((strength || 20) / 55, 0.3, 2.4);
    let dx = b.x - fromX, dz = b.z - fromZ;
    if (!Number.isFinite(dx) || !Number.isFinite(dz) || (Math.abs(dx) < 0.001 && Math.abs(dz) < 0.001)) {
      dx = 1; dz = 0;
    }
    const d = Math.hypot(dx, dz) || 1;
    b.hitFlash = Math.min(1.4, b.hitFlash + 0.6 + str * 0.4);
    b.tiltVX += (dz / d) * (1.1 + str * 2.2);
    b.tiltVZ -= (dx / d) * (1.1 + str * 2.2);
    b.squash = Math.min(0.15, b.squash + 0.035 + str * 0.03);
  }

  function nudgeBlock(b, fromX, fromZ, amount = 0.25) {
    if (!b || b.destroyed || b.collapseT > 0) return;
    const a = clamp(amount, 0.05, 0.8);
    let dx = b.x - fromX, dz = b.z - fromZ;
    const d = Math.hypot(dx, dz) || 1;
    b.hitFlash = Math.min(0.6, b.hitFlash + a * 0.35);
    b.tiltVX += (dz / d) * a * 2.0;
    b.tiltVZ -= (dx / d) * a * 2.0;
    b.squash = Math.min(0.08, b.squash + a * 0.025);
  }

  function update(dt, ratPos = null) {
    clock += dt;
    const springK = 42;
    const damp = 2.4;
    for (const b of blocks) {
      if (b.collapseT > 0 && b.collapseT < 1) {
        b.collapseT = Math.min(1, b.collapseT + dt / 0.78);
      }
      b.tiltVX += (-b.tiltX * springK - b.tiltVX * damp) * dt;
      b.tiltX = clamp(b.tiltX + b.tiltVX * dt, -0.29, 0.29);
      b.tiltVZ += (-b.tiltZ * springK - b.tiltVZ * damp) * dt;
      b.tiltZ = clamp(b.tiltZ + b.tiltVZ * dt, -0.29, 0.29);
      b.squash *= Math.exp(-dt * 9.5);
      b.hitFlash = Math.max(0, b.hitFlash - dt * 1.55);

      let e = 0, cx = 0, cz = 0;
      if (b.collapseT > 0) {
        e = clamp(b.collapseT, 0, 1);
        const ce = 1 - Math.pow(1 - e, 3);
        if (b.fallMode === 0) cx = b.fallAxis * ce * 1.28;
        else if (b.fallMode === 1) cz = b.fallAxis * ce * 1.24;
        else { cx = ce * 0.9; cz = b.fallAxis * ce * 0.75; }
      }
      b.group.rotation.set(b.tiltX + cx, b.baseYaw, b.tiltZ + cz);
      b.group.position.y = -0.22 * e;
      const sy = (1 - 0.22 * e) * (1 - b.squash);
      const sxz = 1 + b.squash * 0.55;
      b.group.scale.set(sxz, sy, sxz);

      const dmg = b.destroyed ? 0 : 1 - b.hp / b.maxHp;
      const alert = !b.destroyed && (dmg > 0.015 || b.hitFlash > 0.02);
      b.beacon.visible = alert;
      if (alert) {
        const rate = 6.5 + dmg * 13;
        const blink = 0.5 + 0.5 * Math.sin(clock * rate + b.index * 1.7);
        const op = Math.min(1, 0.22 + dmg * 0.8 + b.hitFlash * 0.9) * (0.35 + 0.65 * blink);
        b.beaconMat.opacity = op;
        b.beaconMat.color.copy(hotRed).lerp(new THREE.Color(0xffd08a), clamp(dmg * 1.3, 0, 1));
        const bs = 0.85 + 0.4 * blink + b.hitFlash * 0.9;
        b.beacon.scale.setScalar(bs);
        b.beacon.position.y = b.height + 0.14 + Math.sin(clock * 2.2 + b.index) * 0.02;
      }
      b.ring.visible = alert;
      if (alert) {
        const op = Math.min(0.9, 0.1 + dmg * 0.22 + b.hitFlash * 0.75);
        b.ringMat.opacity = op * (0.75 + 0.25 * Math.sin(clock * (3.4 + dmg * 7) + b.index));
        b.ringMat.color.copy(accent).lerp(hotRed, clamp(dmg * 1.15 + b.hitFlash * 0.4, 0, 1));
        b.ring.scale.setScalar((b.radius + 0.72) * (1 + b.hitFlash * 0.1 + dmg * 0.02));
      }
    }

    // intro wall bricks fly and settle
    if (wallBroken) {
      for (const b of wallBricks) {
        if (!b.flying) continue;
        b.t += dt;
        b.vy -= 11 * dt;
        b.mesh.position.x += b.vx * dt;
        b.mesh.position.y += b.vy * dt;
        b.mesh.position.z += b.vz * dt;
        b.mesh.rotation.x += b.rx * dt;
        b.mesh.rotation.y += b.ry * dt;
        b.mesh.rotation.z += b.rz * dt;
        if (b.mesh.position.y < 0.1) {
          b.mesh.position.y = 0.1;
          b.vy = Math.abs(b.vy) * 0.32;
          b.vx *= 0.6; b.vz *= 0.6; b.rx *= 0.5; b.ry *= 0.5; b.rz *= 0.5;
        }
        if (b.t > 1.8) { b.flying = false; b.mesh.visible = false; }
      }
    }

    // procedural lamp pools react to the rat walking under them
    for (const l of lamps) {
      let act = 0.82 + 0.14 * Math.sin(clock * 2.1 + l.phase) + 0.05 * Math.sin(clock * 9.7 + l.phase * 2.1);
      if (ratPos) {
        const d = Math.hypot(ratPos.x - l.x, ratPos.z - l.z);
        if (d < 5.0) {
          const prox = 1 - d / 5.0;
          const flick = Math.sin(clock * 26 + l.phase * 3.1) > 0.15 ? 1 : 0.18;
          act = act * (1 - prox * 0.7) + prox * 0.7 * flick * (1.35 + 0.45 * Math.sin(clock * 43 + l.phase));
        }
      }
      act = clamp(act, 0.1, 1.7);
      l.glowMat.opacity = 0.25 * act;
      l.capMat.color.copy(l.baseColor).multiplyScalar(0.55 + 0.55 * act);
      l.pole.rotation.z = ratPos && Math.hypot(ratPos.x - l.x, ratPos.z - l.z) < 1.35 ? 0.06 * Math.sin(clock * 30) : 0;
    }
  }

  let starBase = 0.16;
  function setProgress(p) {
    const t = Math.max(0, Math.min(1, p));
    let a = SKY_KEYS[0], b = SKY_KEYS[SKY_KEYS.length - 1];
    for (let i = 0; i < SKY_KEYS.length - 1; i++) {
      if (t >= SKY_KEYS[i].t && t <= SKY_KEYS[i + 1].t) { a = SKY_KEYS[i]; b = SKY_KEYS[i + 1]; break; }
    }
    const k = b.t === a.t ? 0 : (t - a.t) / (b.t - a.t);
    const ca = new THREE.Color(a.top), cb = new THREE.Color(b.top);
    skyMat.uniforms.topColor.value.copy(ca.lerp(cb, k));
    ca.set(a.horizon); cb.set(b.horizon);
    skyMat.uniforms.horizonColor.value.copy(ca.lerp(cb, k));
    ca.set(a.fog); cb.set(b.fog);
    const fogCol = ca.clone().lerp(cb, k);
    if (scene.fog) scene.fog.color.copy(fogCol);
    if (scene.background && scene.background.isColor) scene.background.copy(fogCol);
    starBase = a.stars + (b.stars - a.stars) * k;
    starMat.opacity = starBase * (0.9 + 0.1 * Math.sin(clock * 1.4));
    // windows + neon dim toward dawn with a small organic flicker
    const flick = 0.9 + 0.1 * Math.sin(clock * 2.1) * Math.sin(clock * 5.3 + 1.2);
    winMat.opacity = 0.5 * (1 - k * 0.7) * flick;
    winMat2.opacity = 0.34 * (1 - k * 0.7) * flick;
    neonL.intensity = 12 * (1 - k * 0.55) * flick;
    neonR.intensity = 10 * (1 - k * 0.55) * flick;
  }

  function flattenedPercent() {
    let sum = 0;
    for (const b of blocks) {
      if (b.destroyed) sum += 1;
      else sum += (1 - b.hp / b.maxHp) * 0.55;
    }
    return (sum / Math.max(1, blocks.length)) * 100;
  }

  function cleanup() {
    scene.remove(root);
  }

  return { root, blocks, setPieces, lamps, parks, introWall, wallBricks, smashIntroWall, accentColor: accent, update, setProgress, flattenedPercent, hitBlock, nudgeBlock, cleanup };
}
