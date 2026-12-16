import * as THREE from 'three';
import { POLYFORK_BASE, TUNNEL, OBSTACLES, ZONES, applyLowPolyPass } from './config.js';

// Zone-harmonized procedural accent palettes so every prop feels novel while staying cohesive
const ZONE_PALETTES = [
  [0x191a1f, 0xd92b3a, 0x3b4d6b, 0xc88a3b, 0x2f5d50, 0x6b3b5b], // 01 ATRIUM
  [0xd92b3a, 0xffd84d, 0xf2eee6, 0x9b2335, 0x4a2c40, 0xff6b4a], // 02 SHRINE
  [0x2ce6ff, 0xff2a6d, 0x7b61ff, 0x05ffa1, 0xeafcff, 0xffb800], // 03 TERMINAL
  [0x2554d9, 0x00b4d8, 0x7209b7, 0xf72585, 0x1b263b, 0x4cc9f0]  // 04 CRYSTAL
];

export function createObstacleSystem(scene, tunnel) {
  const polyforkCache = new Map();
  const obstacles = [];
  let obsCounter = 0;

  const _p0 = new THREE.Vector3();
  const _tVec = new THREE.Vector3();
  const _nVec = new THREE.Vector3();
  const _bVec = new THREE.Vector3();
  const _tmpColor = new THREE.Color();

  function createFallbackProp(targetSize, inkInt = 0x191a1f, variant = 0) {
    const g = new THREE.Group();
    const matA = new THREE.MeshStandardMaterial({ color: 0x2a2e3a, roughness: 0.64, metalness: 0.14, flatShading: true });
    const matB = new THREE.MeshStandardMaterial({ color: inkInt, roughness: 0.45, metalness: 0.22, flatShading: true });

    if (variant % 4 === 0) {
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(targetSize * 0.42, 0), matA);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(targetSize * 0.45, targetSize * 0.08, 5, 8), matB);
      ring.rotation.x = Math.PI * 0.35;
      g.add(core, ring);
    } else if (variant % 4 === 1) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(targetSize * 0.28, targetSize * 0.34, targetSize * 0.9, 6), matA);
      const cap = new THREE.Mesh(new THREE.OctahedronGeometry(targetSize * 0.32, 0), matB);
      cap.position.y = targetSize * 0.48;
      g.add(pillar, cap);
    } else if (variant % 4 === 2) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(targetSize * 0.72, targetSize * 0.56, targetSize * 0.48), matA);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(targetSize * 0.84, targetSize * 0.14, targetSize * 0.56), matB);
      g.add(box, bar);
    } else {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(targetSize * 0.38, targetSize * 0.88, 5), matA);
      const shard = new THREE.Mesh(new THREE.DodecahedronGeometry(targetSize * 0.24, 0), matB);
      shard.position.y = -targetSize * 0.36;
      g.add(cone, shard);
    }
    const wrap = new THREE.Group();
    wrap.add(g);
    return wrap;
  }

  // Apply procedural color, roughness/metalness, and non-uniform proportions per instance
  function applyProceduralVariation(obj, spec) {
    obj.scale.set(spec.stretchX, spec.stretchY, spec.stretchZ);

    let meshIdx = 0;
    obj.traverse((c) => {
      if (!c.isMesh || !c.material) return;
      const mats = Array.isArray(c.material) ? c.material : [c.material];
      const cloned = mats.map((m) => {
        const cm = m.clone();
        if (cm.color) {
          if (spec.colorMode === 'palette') {
            // Blend original color toward procedural zone palette accent
            _tmpColor.setHex(meshIdx % 2 === 0 ? spec.primaryHex : spec.secondaryHex);
            cm.color.lerp(_tmpColor, spec.tintStrength);
          } else if (spec.colorMode === 'hsl') {
            cm.color.offsetHSL(spec.hueShift, spec.satShift, spec.lightShift);
          } else if (spec.colorMode === 'duotone') {
            cm.color.setHex(meshIdx % 2 === 0 ? spec.primaryHex : spec.secondaryHex);
          }
        }
        if (cm.isMeshStandardMaterial) {
          cm.flatShading = true;
          cm.roughness = THREE.MathUtils.clamp((cm.roughness ?? 0.6) + spec.roughShift, 0.18, 0.92);
          cm.metalness = THREE.MathUtils.clamp((cm.metalness ?? 0.1) + spec.metalShift, 0.0, 0.65);
          cm.needsUpdate = true;
        }
        meshIdx++;
        return cm;
      });
      c.material = Array.isArray(c.material) ? cloned : cloned[0];
    });
  }

  async function loadPolyforkProp(assetId, targetSize, inkInt, variant) {
    const key = `${assetId}_${targetSize.toFixed(1)}`;
    if (polyforkCache.has(key)) return polyforkCache.get(key).clone(true);
    try {
      const mod = await import(`${POLYFORK_BASE}${assetId}.mjs`);
      const createAsset = mod.default || mod.createAsset;
      if (typeof createAsset === 'function') {
        const raw = createAsset();
        if (raw && raw.isObject3D) {
          const box = new THREE.Box3().setFromObject(raw);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);
          const s = targetSize / Math.max(size.x, size.y, size.z, 0.001);
          raw.scale.setScalar(s);
          raw.position.sub(center.multiplyScalar(s));
          raw.traverse((c) => {
            if (c.isMesh) {
              c.castShadow = true;
              c.receiveShadow = true;
              c.frustumCulled = false;
            }
          });
          applyLowPolyPass(raw);
          const proto = new THREE.Group();
          proto.add(raw);
          polyforkCache.set(key, proto);
          return proto.clone(true);
        }
      }
    } catch (_) {}
    const fb = createFallbackProp(targetSize, inkInt, variant);
    polyforkCache.set(key, fb);
    return fb.clone(true);
  }

  function updateSlotBounds(slot, mesh) {
    slot.group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(mesh);
    const size = new THREE.Vector3();
    box.getSize(size);
    slot.halfU = Math.max(0.85, size.x * 0.40);
    slot.halfV = Math.max(0.85, size.y * 0.40);
    slot.halfS = Math.max(0.85, size.z * 0.40);
  }

  function populateSlot(slot, zoneIdx) {
    while (slot.group.children.length > 0) slot.group.remove(slot.group.children[0]);
    const zIdx = zoneIdx % 4;
    const z = ZONES[zIdx];
    const palette = ZONE_PALETTES[zIdx];

    // Procedural size (small nimble props up to massive monoliths)
    const targetSize = 3.8 + Math.random() * 4.2;
    const maxOffset = Math.max(1.0, TUNNEL.RADIUS - targetSize * 0.62 - 1.1);
    const ang = Math.random() * Math.PI * 2.0;
    const rad = Math.random() * maxOffset;

    slot.baseU = Math.cos(ang) * rad;
    slot.baseV = Math.sin(ang) * rad;
    slot.u = slot.baseU;
    slot.v = slot.baseV;
    slot.grazed = false;

    // Procedural initial 3D orientation & 3-axis tumble velocity
    slot.group.rotation.set(
      Math.random() * Math.PI * 2.0,
      Math.random() * Math.PI * 2.0,
      Math.random() * Math.PI * 2.0
    );
    slot.rotSpeedX = (Math.random() - 0.5) * 1.35;
    slot.rotSpeedY = (Math.random() - 0.5) * 1.55;
    slot.rotSpeedZ = (Math.random() - 0.5) * 0.95;

    // Subtle procedural orbital/bobbing drift inside the tube
    slot.driftAmp = Math.random() < 0.55 ? (0.4 + Math.random() * 1.1) : 0.0;
    slot.driftFreq = 0.7 + Math.random() * 1.3;
    slot.driftPhase = Math.random() * Math.PI * 2.0;

    // Procedural visual variation spec (proportions + color + material finish)
    const modes = ['palette', 'hsl', 'duotone'];
    const pA = palette[Math.floor(Math.random() * palette.length)];
    const pB = palette[Math.floor(Math.random() * palette.length)];
    const spec = {
      stretchX: 0.80 + Math.random() * 0.46,
      stretchY: 0.80 + Math.random() * 0.46,
      stretchZ: 0.80 + Math.random() * 0.46,
      colorMode: modes[Math.floor(Math.random() * modes.length)],
      primaryHex: pA,
      secondaryHex: pB,
      tintStrength: 0.45 + Math.random() * 0.45,
      hueShift: (Math.random() - 0.5) * 0.35,
      satShift: (Math.random() - 0.3) * 0.25,
      lightShift: (Math.random() - 0.5) * 0.16,
      roughShift: (Math.random() - 0.5) * 0.35,
      metalShift: Math.random() * 0.28
    };

    const variant = obsCounter++;
    const assetId = z.props[variant % z.props.length];

    const tempMesh = createFallbackProp(targetSize, pA, variant);
    applyProceduralVariation(tempMesh, spec);
    slot.group.add(tempMesh);
    updateSlotBounds(slot, tempMesh);

    const spawnToken = variant;
    slot.spawnToken = spawnToken;

    loadPolyforkProp(assetId, targetSize, pA, variant).then((loadedMesh) => {
      if (!slot.group || slot.spawnToken !== spawnToken) return;
      while (slot.group.children.length > 0) slot.group.remove(slot.group.children[0]);
      applyProceduralVariation(loadedMesh, spec);
      slot.group.add(loadedMesh);
      updateSlotBounds(slot, loadedMesh);
    });
  }

  function syncPositions() {
    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      tunnel.getBishopFrame(obs.s, _p0, _tVec, _nVec, _bVec);
      obs.group.position.set(
        _p0.x + _nVec.x * obs.u + _bVec.x * obs.v,
        _p0.y + _nVec.y * obs.u + _bVec.y * obs.v,
        _p0.z + _nVec.z * obs.u + _bVec.z * obs.v
      );
    }
  }

  function setVisible(vis) {
    for (let i = 0; i < obstacles.length; i++) {
      obstacles[i].group.visible = vis;
    }
  }

  function reset(zoneIdx = 0) {
    obstacles.forEach((o) => scene.remove(o.group));
    obstacles.length = 0;
    for (let i = 0; i < OBSTACLES.COUNT; i++) {
      const slot = {
        group: new THREE.Group(),
        s: 36.0 + i * OBSTACLES.SPACING,
        baseU: 0,
        baseV: 0,
        u: 0,
        v: 0,
        halfU: 2.2,
        halfV: 2.2,
        halfS: 1.8,
        rotSpeedX: 0,
        rotSpeedY: 0,
        rotSpeedZ: 0,
        driftAmp: 0,
        driftFreq: 1,
        driftPhase: 0,
        grazed: false,
        spawnToken: -1
      };
      scene.add(slot.group);
      populateSlot(slot, zoneIdx);
      obstacles.push(slot);
    }
    syncPositions();
  }

  let simTime = 0.0;

  function update(worldSpeed, dt, currentZone, playerU, playerV, onHit, onGraze) {
    simTime += dt;
    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      obs.s -= worldSpeed * dt;
      if (obs.s < -14.0) {
        obs.s += OBSTACLES.COUNT * OBSTACLES.SPACING;
        populateSlot(obs, currentZone);
      }

      if (obs.driftAmp > 0.0) {
        obs.u = obs.baseU + Math.cos(simTime * obs.driftFreq + obs.driftPhase) * obs.driftAmp;
        obs.v = obs.baseV + Math.sin(simTime * obs.driftFreq * 0.85 + obs.driftPhase) * obs.driftAmp;
      } else {
        obs.u = obs.baseU;
        obs.v = obs.baseV;
      }

      tunnel.getBishopFrame(obs.s, _p0, _tVec, _nVec, _bVec);
      obs.group.position.set(
        _p0.x + _nVec.x * obs.u + _bVec.x * obs.v,
        _p0.y + _nVec.y * obs.u + _bVec.y * obs.v,
        _p0.z + _nVec.z * obs.u + _bVec.z * obs.v
      );
      obs.group.rotation.x += obs.rotSpeedX * dt;
      obs.group.rotation.y += obs.rotSpeedY * dt;
      obs.group.rotation.z += obs.rotSpeedZ * dt;

      if (Math.abs(obs.s) < obs.halfS) {
        const du = Math.abs(playerU - obs.u);
        const dv = Math.abs(playerV - obs.v);
        if (du < obs.halfU && dv < obs.halfV) {
          onHit(obs);
          return;
        } else if (!obs.grazed && du < obs.halfU + OBSTACLES.OUTER_RADIUS && dv < obs.halfV + OBSTACLES.OUTER_RADIUS) {
          obs.grazed = true;
          onGraze(obs);
        }
      }
    }
  }

  reset(0);
  return { obstacles, reset, update, syncPositions, setVisible };
}
