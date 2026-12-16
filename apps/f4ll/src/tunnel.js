import * as THREE from 'three';
import { TUNNEL } from './config.js';

export function createTunnelSystem(scene) {
  const { S_MIN, S_MAX, LENGTH_SEGS, RADIAL_SEGS, RADIUS } = TUNNEL;

  let curvePhase = 0.0;
  const _p0 = new THREE.Vector3();
  const _p1 = new THREE.Vector3();
  const _tVec = new THREE.Vector3();
  const _nVec = new THREE.Vector3();
  const _bVec = new THREE.Vector3();
  const _upRef = new THREE.Vector3(0, 1, 0);

  function getCenterline(s, out) {
    if (s <= 0.0) return out.set(0.0, 0.0, -s);
    const t = s * 0.0145;
    const env = Math.min(1.0, (s / 38.0) * (s / 38.0));
    const x = env * (11.5 * Math.sin(t + curvePhase) + 4.8 * Math.sin(t * 2.1 - curvePhase * 0.7));
    const y = env * (8.5 * Math.cos(t * 0.85 + curvePhase * 1.1) - 8.5 * Math.cos(curvePhase * 1.1));
    return out.set(x, y, -s);
  }

  // Right-handed Bishop frame: at s <= 0, T=(0,0,-1), N=(+1,0,0), B=(0,+1,0)
  function getBishopFrame(s, posOut, tOut, nOut, bOut) {
    getCenterline(s, posOut);
    getCenterline(s + 0.35, _p1);
    tOut.subVectors(_p1, posOut).normalize();
    nOut.crossVectors(tOut, _upRef);
    if (nOut.lengthSq() < 0.0001) nOut.set(1, 0, 0);
    else nOut.normalize();
    bOut.crossVectors(nOut, tOut).normalize();
  }

  const vertCount = (LENGTH_SEGS + 1) * (RADIAL_SEGS + 1);
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const thetas = new Float32Array(vertCount);
  const sVals = new Float32Array(vertCount);
  const indices = [];

  for (let i = 0; i <= LENGTH_SEGS; i++) {
    const sVal = S_MIN + (i / LENGTH_SEGS) * (S_MAX - S_MIN);
    for (let j = 0; j <= RADIAL_SEGS; j++) {
      const idx = i * (RADIAL_SEGS + 1) + j;
      thetas[idx] = (j / RADIAL_SEGS) * Math.PI * 2.0;
      sVals[idx] = sVal;
    }
  }
  for (let i = 0; i < LENGTH_SEGS; i++) {
    for (let j = 0; j < RADIAL_SEGS; j++) {
      const a = i * (RADIAL_SEGS + 1) + j;
      const b = (i + 1) * (RADIAL_SEGS + 1) + j;
      const c = (i + 1) * (RADIAL_SEGS + 1) + (j + 1);
      const d = i * (RADIAL_SEGS + 1) + (j + 1);
      indices.push(a, b, c, a, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('aTheta', new THREE.BufferAttribute(thetas, 1));
  geo.setAttribute('aS', new THREE.BufferAttribute(sVals, 1));
  geo.setIndex(indices);

  const uniforms = {
    uScroll:  { value: 0.0 },
    uZoneMix: { value: 0.0 }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    vertexShader: `
      attribute float aTheta;
      attribute float aS;
      varying float vTheta;
      varying float vS;
      varying vec3 vNormal;
      void main() {
        vTheta = aTheta;
        vS = aS;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uScroll;
      uniform float uZoneMix;
      varying float vTheta;
      varying float vS;
      varying vec3 vNormal;

      // Signed parity blend using exact conformal distance + fwidth AA
      float parityAA(float parity, float minDist) {
        float fw = max(fwidth(minDist), 0.002);
        float edge = smoothstep(0.0, fw * 1.35, minDist);
        return mix(0.5, parity, edge);
      }

      // ZONE 0 (ATRIUM): Apollonian / Möbius Circle-Inversion Parity Fractal
      // Every reflection across a mirror or inversion circle flips parity (0 <-> 1),
      // mathematically guaranteeing a proper 2-coloring where every vertex alternates black/white.
      float fractalInversionParity(vec2 p) {
        vec2 z = fract(p) * 2.0 - 1.0;
        float parity = mod(floor(p.x) + floor(p.y), 2.0);
        float scale = 1.0;
        float minDist = 1e5;

        for (int i = 0; i < 4; i++) {
          // Mirror across X and Y axes (flips parity on each reflection)
          if (z.x < 0.0) { z.x = -z.x; parity = 1.0 - parity; }
          if (z.y < 0.0) { z.y = -z.y; parity = 1.0 - parity; }
          minDist = min(minDist, min(z.x, z.y) / scale);

          // Mirror across diagonal y = x
          if (z.y > z.x) { z = z.yx; parity = 1.0 - parity; }
          minDist = min(minDist, (z.x - z.y) * 0.70710678 / scale);

          // Circle inversion centered at corner (1, 1) with radius r = 0.88
          vec2 d = z - vec2(1.0, 1.0);
          float r2 = 0.88 * 0.88;
          float len2 = dot(d, d);
          float cDist = abs(sqrt(len2) - 0.88) / scale;
          minDist = min(minDist, cDist);

          if (len2 < r2) {
            float k = r2 / max(len2, 0.0001);
            z = vec2(1.0, 1.0) + d * k;
            scale *= k;
            parity = 1.0 - parity;
          } else {
            break;
          }
        }
        return parityAA(parity, minDist);
      }

      // ZONE 1 (SHRINE): Recursive Octagonal Nodal-Product Parity (Exact Bipartite Checker-Star)
      // Product of orthogonal + 45-deg sinusoidal nodal curves: every vertex has 4/8 alternating sectors.
      float fractalNodalStar(vec2 p) {
        vec2 q = p * 3.14159265;
        float f1 = sin(q.x) * sin(q.y);
        float f2 = sin(q.x + q.y) * sin(q.x - q.y);
        float f3 = cos(2.0 * q.x) + cos(2.0 * q.y);
        float val = f1 * f2 * f3;
        float fw = max(fwidth(val), 0.003);
        return smoothstep(-fw, fw, val);
      }

      // ZONE 2 (TERMINAL): Hyperbolic Schwarz-Group (2, 4, inf) Reflection Parity
      float fractalHyperbolicParity(vec2 p) {
        vec2 z = fract(p) * 2.0 - 1.0;
        float parity = mod(floor(p.x) + floor(p.y), 2.0);
        float scale = 1.0;
        float minDist = 1e5;

        for (int i = 0; i < 4; i++) {
          if (z.x < 0.0) { z.x = -z.x; parity = 1.0 - parity; }
          if (z.y < 0.0) { z.y = -z.y; parity = 1.0 - parity; }
          minDist = min(minDist, min(z.x, z.y) / scale);

          // Invert across central circle r = 0.62
          float r = 0.62;
          float len2 = dot(z, z);
          minDist = min(minDist, abs(sqrt(len2) - r) / scale);
          if (len2 < r * r) {
            float k = (r * r) / max(len2, 0.0001);
            z *= k;
            scale *= k;
            parity = 1.0 - parity;
          } else {
            // Fold back into fundamental square
            vec2 g = fract(z * 0.5 + 0.5) * 2.0 - 1.0;
            parity = mod(parity + floor(z.x * 0.5 + 0.5) + floor(z.y * 0.5 + 0.5), 2.0);
            z = g;
          }
        }
        return parityAA(parity, minDist);
      }

      // ZONE 3 (CRYSTAL): Hexagonal Coxeter (2, 3, 6) Kaleidoscope + Circle Inversion Parity
      float fractalHexCoxeter(vec2 p) {
        vec2 z = fract(p) * 2.0 - 1.0;
        float parity = mod(floor(p.x) + floor(p.y), 2.0);
        float scale = 1.0;
        float minDist = 1e5;
        vec2 n60 = vec2(0.8660254, -0.5);

        for (int i = 0; i < 4; i++) {
          if (z.x < 0.0) { z.x = -z.x; parity = 1.0 - parity; }
          if (z.y < 0.0) { z.y = -z.y; parity = 1.0 - parity; }
          minDist = min(minDist, min(z.x, z.y) / scale);

          float d60 = dot(z, n60);
          minDist = min(minDist, abs(d60) / scale);
          if (d60 < 0.0) {
            z -= 2.0 * d60 * n60;
            parity = 1.0 - parity;
          }

          vec2 d = z - vec2(0.95, 0.55);
          float r = 0.72;
          float len2 = dot(d, d);
          minDist = min(minDist, abs(sqrt(len2) - r) / scale);
          if (len2 < r * r) {
            float k = (r * r) / max(len2, 0.0001);
            z = vec2(0.95, 0.55) + d * k;
            scale *= k;
            parity = 1.0 - parity;
          } else {
            break;
          }
        }
        return parityAA(parity, minDist);
      }

      vec3 evalZoneColor(int z, vec2 uv) {
        if (z == 0) return mix(vec3(0.955, 0.940, 0.910), vec3(0.760, 0.742, 0.715), fractalInversionParity(uv));
        if (z == 1) return mix(vec3(0.078, 0.071, 0.094), vec3(0.851, 0.169, 0.227), fractalNodalStar(uv));
        if (z == 2) return mix(vec3(0.063, 0.082, 0.149), vec3(0.173, 0.902, 1.000), fractalHyperbolicParity(uv));
        return mix(vec3(0.933, 0.949, 0.973), vec3(0.145, 0.329, 0.851), fractalHexCoxeter(uv));
      }

      vec3 evalZoneBg(int z) {
        if (z == 0) return vec3(0.949, 0.933, 0.902);
        if (z == 1) return vec3(0.078, 0.071, 0.094);
        if (z == 2) return vec3(0.063, 0.082, 0.149);
        return vec3(0.933, 0.949, 0.973);
      }

      void main() {
        // Macro-scale trippy tiles (4 around circumference, long hypnotic axial stride + subtle twist)
        float ax = (vS + uScroll) / 22.0;
        float ang = (vTheta / 6.2831853) * 4.0 + ax * 0.25;
        vec2 uv = vec2(ang, ax);

        float zm = mod(uZoneMix, 4.0);
        int zA = int(floor(zm));
        int zB = int(mod(float(zA + 1), 4.0));
        float blend = fract(zm);

        vec3 col = mix(evalZoneColor(zA, uv), evalZoneColor(zB, uv), blend);
        float light = 0.84 + 0.16 * clamp(dot(normalize(vNormal), vec3(0.35, 0.7, 0.6)), -1.0, 1.0);
        col *= light;

        vec3 fogCol = mix(evalZoneBg(zA), evalZoneBg(zB), blend);
        float depthShade = mix(1.0, 0.82, smoothstep(10.0, 110.0, vS));
        col *= depthShade;
        float fogFactor = smoothstep(70.0, 215.0, vS);
        col = mix(col, fogCol, fogFactor);

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const tubeMesh = new THREE.Mesh(geo, mat);
  tubeMesh.frustumCulled = false;
  scene.add(tubeMesh);

  const portalMat = new THREE.MeshBasicMaterial({ color: 0xf2eee6, side: THREE.DoubleSide });
  const portalDisc = new THREE.Mesh(new THREE.CircleGeometry(RADIUS * 1.45, RADIAL_SEGS), portalMat);
  portalDisc.frustumCulled = false;
  scene.add(portalDisc);

  // Streamline ribbons & velocity motes
  const ribbons = [];
  const ribbonGeo = new THREE.BoxGeometry(0.08, 0.08, 9.0);
  for (let i = 0; i < 16; i++) {
    const rMat = new THREE.MeshBasicMaterial({ color: 0x191a1f, transparent: true, opacity: 0.42 });
    const mesh = new THREE.Mesh(ribbonGeo, rMat);
    mesh.frustumCulled = false;
    scene.add(mesh);
    ribbons.push({
      mesh,
      s: Math.random() * 190.0,
      theta: (i / 16) * Math.PI * 2.0 + Math.random() * 0.25,
      radius: RADIUS - 0.8 - Math.random() * 1.4,
      speedMult: 0.9 + Math.random() * 0.45
    });
  }

  const MOTE_COUNT = 96;
  const moteGeo = new THREE.BufferGeometry();
  const motePositions = new Float32Array(MOTE_COUNT * 3);
  const moteData = Array.from({ length: MOTE_COUNT }, () => ({
    s: Math.random() * 170.0,
    theta: Math.random() * Math.PI * 2.0,
    radius: 2.2 + Math.random() * (RADIUS - 3.2)
  }));
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = new THREE.PointsMaterial({ color: 0x191a1f, size: 0.26, transparent: true, opacity: 0.65 });
  const motePoints = new THREE.Points(moteGeo, moteMat);
  motePoints.frustumCulled = false;
  scene.add(motePoints);

  function updateGeometry() {
    for (let i = 0; i <= LENGTH_SEGS; i++) {
      const sVal = S_MIN + (i / LENGTH_SEGS) * (S_MAX - S_MIN);
      getBishopFrame(sVal, _p0, _tVec, _nVec, _bVec);
      for (let j = 0; j <= RADIAL_SEGS; j++) {
        const theta = (j / RADIAL_SEGS) * Math.PI * 2.0;
        const ct = Math.cos(theta);
        const st = Math.sin(theta);
        const rx = _nVec.x * ct + _bVec.x * st;
        const ry = _nVec.y * ct + _bVec.y * st;
        const rz = _nVec.z * ct + _bVec.z * st;
        const idx = (i * (RADIAL_SEGS + 1) + j) * 3;
        positions[idx]     = _p0.x + rx * RADIUS;
        positions[idx + 1] = _p0.y + ry * RADIUS;
        positions[idx + 2] = _p0.z + rz * RADIUS;
        normals[idx]       = -rx;
        normals[idx + 1]   = -ry;
        normals[idx + 2]   = -rz;
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.normal.needsUpdate = true;

    getBishopFrame(S_MAX - 1.0, _p0, _tVec, _nVec, _bVec);
    portalDisc.position.copy(_p0);
    portalDisc.lookAt(_p0.x - _tVec.x, _p0.y - _tVec.y, _p0.z - _tVec.z);
  }

  function updateFluid(fluidSpeed, dt) {
    ribbons.forEach((rb) => {
      rb.s -= fluidSpeed * rb.speedMult * dt;
      if (rb.s < -10.0) rb.s += 200.0;
      getBishopFrame(rb.s, _p0, _tVec, _nVec, _bVec);
      const ct = Math.cos(rb.theta);
      const st = Math.sin(rb.theta);
      rb.mesh.position.set(
        _p0.x + (_nVec.x * ct + _bVec.x * st) * rb.radius,
        _p0.y + (_nVec.y * ct + _bVec.y * st) * rb.radius,
        _p0.z + (_nVec.z * ct + _bVec.z * st) * rb.radius
      );
      rb.mesh.lookAt(
        rb.mesh.position.x + _tVec.x,
        rb.mesh.position.y + _tVec.y,
        rb.mesh.position.z + _tVec.z
      );
    });

    for (let i = 0; i < MOTE_COUNT; i++) {
      const md = moteData[i];
      md.s -= fluidSpeed * 1.15 * dt;
      if (md.s < -8.0) md.s += 178.0;
      getBishopFrame(md.s, _p0, _tVec, _nVec, _bVec);
      const ct = Math.cos(md.theta);
      const st = Math.sin(md.theta);
      motePositions[i * 3]     = _p0.x + (_nVec.x * ct + _bVec.x * st) * md.radius;
      motePositions[i * 3 + 1] = _p0.y + (_nVec.y * ct + _bVec.y * st) * md.radius;
      motePositions[i * 3 + 2] = _p0.z + (_nVec.z * ct + _bVec.z * st) * md.radius;
    }
    moteGeo.attributes.position.needsUpdate = true;
  }

  updateGeometry();

  return {
    uniforms,
    getBishopFrame,
    advancePhase(delta) {
      curvePhase += delta;
      updateGeometry();
    },
    setPhase(val) {
      curvePhase = val;
      updateGeometry();
    },
    updateFluid,
    applyZoneColors(z) {
      portalMat.color.setHex(z.bgInt);
      moteMat.color.setHex(z.inkInt);
      ribbons.forEach((rb) => rb.mesh.material.color.setHex(z.inkInt));
    }
  };
}
