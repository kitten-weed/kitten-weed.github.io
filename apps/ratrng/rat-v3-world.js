/* RATRNG v6.0.4 — Hierarchical Articulated Cyber-Cat Rig, Deep State-Driven Animation Suite, Target-Specific Sweet-Talk Hacking Stream, Extruded 3D //HACK & //PET, & Portrait Polish */
(function (root) {
  'use strict';

  const HW_TARGETS = [
    { id: 'pi',     code: 'PI-04',   name: 'RASPBERRY PI', bias: '+45% SHARDS',  bonus: { shards: 1.45 } },
    { id: 'cam',    code: 'CAM-07',  name: 'CCTV CAMERA',  bias: '+60% FEVER',   bonus: { fever: 1.60 } },
    { id: 'crt',    code: 'CRT-99',  name: 'CRT TERMINAL', bias: '+35% RARE+',   bonus: { rare: 1.35 } },
    { id: 'router', code: 'RTR-88',  name: 'RACK ROUTER',  bias: '+50% PET XP',  bonus: { petXp: 1.50 } },
    { id: 'deck',   code: 'DECK-0X', name: 'CYBERDECK',    bias: '+25% JACKPOT', bonus: { all: 1.25 } }
  ];

  const PET_STAGES = [
    { stage: 0, name: 'BIT_RAT',         ascii: '/\\_/\\\n( o.o )',    reqXp: 0,    rate: 0.25,  trick: 'SCAVENGE: passive scrap siphon' },
    { stage: 1, name: 'VISOR_RAT',       ascii: '/\\_/\\\n[ === ]',    reqXp: 120,  rate: 0.85,  trick: 'SNIFF: reveals node reward bias' },
    { stage: 2, name: 'ORBIT_DAEMON',    ascii: 'o /\\_/\\ o\n  [=^=]', reqXp: 380,  rate: 2.4, trick: 'ZAP: +18% luck & faster fever' },
    { stage: 3, name: 'KERNEL_FAMILIAR', ascii: '* /\\_/\\ *\n <[@@@]>', reqXp: 900,  rate: 6.5, trick: 'OVERCLOCK PURR: +35% yields' }
  ];

  const UNLOCK_DEFS = [
    {
      id: 'pet',
      atCracks: 8,
      title: '> SIGNAL ACQUIRED: //PET',
      body: 'After 8 hacked nodes, a stray wireframe daemon followed you home.\nTap //PET on the left to feed it scrap and evolve it.',
      mentorFace: '/(o_o)\\',
      speaker: '/(o_o)\\  STRAY DAEMON',
      learnText: 'I FOLLOWED YOU OUT OF THE NODE. FEED ME SCRAP TO EVOLVE!'
    },
    {
      id: 'gear',
      atCracks: 20,
      title: '> SIGNAL ACQUIRED: ‹ SWIPE GEAR',
      body: 'Swipe left anywhere on screen to open the Gear Forge & Combo Synergies.',
      mentorFace: '(=^･ω･^=)',
      speaker: '(=^･ω･^=)  FORGE CAT',
      learnText: 'SWIPE LEFT ANYTIME TO FORGE SALVAGE INTO GEAR!'
    },
    {
      id: 'daily',
      atCracks: 45,
      title: '> SIGNAL ACQUIRED: DAILY ›',
      body: 'Swipe right anywhere on screen for Daily Contracts & Kernel Reboot.',
      mentorFace: '[SYS_0x]',
      speaker: '[SYS_0x]  KERNEL OPS',
      learnText: 'SWIPE RIGHT FOR DAILY CONTRACTS & KERNEL REBOOT!'
    }
  ];

  function ensurePetState(state) {
    if (!state.v3Pet) state.v3Pet = { xp: 0, stage: 0, mood: 0.72, scrap: 0, boops: 0 };
    if (!state.v3UnlocksSeen) state.v3UnlocksSeen = {};
    if (typeof state.v3HwIdx !== 'number') state.v3HwIdx = 0;
    let st = 0;
    for (let i = PET_STAGES.length - 1; i >= 0; i--) {
      if (state.v3Pet.xp >= PET_STAGES[i].reqXp) { st = i; break; }
    }
    state.v3Pet.stage = st;
    return state.v3Pet;
  }

  // ---------------------------------------------------------
  // CLEAN CONTINUOUS 3D EXTRUDED VECTOR LETTERS (THREE.ExtrudeGeometry — ZERO INTERNAL WIRES!)
  // Normalized to x in [0..1], y in [0..1]
  // ---------------------------------------------------------
  function makeGlyphShape(THREE, ch) {
    const sh = new THREE.Shape();
    const poly = (pts) => {
      sh.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
      sh.closePath();
    };
    const hole = (pts) => {
      const p = new THREE.Path();
      p.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]);
      p.closePath();
      sh.holes.push(p);
    };

    if (ch === '/') {
      poly([[0.05,0],[0.38,0],[0.88,1],[0.55,1]]);
    } else if (ch === 'H') {
      poly([[0,0],[0.30,0],[0.30,0.38],[0.70,0.38],[0.70,0],[1,0],[1,1],[0.70,1],[0.70,0.64],[0.30,0.64],[0.30,1],[0,1]]);
    } else if (ch === 'A') {
      poly([[0,0],[0.30,0],[0.30,0.28],[0.70,0.28],[0.70,0],[1,0],[1,0.78],[0.78,1],[0.22,1],[0,0.78]]);
      hole([[0.30,0.52],[0.70,0.52],[0.70,0.76],[0.30,0.76]]);
    } else if (ch === 'C') {
      poly([[0.18,0],[1,0],[1,0.26],[0.32,0.26],[0.32,0.74],[1,0.74],[1,1],[0.18,1],[0,0.82],[0,0.18]]);
    } else if (ch === 'K') {
      poly([[0,0],[0.30,0],[0.30,0.36],[0.68,0],[1,0],[1,0.16],[0.58,0.52],[1,0.86],[1,1],[0.68,1],[0.30,0.64],[0.30,1],[0,1]]);
    } else if (ch === 'P') {
      poly([[0,0],[0.30,0],[0.30,0.34],[0.82,0.34],[1,0.50],[1,0.84],[0.82,1],[0,1]]);
      hole([[0.30,0.58],[0.70,0.58],[0.70,0.76],[0.30,0.76]]);
    } else if (ch === 'E') {
      poly([[0,0],[1,0],[1,0.24],[0.30,0.24],[0.30,0.40],[0.86,0.40],[0.86,0.62],[0.30,0.62],[0.30,0.76],[1,0.76],[1,1],[0,1]]);
    } else if (ch === 'T') {
      poly([[0.35,0],[0.65,0],[0.65,0.74],[1,0.74],[1,1],[0,1],[0,0.74],[0.35,0.74]]);
    } else {
      return null;
    }
    return sh;
  }

  function makeTrue3DTextMesh(THREE, word, letterW, letterH, depth, faceHex, sideHex) {
    const group = new THREE.Group();
    const faceMat = new THREE.MeshBasicMaterial({ color: faceHex, depthTest: false, depthWrite: false });
    const sideMat = new THREE.MeshBasicMaterial({ color: sideHex, depthTest: false, depthWrite: false });
    const mats = [faceMat, sideMat];

    const gap = letterW * 0.18;
    let cursorX = 0;

    for (let i = 0; i < word.length; i++) {
      const ch = word[i];
      const shape = makeGlyphShape(THREE, ch);
      if (!shape) { cursorX += letterW * 0.5; continue; }
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: depth,
        bevelEnabled: false,
        curveSegments: 1,
        steps: 1
      });
      geo.scale(letterW, letterH, 1);
      geo.translate(0, -letterH * 0.5, -depth * 0.5);
      const mesh = new THREE.Mesh(geo, mats);
      mesh.position.x = cursorX;
      mesh.renderOrder = 1005;
      group.add(mesh);
      cursorX += (ch === '/' ? letterW * 0.85 : letterW) + gap;
    }
    group.userData.totalWidth = cursorX - gap;
    return group;
  }

  function initV3World(ctx) {
    const {
      THREE, scene, camera, stageRoot, chestRig, dollRig,
      MAT, makeThickPart, makeAsciiBillboard, asciiChestMat, state, saveState, drawFace, getSweatSprite, faceMat, getBodyPivot,
      syncHUD, onHackClick, onOpenDaily
    } = ctx;

    ensurePetState(state);

    // ---------------------------------------------------------
    // 0. LIVE v5.3.0 HIERARCHICAL ARTICULATED RIG
    //    Exact approved silhouette (solid white upper arms/thighs, wireframe skirt, buttonless V-neck,
    //    floating mouthless 3D face, tall pierced ears, lush spiky mane, 3-stripe leg-warmers)
    //    nested under pelvis -> skirt / hips->knees / spine -> shoulders->elbows->wrists / neck -> ears & mane
    // ---------------------------------------------------------
    function buildV5Mascot() {
      const piv = getBodyPivot ? getBodyPivot() : null;
      if (!piv) return null;
      piv.children.forEach((ch) => { ch.visible = false; });

      const v5Root = new THREE.Group();
      v5Root.scale.setScalar(1.06);
      v5Root.position.set(0, -0.04, 0);
      piv.add(v5Root);

      const BONE_NAMES = [
        'root', 'hips', 'spine', 'chest', 'neck', 'head',
        'shoulderL', 'upperArmL', 'lowerArmL', 'handL',
        'shoulderR', 'upperArmR', 'lowerArmR', 'handR',
        'upperLegL', 'lowerLegL', 'footL',
        'upperLegR', 'lowerLegR', 'footR',
        'earL', 'earR', 'hairL', 'hairR', 'hairBack', 'headAcc',
        'tail1', 'tail2', 'tail3', 'tail4',
      ];
      const HB = {};
      BONE_NAMES.forEach((n, i) => (HB[n] = i));
      const HEAD_CY = 1.76, HEAD_RX = 0.48, HEAD_RY = 0.44, HEAD_RZ = 0.43;

      const bones = BONE_NAMES.map((name) => { const bn = new THREE.Bone(); bn.name = name; return bn; });
      function link(p, c, x, y, z) { bones[p].add(bones[c]); bones[c].position.set(x, y, z); }
      link(HB.root, HB.hips, 0, 0.82, 0);
      link(HB.hips, HB.spine, 0, 0.16, 0);
      link(HB.spine, HB.chest, 0, 0.16, 0);
      link(HB.chest, HB.neck, 0, 0.12, 0);
      link(HB.neck, HB.head, 0, 0.08, 0);
      link(HB.chest, HB.shoulderL, 0.16, 0.08, 0);
      link(HB.shoulderL, HB.upperArmL, 0.10, -0.02, 0);
      link(HB.upperArmL, HB.lowerArmL, 0.23, -0.17, 0.01);
      link(HB.lowerArmL, HB.handL, 0.22, -0.17, 0.02);
      link(HB.chest, HB.shoulderR, -0.16, 0.08, 0);
      link(HB.shoulderR, HB.upperArmR, -0.10, -0.02, 0);
      link(HB.upperArmR, HB.lowerArmR, -0.23, -0.17, 0.01);
      link(HB.lowerArmR, HB.handR, -0.22, -0.17, 0.02);
      link(HB.hips, HB.upperLegL, 0.135, -0.03, 0);
      link(HB.upperLegL, HB.lowerLegL, 0.040, -0.31, 0.01);
      link(HB.lowerLegL, HB.footL, 0.045, -0.36, 0.01);
      link(HB.hips, HB.upperLegR, -0.135, -0.03, 0);
      link(HB.upperLegR, HB.lowerLegR, -0.040, -0.31, 0.01);
      link(HB.lowerLegR, HB.footR, -0.045, -0.36, 0.01);
      link(HB.head, HB.earL, 0.30, 0.82, 0.02);
      link(HB.head, HB.earR, -0.30, 0.82, 0.02);
      link(HB.head, HB.hairL, 0.46, 0.34, 0.0);
      link(HB.head, HB.hairR, -0.46, 0.34, 0.0);
      link(HB.head, HB.hairBack, 0.0, 0.30, -0.44);
      link(HB.head, HB.headAcc, 0.02, 0.90, 0.03);
      link(HB.hips, HB.tail1, 0, -0.02, -0.20);
      link(HB.tail1, HB.tail2, 0, -0.06, -0.26);
      link(HB.tail2, HB.tail3, 0, 0.10, -0.24);
      link(HB.tail3, HB.tail4, 0, 0.20, -0.15);
      bones.forEach((bn) => { bn.userData.restPos = bn.position.clone(); bn.userData.restRot = bn.rotation.clone(); });
      const skeleton = new THREE.Skeleton(bones);

      class HackerSkinnedBuilder {
        constructor() {
          this.positions = []; this.colors = []; this.uvZones = [];
          this.skinIndices = []; this.skinWeights = []; this.indices = [];
          this.currentZone = 'cloth';
        }
        setZone(z) { this.currentZone = z; }
        addVertex(x, y, z, hexColor, weights) {
          const idx = this.positions.length / 3;
          this.positions.push(x, y, z);
          this.uvZones.push(this.currentZone);
          const c = new THREE.Color(hexColor);
          this.colors.push(c.r, c.g, c.b);
          const sorted = weights.filter((w) => w[1] > 0.0001).sort((a, b) => b[1] - a[1]).slice(0, 4);
          let sum = 0; for (let i = 0; i < sorted.length; i++) sum += sorted[i][1];
          if (sum <= 0) { sorted.push([0, 1]); sum = 1; }
          for (let i = 0; i < 4; i++) {
            this.skinIndices.push(i < sorted.length ? sorted[i][0] : 0);
            this.skinWeights.push(i < sorted.length ? sorted[i][1] / sum : 0);
          }
          return idx;
        }
        addTri(a, b, c) { this.indices.push(a, b, c); }
        addQuad(a, b, c, d) { this.indices.push(a, b, c, a, c, d); }
        addLoftRings(rings, hexOrFn, weightFn, capStart = true, capEnd = true) {
          const numRings = rings.length, N = rings[0].length, ringIndices = [];
          for (let r = 0; r < numRings; r++) {
            const t = numRings > 1 ? r / (numRings - 1) : 0, row = [];
            for (let i = 0; i < N; i++) {
              const p = rings[r][i];
              const col = typeof hexOrFn === 'function' ? hexOrFn(r, i, p, t) : hexOrFn;
              row.push(this.addVertex(p[0], p[1], p[2], col, weightFn(r, i, p, t)));
            }
            ringIndices.push(row);
          }
          for (let r = 0; r < numRings - 1; r++) {
            for (let i = 0; i < N; i++) {
              const next = (i + 1) % N;
              this.addQuad(ringIndices[r][i], ringIndices[r][next], ringIndices[r + 1][next], ringIndices[r + 1][i]);
            }
          }
          if (capStart && N >= 3) {
            const c = [0, 0, 0];
            for (let i = 0; i < N; i++) { c[0] += rings[0][i][0] / N; c[1] += rings[0][i][1] / N; c[2] += rings[0][i][2] / N; }
            const ci = this.addVertex(c[0], c[1], c[2], typeof hexOrFn === 'function' ? hexOrFn(0, 0, c, 0) : hexOrFn, weightFn(0, 0, c, 0));
            for (let i = 0; i < N; i++) this.addTri(ci, ringIndices[0][(i + 1) % N], ringIndices[0][i]);
          }
          if (capEnd && N >= 3) {
            const l = numRings - 1, c = [0, 0, 0];
            for (let i = 0; i < N; i++) { c[0] += rings[l][i][0] / N; c[1] += rings[l][i][1] / N; c[2] += rings[l][i][2] / N; }
            const ci = this.addVertex(c[0], c[1], c[2], typeof hexOrFn === 'function' ? hexOrFn(l, 0, c, 1) : hexOrFn, weightFn(l, 0, c, 1));
            for (let i = 0; i < N; i++) this.addTri(ci, ringIndices[l][i], ringIndices[l][(i + 1) % N]);
          }
        }
        static makeRing(cx, cy, cz, rx, rz, sides, angleOffset = 0, flattenFront = 0) {
          const pts = [];
          for (let i = 0; i < sides; i++) {
            const a = angleOffset + (i / sides) * Math.PI * 2;
            let z = cz + Math.sin(a) * rz;
            if (flattenFront > 0 && Math.sin(a) > 0) z -= Math.sin(a) * rz * flattenFront;
            pts.push([cx + Math.cos(a) * rx, cy, z]);
          }
          return pts;
        }
        addSpike(basePts, apex, hexColor, baseW, apexW) {
          const bi = basePts.map((p) => this.addVertex(p[0], p[1], p[2], hexColor, baseW));
          const ai = this.addVertex(apex[0], apex[1], apex[2], hexColor, apexW || baseW);
          for (let i = 0; i < basePts.length; i++) this.addTri(bi[i], bi[(i + 1) % basePts.length], ai);
          for (let i = 1; i < basePts.length - 1; i++) this.addTri(bi[0], bi[i + 1], bi[i]);
        }
        addPolyChunk(cx, cy, cz, rx, ry, rz, detail, hexColor, weights, rotY = 0) {
          const geo = new THREE.IcosahedronGeometry(1, detail);
          const pos = geo.attributes.position, cos = Math.cos(rotY), sin = Math.sin(rotY), m = [];
          for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i) * rx, y = pos.getY(i) * ry, z = pos.getZ(i) * rz;
            m.push(this.addVertex(cx + x * cos - z * sin, cy + y, cz + x * sin + z * cos, hexColor, weights));
          }
          if (geo.index) for (let i = 0; i < geo.index.count; i += 3) this.addTri(m[geo.index.getX(i)], m[geo.index.getX(i + 1)], m[geo.index.getX(i + 2)]);
          else for (let i = 0; i < pos.count; i += 3) this.addTri(m[i], m[i + 1], m[i + 2]);
          geo.dispose();
        }
        build() {
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
          geo.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
          const uvs = new Float32Array((this.positions.length / 3) * 2);
          const pad = 0.02, span = 0.46;
          for (let i = 0; i < this.positions.length / 3; i++) {
            const px = this.positions[i * 3], py = this.positions[i * 3 + 1], pz = this.positions[i * 3 + 2];
            const zone = this.uvZones[i] || 'cloth';
            let lu = (Math.atan2(px, pz) / (Math.PI * 2) + 0.5) % 1.0; if (lu < 0) lu += 1.0;
            let lv = zone === 'hair' ? Math.max(0, Math.min(1, (py - 0.65) / 1.65)) : ((py * 0.65) % 1.0 + 1.0) % 1.0;
            if (zone === 'hair') lu = (lu * 2.0) % 1.0;
            let ox = 0.5, oy = 0.5;
            if (zone === 'hair') { ox = 0; oy = 0.5; }
            else if (zone === 'skin') { ox = 0; oy = 0; }
            else if (zone === 'metal') { ox = 0.5; oy = 0; }
            uvs[i * 2] = ox + pad + lu * span;
            uvs[i * 2 + 1] = oy + pad + lv * span;
          }
          geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
          geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.skinIndices, 4));
          geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.skinWeights, 4));
          geo.setIndex(this.indices);
          geo.computeVertexNormals();
          geo.computeBoundingSphere();
          return geo;
        }
      }

      // Upgraded crisp 128x128 pixel-art character atlas
      const S = 128, Q = 64, cvs = document.createElement('canvas');
      cvs.width = S; cvs.height = S;
      const ctx = cvs.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#d4d0e0'; ctx.fillRect(0, 0, Q, Q);
      const locks = ['#c4bfd4', '#dedae8', '#b8b2c8', '#eae7f2', '#ccc7da'];
      for (let x = 0; x < Q; x += 2) { ctx.fillStyle = locks[(x >> 1) % locks.length]; ctx.fillRect(x, 0, 2, Q); }
      ctx.fillStyle = '#8b83a0';
      for (let x = 3; x < Q; x += 6) ctx.fillRect(x, 0, 1, Q);
      ctx.fillStyle = '#ffffff';
      for (let x = 0; x < Q; x += 4) { const y = x % 8 === 0 ? 14 : 16; ctx.fillRect(x, y, 3, 5); ctx.fillRect(x + 1, y + 6, 2, 2); }
      ctx.fillStyle = '#9f98b3'; ctx.fillRect(0, 0, Q, 6);
      ctx.fillStyle = '#e6e4ec'; ctx.fillRect(Q, 0, Q, Q);
      ctx.fillStyle = '#d5d2de';
      for (let y = 0; y < Q; y += 4) ctx.fillRect(Q, y, Q, 1);
      for (let x = Q; x < S; x += 6) ctx.fillRect(x, 0, 1, Q);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, Q, Q, Q);
      ctx.fillStyle = '#d4d2dc'; ctx.fillRect(Q, Q, Q, Q);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(Q + 8, Q + 8, Q - 16, 8); ctx.fillRect(Q + 14, Q + 24, Q - 28, 4);
      ctx.fillStyle = '#a8a4b6'; ctx.fillRect(Q, Q + 44, Q, 20);
      const atlasTex = new THREE.CanvasTexture(cvs);
      atlasTex.magFilter = THREE.NearestFilter; atlasTex.minFilter = THREE.NearestFilter; atlasTex.generateMipmaps = false;

      const heroTimeUniform = { value: 0.0 };
      const stepTimeUniform = { value: 0.0 };
      const lightDirUniform = { value: new THREE.Vector3(0.45, 0.72, 0.55).normalize() };

      const ditherMat = new THREE.ShaderMaterial({
        uniforms: { uMap: { value: atlasTex }, uLightDir: lightDirUniform },
        vertexShader: `
          varying vec2 vUv; varying vec3 vColor; varying vec3 vWorldNormal;
          #include <common>
          #include <skinning_pars_vertex>
          void main() {
            vUv = uv; vColor = color;
            #include <beginnormal_vertex>
            #include <skinbase_vertex>
            #include <skinnormal_vertex>
            #include <begin_vertex>
            #include <skinning_vertex>
            vWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D uMap;
          uniform vec3 uLightDir;
          varying vec2 vUv; varying vec3 vColor; varying vec3 vWorldNormal;
          float bayer4(vec2 p) {
            vec2 c = mod(floor(p), 4.0);
            int idx = int(c.x) + int(c.y) * 4;
            if (idx == 0) return 0.0/16.0; if (idx == 1) return 8.0/16.0; if (idx == 2) return 2.0/16.0; if (idx == 3) return 10.0/16.0;
            if (idx == 4) return 12.0/16.0; if (idx == 5) return 4.0/16.0; if (idx == 6) return 14.0/16.0; if (idx == 7) return 6.0/16.0;
            if (idx == 8) return 3.0/16.0; if (idx == 9) return 11.0/16.0; if (idx == 10) return 1.0/16.0; if (idx == 11) return 9.0/16.0;
            if (idx == 12) return 15.0/16.0; if (idx == 13) return 7.0/16.0; if (idx == 14) return 13.0/16.0; return 5.0/16.0;
          }
          void main() {
            vec3 texCol = texture2D(uMap, vUv).rgb * vColor;
            float ndl = dot(normalize(vWorldNormal), normalize(uLightDir)) * 0.42 + 0.62;
            float lum = dot(texCol, vec3(0.299, 0.587, 0.114)) * ndl;
            float thresh = bayer4(gl_FragCoord.xy * 0.5);
            vec3 ink = vec3(0.05, 0.055, 0.075);
            vec3 paper = vec3(0.95, 0.96, 0.98);
            float isGold = step(0.35, vColor.r - vColor.b);
            vec3 litCol = mix(paper, vec3(1.0, 0.12, 0.22), isGold * 0.78);
            gl_FragColor = vec4(lum > thresh ? litCol : ink, 1.0);
          }
        `,
        skinning: true, vertexColors: true, side: THREE.DoubleSide,
      });

      const outlineMat = new THREE.ShaderMaterial({
        uniforms: { uOutlineColor: { value: new THREE.Color(0x040508) }, uOutlineWidth: { value: 0.025 }, uStepTime: stepTimeUniform },
        vertexShader: `
          uniform float uOutlineWidth; uniform float uStepTime;
          #include <common>
          #include <skinning_pars_vertex>
          float hash31(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
          void main() {
            #include <beginnormal_vertex>
            #include <skinbase_vertex>
            #include <skinnormal_vertex>
            #include <begin_vertex>
            #include <skinning_vertex>
            float n1 = hash31(floor(position * 14.0) + vec3(uStepTime * 1.7));
            float n2 = hash31(floor(position * 14.0) + vec3(uStepTime * 2.9 + 17.3));
            transformed += normalize(objectNormal) * (uOutlineWidth * (0.8 + n1 * 0.5)) + vec3(n1 - 0.5, n2 - 0.5, (n1 - n2) * 0.5) * 0.008;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
          }
        `,
        fragmentShader: `uniform vec3 uOutlineColor; void main() { gl_FragColor = vec4(uOutlineColor, 1.0); }`,
        skinning: true, side: THREE.BackSide,
      });

      const pal = { skin: 0xf4f4f8, hair: 0x262832, hairUnder: 0x161820, body: 0x2e313d, trim: 0xd8dce6, skirt: 0x1c1e26, belt: 0xe6e8f0, upperLeg: 0xf4f4f8, boot: 0x181a22, bootTrim: 0xd0d4e0, accent: 0xf4f6fa };
      const b = new HackerSkinnedBuilder();

      b.setZone('skin');
      const latAngles = [-0.46, -0.32, -0.14, 0.04, 0.22, 0.37, 0.47];
      const rings = latAngles.map((f) => {
        const phi = f * Math.PI;
        return HackerSkinnedBuilder.makeRing(0, HEAD_CY + Math.sin(phi) * HEAD_RY, 0, HEAD_RX * Math.cos(phi), HEAD_RZ * Math.cos(phi), 12, Math.PI / 12, 0.08);
      });
      b.addLoftRings(rings, pal.skin, (r) => (r === 0 ? [[HB.head, 0.85], [HB.neck, 0.15]] : [[HB.head, 1.0]]), true, true);
      b.addLoftRings([
        HackerSkinnedBuilder.makeRing(0, 1.22, 0, 0.115, 0.10, 6),
        HackerSkinnedBuilder.makeRing(0, 1.29, 0, 0.088, 0.08, 6),
        HackerSkinnedBuilder.makeRing(0, 1.36, 0, 0.100, 0.09, 6),
      ], pal.skin, (r) => (r === 0 ? [[HB.chest, 0.7], [HB.neck, 0.3]] : r === 1 ? [[HB.neck, 0.75], [HB.head, 0.25]] : [[HB.head, 0.8], [HB.neck, 0.2]]), false, false);

      b.setZone('hair');
      const N = 16, capRX = HEAD_RX + 0.058, capRZ = HEAD_RZ + 0.058;
      const getRimY = (i) => {
        const dF = Math.min(i, N - i);
        return i === 0 ? HEAD_CY + 0.06 : i === 1 ? HEAD_CY + 0.17 : i === 15 ? HEAD_CY + 0.10 : dF === 2 ? HEAD_CY - 0.06 : HEAD_CY - 0.12;
      };
      const dome = [[], [], [], []], crownY = HEAD_CY + HEAD_RY + 0.05;
      for (let i = 0; i < N; i++) {
        const th = (i / N) * Math.PI * 2, sx = Math.sin(th), cz = Math.cos(th), dF = Math.min(i, N - i);
        const dip = dF === 0 ? -0.055 : dF === 1 ? 0.025 : 0;
        dome[0].push([sx * capRX * 0.32, crownY + dip * 0.85, cz * capRZ * 0.32]);
        dome[1].push([sx * capRX * 0.84, HEAD_CY + HEAD_RY * 0.88 + dip * 0.4, cz * capRZ * 0.84]);
        dome[2].push([sx * capRX * 1.03, HEAD_CY + 0.24, cz * capRZ * 1.01]);
        const fl = dF <= 1 ? 1.01 : dF === 2 ? 1.04 : 1.06;
        dome[3].push([sx * capRX * fl, getRimY(i), cz * capRZ * fl]);
      }
      const cv = dome.map((ring) => ring.map((p) => b.addVertex(p[0], p[1], p[2], pal.hair, [[HB.head, 1.0]])));
      const apex = b.addVertex(0, crownY - 0.045, 0, pal.hair, [[HB.head, 1.0]]);
      for (let i = 0; i < N; i++) b.addTri(apex, cv[0][(i + 1) % N], cv[0][i]);
      for (let r = 0; r < 3; r++) for (let i = 0; i < N; i++) b.addQuad(cv[r][i], cv[r][(i + 1) % N], cv[r + 1][(i + 1) % N], cv[r + 1][i]);

      const extCols = []; for (let ci = 2; ci <= 14; ci++) extCols.push(ci);
      const extO = [extCols.map((ci) => cv[3][ci])], extI = [];
      for (let tier = 1; tier <= 3; tier++) {
        const t = tier / 3, oR = [], iR = [];
        extCols.forEach((ci, idx) => {
          const bp = dome[3][ci], isSF = ci <= 4 || ci >= 12;
          const drop = isSF ? 0.62 : 0.48;
          const zig = tier === 3 ? (idx % 2 === 0 ? -0.10 : 0.06) : 0;
          const fl = 1.0 + t * 0.42;
          const ox = bp[0] * fl, oz = bp[2] * (1 + t * 0.24) - (isSF ? 0 : t * 0.08), oy = bp[1] - drop * t + zig;
          const wH = tier === 1 ? 0.35 : tier === 2 ? 0.72 : 1.0, wHd = 1 - wH;
          const w = ci <= 4 ? [[HB.head, wHd], [HB.hairL, wH]] : ci >= 12 ? [[HB.head, wHd], [HB.hairR, wH]] : [[HB.head, wHd], [HB.hairBack, wH]];
          oR.push(b.addVertex(ox, oy, oz, pal.hair, w));
          iR.push(b.addVertex(ox * 0.86, oy + 0.015, oz * 0.86, pal.hairUnder, w));
        });
        extO.push(oR); extI.push(iR);
      }
      for (let t = 0; t < 3; t++) for (let k = 0; k < extCols.length - 1; k++) b.addQuad(extO[t][k], extO[t][k + 1], extO[t + 1][k + 1], extO[t + 1][k]);
      for (let t = 0; t < 2; t++) for (let k = 0; k < extCols.length - 1; k++) b.addQuad(extI[t][k + 1], extI[t][k], extI[t + 1][k], extI[t + 1][k + 1]);
      for (let k = 0; k < extCols.length - 1; k++) b.addQuad(extO[3][k], extO[3][k + 1], extI[2][k + 1], extI[2][k]);

      [-1, 1].forEach((side) => {
        const bone = side > 0 ? HB.earL : HB.earR, bx = side * 0.30, by = HEAD_CY + HEAD_RY + 0.01;
        b.addSpike([[bx - side * 0.12, by - 0.03, 0.09], [bx + side * 0.14, by - 0.10, 0.07], [bx + side * 0.07, by - 0.09, -0.12], [bx - side * 0.09, by - 0.02, -0.09]], [bx + side * 0.16, by + 0.36, 0.01], pal.hair, [[HB.head, 0.35], [bone, 0.65]], [[bone, 1.0]]);
      });

      b.setZone('cloth');
      b.addLoftRings([
        HackerSkinnedBuilder.makeRing(0, 0.80, 0, 0.23, 0.18, 8, Math.PI / 8),
        HackerSkinnedBuilder.makeRing(0, 0.94, 0, 0.175, 0.145, 8, Math.PI / 8),
        HackerSkinnedBuilder.makeRing(0, 1.06, 0.02, 0.21, 0.175, 8, Math.PI / 8),
        HackerSkinnedBuilder.makeRing(0, 1.16, 0.02, 0.23, 0.185, 8, Math.PI / 8),
        HackerSkinnedBuilder.makeRing(0, 1.25, 0, 0.185, 0.14, 8, Math.PI / 8),
      ], (r) => (r === 4 ? pal.trim : pal.body), (r) => (r === 0 ? [[HB.hips, 0.9], [HB.spine, 0.1]] : r === 1 ? [[HB.hips, 0.35], [HB.spine, 0.65]] : r === 2 ? [[HB.spine, 0.55], [HB.chest, 0.45]] : r === 3 ? [[HB.chest, 0.9], [HB.spine, 0.1]] : [[HB.chest, 0.8], [HB.neck, 0.2]]), true, true);

      b.addLoftRings([
        HackerSkinnedBuilder.makeRing(0, 0.94, 0, 0.195, 0.16, 10),
        HackerSkinnedBuilder.makeRing(0, 0.84, 0, 0.30, 0.25, 10),
        HackerSkinnedBuilder.makeRing(0, 0.68, 0, 0.43, 0.35, 10),
      ], (r) => (r === 0 ? pal.belt : pal.skirt), (r, i, p) => (r === 0 ? [[HB.hips, 0.72], [HB.spine, 0.28]] : r === 1 ? [[HB.hips, 0.85], [HB.spine, 0.15]] : [[HB.hips, 0.68], [p[0] >= 0 ? HB.upperLegL : HB.upperLegR, 0.32]]), false, false);

      [-1, 1].forEach((side) => {
        b.setZone('cloth');
        const sh = side > 0 ? HB.shoulderL : HB.shoulderR, ua = side > 0 ? HB.upperArmL : HB.upperArmR, la = side > 0 ? HB.lowerArmL : HB.lowerArmR, ha = side > 0 ? HB.handL : HB.handR;
        b.addLoftRings([
          HackerSkinnedBuilder.makeRing(side * 0.21, 1.21, 0, 0.088, 0.085, 6),
          HackerSkinnedBuilder.makeRing(side * 0.35, 1.12, 0.005, 0.082, 0.080, 6),
          HackerSkinnedBuilder.makeRing(side * 0.49, 1.03, 0.01, 0.105, 0.100, 6),
          HackerSkinnedBuilder.makeRing(side * 0.60, 0.94, 0.015, 0.165, 0.150, 6),
          HackerSkinnedBuilder.makeRing(side * 0.70, 0.86, 0.02, 0.215, 0.185, 6),
        ], (r) => (r === 4 ? pal.trim : pal.body), (r) => (r === 0 ? [[HB.chest, 0.4], [sh, 0.35], [ua, 0.25]] : r === 1 ? [[ua, 0.9], [la, 0.1]] : r === 2 ? [[ua, 0.5], [la, 0.5]] : r === 3 ? [[la, 0.85], [ua, 0.15]] : [[la, 0.8], [ha, 0.2]]), true, true);
        b.setZone('skin');
        const wx = side * 0.70, wy = 0.85, wz = 0.02;
        b.addSpike([[wx - side * 0.035, wy + 0.02, wz + 0.055], [wx + side * 0.06, wy - 0.01, wz + 0.048], [wx + side * 0.05, wy - 0.02, wz - 0.055], [wx - side * 0.045, wy + 0.01, wz - 0.048]], [wx + side * 0.11, wy - 0.11, wz + 0.018], pal.skin, [[la, 0.35], [ha, 0.65]], [[ha, 1.0]]);
      });

      b.setZone('metal');
      [-1, 1].forEach((side) => {
        const ul = side > 0 ? HB.upperLegL : HB.upperLegR, ll = side > 0 ? HB.lowerLegL : HB.lowerLegR, ft = side > 0 ? HB.footL : HB.footR;
        b.addLoftRings([
          HackerSkinnedBuilder.makeRing(side * 0.135, 0.79, 0, 0.135, 0.132, 6, Math.PI / 6),
          HackerSkinnedBuilder.makeRing(side * 0.150, 0.62, 0.005, 0.145, 0.140, 6, Math.PI / 6),
          HackerSkinnedBuilder.makeRing(side * 0.175, 0.48, 0.01, 0.135, 0.132, 6, Math.PI / 6),
          HackerSkinnedBuilder.makeRing(side * 0.195, 0.30, 0.015, 0.175, 0.175, 6, Math.PI / 6),
          HackerSkinnedBuilder.makeRing(side * 0.215, 0.12, 0.025, 0.215, 0.240, 6, Math.PI / 6),
          HackerSkinnedBuilder.makeRing(side * 0.225, 0.00, 0.04, 0.235, 0.285, 6, Math.PI / 6),
        ], (r) => (r <= 2 ? pal.upperLeg : r === 4 ? pal.bootTrim : pal.boot), (r) => (r === 0 ? [[HB.hips, 0.45], [ul, 0.55]] : r === 1 ? [[ul, 0.9], [ll, 0.1]] : r === 2 ? [[ul, 0.45], [ll, 0.55]] : r === 3 ? [[ll, 0.85], [ft, 0.15]] : r === 4 ? [[ll, 0.3], [ft, 0.7]] : [[ft, 1.0]]), true, true);
      });

      b.setZone('hair');
      const tPts = [[0, 0.80, -0.18, 0.056], [0, 0.74, -0.38, 0.058], [0, 0.84, -0.58, 0.064], [0, 1.06, -0.68, 0.068], [0, 1.26, -0.60, 0.072], [0, 1.36, -0.48, 0.022]];
      b.addLoftRings(tPts.map(([x, y, z, r]) => HackerSkinnedBuilder.makeRing(x, y, z, r, r, 5, Math.PI / 5)), (r) => (r >= 4 ? pal.accent : pal.hair), (r) => (r === 0 ? [[HB.hips, 0.65], [HB.tail1, 0.35]] : r === 1 ? [[HB.tail1, 0.75], [HB.tail2, 0.25]] : r === 2 ? [[HB.tail2, 0.75], [HB.tail3, 0.25]] : r === 3 ? [[HB.tail3, 0.75], [HB.tail4, 0.25]] : [[HB.tail4, 1.0]]), true, true);

      // Ahoge + Cat Bell
      b.setZone('hair');
      b.addSpike([[-0.025, 2.22, 0.04], [0.055, 2.22, 0.02], [0.02, 2.22, -0.05]], [0.12, 2.58, 0.04], pal.hair, [[HB.head, 0.4], [HB.headAcc, 0.6]], [[HB.headAcc, 1.0]]);
      b.setZone('metal');
      b.addPolyChunk(0, 1.12, 0.27, 0.145, 0.145, 0.145, 1, 0xf4c44e, [[HB.chest, 0.92], [HB.spine, 0.08]], 0.2);
      b.addPolyChunk(0, 1.04, 0.39, 0.036, 0.036, 0.025, 0, 0x121218, [[HB.chest, 0.92], [HB.spine, 0.08]], 0);

      const geo = b.build();
      const mesh = new THREE.SkinnedMesh(geo, ditherMat);
      mesh.frustumCulled = false;
      mesh.add(bones[0]);
      mesh.updateMatrixWorld(true);
      mesh.bind(skeleton);
      v5Root.add(mesh);

      const outline = new THREE.SkinnedMesh(geo, outlineMat);
      outline.frustumCulled = false;
      outline.bind(skeleton, mesh.bindMatrix);
      v5Root.add(outline);

      // Big rough ASCII wobble eyes (original faceMat shader) mounted directly to 30-bone head!
      let asciiEyesPlane = null;
      if (faceMat) {
        asciiEyesPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.78), faceMat);
        asciiEyesPlane.position.set(0, 0.44, 0.45);
        asciiEyesPlane.renderOrder = 14;
        bones[HB.head].add(asciiEyesPlane);
      }

      // Orbiting ASCII Hearts (<3, ♥, :3)
      const asciiHearts = ['<3', '♥', '♡', ':3', '<3', '♥'].map((txt, idx) => {
        const c = document.createElement('canvas'); c.width = 96; c.height = 48;
        const cx = c.getContext('2d'); cx.imageSmoothingEnabled = false;
        cx.font = 'bold 28px monospace'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
        cx.fillStyle = idx % 2 === 0 ? '#ff1e38' : '#f4f6fa';
        cx.fillText(txt, 48, 24);
        const tx = new THREE.CanvasTexture(c);
        tx.magFilter = THREE.NearestFilter; tx.minFilter = THREE.NearestFilter; tx.generateMipmaps = false;
        const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false }));
        spr.scale.set(0.42, 0.22, 1);
        spr.userData = { angle: (idx / 6) * Math.PI * 2, radius: 0.72 + (idx % 3) * 0.20, baseY: 1.05 + (idx % 3) * 0.34, speed: 1.1 + (idx % 3) * 0.28 };
        v5Root.add(spr);
        return spr;
      });

      v5Root.userData = {
        isRigged30: true,
        HB, bones, skeleton,
        heroTimeUniform, stepTimeUniform,
        asciiHearts, asciiEyesPlane,
        nextBlink: 2.8, blinkTimer: 0,
      };
      return v5Root;
    }

    let v5Mascot = null;
    setTimeout(() => { v5Mascot = buildV5Mascot(); if (drawFace) drawFace('CALM'); }, 0);


    // ---------------------------------------------------------
    // 0B. v5.4.0 AGGRESSIVELY-FADED WIREFRAME CYBERSPACE SCENERY
    //     Replaces repetitive circular path with low-noise depth-faded wireframe landscape:
    //     perspective grid, flanking lattice pylons + overhead cables, wireframe cyber-pines, & receding arches
    // ---------------------------------------------------------
    function buildWireframeScenery() {
      const sceneryGroup = new THREE.Group();
      stageRoot.add(sceneryGroup);

      function makeFogLineMat(hexColor, maxOpacity, fadeStart, fadeEnd) {
        const c = new THREE.Color(hexColor);
        return new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          uniforms: {
            uColor: { value: c },
            uOpacity: { value: maxOpacity },
            uStart: { value: fadeStart },
            uEnd: { value: fadeEnd }
          },
          vertexShader: `
            varying float vDist;
            void main() {
              vec4 mv = modelViewMatrix * vec4(position, 1.0);
              vDist = length(mv.xyz);
              gl_Position = projectionMatrix * mv;
            }
          `,
          fragmentShader: `
            uniform vec3 uColor;
            uniform float uOpacity;
            uniform float uStart;
            uniform float uEnd;
            varying float vDist;
            void main() {
              float a = smoothstep(uEnd, uStart, vDist) * uOpacity;
              if (a < 0.01) discard;
              gl_FragColor = vec4(uColor, a);
            }
          `
        });
      }

      const wireDim   = makeFogLineMat(0x7c869c, 0.34, 10.5, 22.5);
      const wireMid   = makeFogLineMat(0xa8b3ca, 0.42, 10.2, 21.0);
      const wireRed   = makeFogLineMat(0xff1e38, 0.55, 10.5, 22.0);
      const wireGrid  = makeFogLineMat(0x5d667a, 0.28,  9.5, 20.5);

      // 1. Aggressively distance-faded wireframe perspective floor grid
      const gridPts = [];
      const yFloor = -1.64;
      for (let x = -12; x <= 12; x += 1.6) {
        gridPts.push(x, yFloor, 4, x, yFloor, -18);
      }
      for (let z = 3; z >= -18; z -= 1.6) {
        gridPts.push(-12, yFloor, z, 12, yFloor, z);
      }
      const gridGeo = new THREE.BufferGeometry();
      gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridPts, 3));
      sceneryGroup.add(new THREE.LineSegments(gridGeo, wireGrid));

      // 2. Wireframe Cyber-Pines (layered jagged wireframe silhouettes tucked cleanly on left & right flanks)
      function addWirePine(x, z, scale) {
        const g = new THREE.Group();
        const trunk = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.CylinderGeometry(0.05 * scale, 0.09 * scale, 0.7 * scale, 5)),
          wireDim
        );
        trunk.position.y = 0.35 * scale;
        g.add(trunk);
        [
          { y: 1.05, r: 0.72, h: 1.10 },
          { y: 1.72, r: 0.56, h: 0.98 },
          { y: 2.30, r: 0.36, h: 0.85 }
        ].forEach((tier, idx) => {
          const cone = new THREE.LineSegments(
            new THREE.WireframeGeometry(new THREE.ConeGeometry(tier.r * scale, tier.h * scale, 6, 1)),
            idx === 2 ? wireMid : wireDim
          );
          cone.position.y = tier.y * scale;
          cone.rotation.y = idx * 0.55;
          g.add(cone);
        });
        g.position.set(x, yFloor, z);
        sceneryGroup.add(g);
      }
      addWirePine(-3.5, -3.4, 0.95);
      addWirePine( 3.7, -4.0, 0.88);
      addWirePine(-4.8, -7.2, 1.20);
      addWirePine( 4.6, -7.8, 1.12);
      addWirePine(-3.9, -11.4, 1.05);
      addWirePine( 4.1, -12.2, 1.15);

      // 3. Flanking Wireframe Lattice Pylons + Delicate Overhead Catenary Cables
      function addWirePylon(x, z, h, lean) {
        const g = new THREE.Group();
        const tower = new THREE.LineSegments(
          new THREE.WireframeGeometry(new THREE.CylinderGeometry(0.18, 0.48, h, 4, 5)),
          wireDim
        );
        tower.position.y = h * 0.5;
        g.add(tower);
        const cross = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(1.65, 0.14, 0.14)),
          wireMid
        );
        cross.position.y = h * 0.82;
        g.add(cross);
        const beacon = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.OctahedronGeometry(0.14, 0)),
          wireRed
        );
        beacon.position.y = h + 0.18;
        g.add(beacon);
        g.position.set(x, yFloor, z);
        g.rotation.z = lean;
        sceneryGroup.add(g);
        return new THREE.Vector3(x, yFloor + h * 0.82, z);
      }
      const pL1 = addWirePylon(-4.3, -5.2, 4.9,  0.04);
      const pR1 = addWirePylon( 4.4, -5.6, 5.1, -0.04);
      const pL2 = addWirePylon(-5.2, -10.8, 6.0,  0.03);
      const pR2 = addWirePylon( 5.3, -11.2, 6.2, -0.03);

      // Overhead catenary wireframe cables spanning across the corridor
      [[pL1, pR1, 0.65], [pL2, pR2, 0.85], [pL1, pL2, 0.45], [pR1, pR2, 0.45]].forEach(([a, b, sag]) => {
        const mid = a.clone().add(b).multiplyScalar(0.5);
        mid.y -= sag;
        const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
        const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(16));
        sceneryGroup.add(new THREE.Line(geo, wireDim));
      });

      // 4. Receding Minimal Wireframe Portal Frames & Floating Polyhedra (dissolve smoothly into fog)
      [-6.5, -12.0].forEach((az, idx) => {
        const w = 5.4 + idx * 0.9;
        const h = 4.6 + idx * 0.8;
        const pts = [
          -w * 0.5, yFloor, az,   -w * 0.5, yFloor + h, az,
          -w * 0.5, yFloor + h, az,  w * 0.5, yFloor + h, az,
           w * 0.5, yFloor + h, az,  w * 0.5, yFloor, az
        ];
        const ag = new THREE.BufferGeometry();
        ag.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
        sceneryGroup.add(new THREE.LineSegments(ag, wireDim));
      });

      sceneryGroup.userData.wireRed = wireRed;
      return sceneryGroup;
    }
    const sceneryGroup = buildWireframeScenery();

    // ---------------------------------------------------------
    // 1. PORTRAIT-FIRST 3D CAMERA FRAMING
    // ---------------------------------------------------------
    function applyPortraitFraming() {
      const isPortrait = (window.innerWidth / Math.max(1, window.innerHeight)) < 0.85;
      if (isPortrait) {
        camera.fov = 42;
        camera.position.set(0, 1.25, 10.2);
        camera.lookAt(0, -0.15, -2.0);
        dollRig.position.set(-0.84, -1.28, 0.35);
        dollRig.rotation.y = 0.54;
        chestRig.position.set(0.94, -1.28, 0.30);
        chestRig.rotation.y = -0.36;
      } else {
        camera.fov = 38;
        camera.position.set(0, 1.48, 8.9);
        camera.lookAt(0, 0.10, -3.5);
        dollRig.position.set(-1.05, -1.52, 0.45);
        dollRig.rotation.y = 0.48;
        chestRig.position.set(1.18, -1.52, 0.22);
        chestRig.rotation.y = -0.36;
      }
      camera.updateProjectionMatrix();
    }

    // ---------------------------------------------------------
    // 2. CLEAR, CHUNKY WIREFRAME HARDWARE TARGETS
    // ---------------------------------------------------------
    chestRig.children.forEach((ch) => {
      if (ch.type !== 'Sprite') ch.visible = false;
    });

    const hwContainer = new THREE.Group();
    hwContainer.scale.setScalar(1.26);
    chestRig.add(hwContainer);
    const hwMeshes = [];
    const hwLeds = [];

    const pedRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.035, 8, 24), MAT.solidRed);
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.y = 0.04;
    hwContainer.add(pedRing);

    function hwThick(geo, fillMat, outMat) {
      return makeThickPart(geo, fillMat || MAT.jetBlack, outMat || MAT.outAccent, false);
    }

    // (0) PI-04: Raspberry Pi PCB (tilted cleanly toward camera)
    const piGroup = new THREE.Group();
    const piTilt = new THREE.Group();
    piTilt.position.set(0, 0.42, 0); piTilt.rotation.x = 0.52;
    const pcb = hwThick(new THREE.BoxGeometry(1.12, 0.14, 0.80));
    const cpu = hwThick(new THREE.BoxGeometry(0.34, 0.10, 0.34), MAT.groundCore, MAT.outAccent);
    cpu.position.set(-0.08, 0.11, 0.04);
    const usb1 = hwThick(new THREE.BoxGeometry(0.24, 0.24, 0.20));
    usb1.position.set(0.45, 0.15, -0.18);
    const usb2 = hwThick(new THREE.BoxGeometry(0.24, 0.24, 0.20));
    usb2.position.set(0.45, 0.15, 0.16);
    for (let p = 0; p < 6; p++) {
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.20, 0.055), MAT.solidAccent);
      pin.position.set(-0.38 + p * 0.125, 0.16, -0.28);
      piTilt.add(pin);
    }
    const piLed = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.10, 0.14), MAT.solidRed);
    piLed.position.set(-0.42, 0.12, 0.24);
    piTilt.add(pcb, cpu, usb1, usb2, piLed);
    const piCube = hwThick(new THREE.OctahedronGeometry(0.16, 0), MAT.solidRed, MAT.outAccent);
    piCube.position.set(0, 1.05, 0);
    piGroup.add(piTilt, piCube);
    piGroup.userData = { cube: piCube };
    hwLeds.push(piLed);
    hwContainer.add(piGroup);
    hwMeshes.push(piGroup);

    // (1) CAM-07: CCTV Security Camera
    const camGroup = new THREE.Group();
    const camBase = hwThick(new THREE.BoxGeometry(0.56, 0.14, 0.56));
    camBase.position.y = 0.08;
    const camStalk = hwThick(new THREE.CylinderGeometry(0.08, 0.10, 0.56, 6));
    camStalk.position.y = 0.38;
    const camHead = new THREE.Group();
    camHead.position.set(0, 0.78, 0);
    const camBody = hwThick(new THREE.BoxGeometry(0.56, 0.44, 0.88));
    const camLens = hwThick(new THREE.CylinderGeometry(0.19, 0.21, 0.26, 10));
    camLens.rotation.x = Math.PI / 2; camLens.position.set(0, 0, 0.48);
    const camEye = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), MAT.solidRed);
    camEye.position.set(0, 0, 0.60);
    camHead.add(camBody, camLens, camEye);
    camGroup.add(camBase, camStalk, camHead);
    camGroup.userData = { head: camHead };
    hwLeds.push(camEye);
    hwContainer.add(camGroup);
    hwMeshes.push(camGroup);

    // (2) CRT-99: Chunky CRT PC
    const crtGroup = new THREE.Group();
    const crtMon = hwThick(new THREE.BoxGeometry(1.00, 0.82, 0.74));
    crtMon.position.set(0, 0.58, -0.06);
    const crtFace = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.56), asciiChestMat);
    crtFace.position.set(0, 0.60, 0.34);
    const crtKb = hwThick(new THREE.BoxGeometry(1.04, 0.14, 0.40));
    crtKb.position.set(0, 0.10, 0.50); crtKb.rotation.x = 0.16;
    const crtLed = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.08, 0.06), MAT.solidRed);
    crtLed.position.set(0.36, 0.24, 0.35);
    crtGroup.add(crtMon, crtFace, crtKb, crtLed);
    hwLeds.push(crtLed);
    hwContainer.add(crtGroup);
    hwMeshes.push(crtGroup);

    // (3) RTR-88: Rack Router
    const rtrGroup = new THREE.Group();
    const rtrBox = hwThick(new THREE.BoxGeometry(1.16, 0.34, 0.72));
    rtrBox.position.y = 0.26;
    const antL = hwThick(new THREE.CylinderGeometry(0.04, 0.05, 0.86, 6));
    antL.position.set(-0.44, 0.78, -0.18); antL.rotation.z = 0.18;
    const antR = hwThick(new THREE.CylinderGeometry(0.04, 0.05, 0.86, 6));
    antR.position.set(0.44, 0.78, -0.18); antR.rotation.z = -0.18;
    const rtrLed = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.09, 0.08), MAT.solidRed);
    rtrLed.position.set(0, 0.28, 0.38);
    rtrGroup.add(rtrBox, antL, antR, rtrLed);
    hwLeds.push(rtrLed);
    hwContainer.add(rtrGroup);
    hwMeshes.push(rtrGroup);

    // (4) DECK-0X: Cyberdeck
    const deckGroup = new THREE.Group();
    const deckTilt = new THREE.Group();
    deckTilt.position.set(0, 0.48, 0); deckTilt.rotation.x = 0.55;
    const deckBase = hwThick(new THREE.BoxGeometry(1.04, 0.20, 0.70));
    const deckScr = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.36), asciiChestMat);
    deckScr.position.set(0, 0.12, -0.09); deckScr.rotation.x = -Math.PI / 2;
    const trackball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), MAT.solidRed);
    trackball.position.set(0.28, 0.12, 0.18);
    const deckAnt = hwThick(new THREE.CylinderGeometry(0.035, 0.045, 0.58, 6));
    deckAnt.position.set(-0.44, 0.34, -0.26);
    deckTilt.add(deckBase, deckScr, trackball, deckAnt);
    deckGroup.add(deckTilt);
    hwLeds.push(trackball);
    hwContainer.add(deckGroup);
    hwMeshes.push(deckGroup);

    // Live Data-Link Tether + Flowing Packets
    const linkGroup = new THREE.Group();
    stageRoot.add(linkGroup);
    const linkMat = new THREE.LineBasicMaterial({ color: 0xff1e38, transparent: true, opacity: 0.85 });
    const linkGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]);
    const linkLine = new THREE.Line(linkGeo, linkMat);
    linkGroup.add(linkLine);

    const packets = [];
    const pktGeo = new THREE.OctahedronGeometry(0.065, 0);
    for (let i = 0; i < 4; i++) {
      const pm = new THREE.Mesh(pktGeo, i % 2 === 0 ? MAT.solidRed : MAT.solidAccent);
      linkGroup.add(pm);
      packets.push({ mesh: pm, phase: i * 0.25 });
    }

    let activeHwIdx = (state.nodeNum || 0) % HW_TARGETS.length;
    function selectHardwareTarget(idx) {
      activeHwIdx = ((idx % HW_TARGETS.length) + HW_TARGETS.length) % HW_TARGETS.length;
      state.v3HwIdx = activeHwIdx;
      hwMeshes.forEach((m, i) => { m.visible = (i === activeHwIdx); });
      updateNodeLine();
    }

    // ---------------------------------------------------------
    // 3. 3D VIRTUAL PET (v5.5.0: Hero Charcoal-Gray + Silver-Ice Line Shader, Articulated Ears/Tail/Eyes, Evolution Flash!)
    // ---------------------------------------------------------
    const petRig = new THREE.Group();
    petRig.position.set(1.42, -1.28, 1.28);
    petRig.rotation.y = -0.52;
    stageRoot.add(petRig);

    const petBodyGroup = new THREE.Group();
    petRig.add(petBodyGroup);

    const petTimeUniform = { value: 0.0 };
    const petGrayMat = new THREE.ShaderMaterial({
      uniforms: { uTime: petTimeUniform },
      vertexShader: `
        varying vec3 vN; varying vec3 vV;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vN = normalize(mat3(modelMatrix) * normal);
          vV = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        varying vec3 vN; varying vec3 vV;
        void main() {
          vec3 n = normalize(vN); vec3 v = normalize(vV);
          float cel = smoothstep(-0.1, 0.25, dot(n, normalize(vec3(0.35, 0.85, 0.55))));
          float fres = pow(1.0 - max(dot(n, v), 0.0), 2.3);
          vec3 col = mix(vec3(0.15, 0.165, 0.20), vec3(0.24, 0.26, 0.31), cel * 0.85) + vec3(0.36, 0.48, 0.44) * fres * 0.35;
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const petOutMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: { uTime: petTimeUniform },
      vertexShader: `
        uniform float uTime;
        void main() {
          float p = 1.0 + sin(uTime * 3.0) * 0.05;
          vec3 pos = position + normal * (0.044 * p);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        void main() { gl_FragColor = vec4(0.92, 0.98, 0.96, 1.0); }
      `
    });
    function petPart(geo) {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(geo, petGrayMat));
      g.add(new THREE.Mesh(geo, petOutMat));
      return g;
    }

    const petBody = petPart(new THREE.SphereGeometry(0.25, 12, 10));
    petBody.scale.set(1.08, 0.90, 1.24); petBody.position.set(0, 0.25, 0);

    // Articulated cute cat-rat ears pivoted at base
    const petEarLPivot = new THREE.Group();
    petEarLPivot.position.set(-0.15, 0.42, 0.06); petEarLPivot.rotation.z = 0.28;
    const petEarLMesh = petPart(new THREE.ConeGeometry(0.095, 0.25, 4));
    petEarLMesh.position.y = 0.11;
    petEarLPivot.add(petEarLMesh);

    const petEarRPivot = new THREE.Group();
    petEarRPivot.position.set(0.15, 0.42, 0.06); petEarRPivot.rotation.z = -0.28;
    const petEarRMesh = petPart(new THREE.ConeGeometry(0.095, 0.25, 4));
    petEarRMesh.position.y = 0.11;
    petEarRPivot.add(petEarRMesh);

    // Cute glowing pixel eyes + crimson boopable nose
    const petEyeMat = new THREE.MeshBasicMaterial({ color: 0xf4f8ff });
    const petEyeL = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.075, 0.04), petEyeMat);
    petEyeL.position.set(-0.095, 0.30, 0.27);
    const petEyeR = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.075, 0.04), petEyeMat);
    petEyeR.position.set(0.095, 0.30, 0.27);
    const petNose = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), MAT.solidRed);
    petNose.position.set(0, 0.24, 0.31);

    // Articulated wagging tail pivoted at rump
    const petTailPivot = new THREE.Group();
    petTailPivot.position.set(0, 0.22, -0.26);
    const petTailMesh = petPart(new THREE.CylinderGeometry(0.024, 0.036, 0.42, 5));
    petTailMesh.position.set(0, 0.14, -0.14); petTailMesh.rotation.x = -0.82;
    const petTailTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), MAT.solidRed);
    petTailTip.position.set(0, 0.29, -0.29);
    petTailPivot.add(petTailMesh, petTailTip);

    petBodyGroup.add(petBody, petEarLPivot, petEarRPivot, petEyeL, petEyeR, petNose, petTailPivot);

    const petStage1 = new THREE.Group();
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.11), MAT.solidRed);
    visor.position.set(0, 0.31, 0.25);
    const ant1 = petPart(new THREE.CylinderGeometry(0.016, 0.016, 0.28, 4));
    ant1.position.set(-0.075, 0.60, -0.02); ant1.rotation.z = 0.22;
    const ant2 = petPart(new THREE.CylinderGeometry(0.016, 0.016, 0.28, 4));
    ant2.position.set(0.075, 0.60, -0.02); ant2.rotation.z = -0.22;
    petStage1.add(visor, ant1, ant2);
    petBodyGroup.add(petStage1);

    const petStage2 = new THREE.Group();
    const haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.39, 0.022, 6, 20),
      new THREE.MeshBasicMaterial({ color: 0x4dff9e, wireframe: true })
    );
    haloRing.rotation.x = Math.PI / 2; haloRing.position.y = 0.25;
    petStage2.add(haloRing);
    petBodyGroup.add(petStage2);

    const petStage3 = new THREE.Group();
    const haloRing2 = new THREE.Mesh(
      new THREE.TorusGeometry(0.47, 0.020, 6, 20),
      new THREE.MeshBasicMaterial({ color: 0xff1e38, wireframe: true })
    );
    haloRing2.rotation.x = Math.PI / 3; haloRing2.position.y = 0.31;
    const orbShard1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), MAT.solidRed);
    orbShard1.position.set(0.47, 0.33, 0);
    const orbShard2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), MAT.solidAccent);
    orbShard2.position.set(-0.47, 0.33, 0);
    petStage3.add(haloRing2, orbShard1, orbShard2);
    petBodyGroup.add(petStage3);

    const petSpark = makeAsciiBillboard(':3 +XP', 38, 220, 72, 1.05, 0.36);
    petSpark.position.set(0, 1.02, 0);
    petSpark.visible = false;
    petRig.add(petSpark);

    // ---------------------------------------------------------
    // 4. CLEAN CONTINUOUS 3D EXTRUDED //HACK & //PET TEXT (ZERO INTERNAL WIRES!)
    // ---------------------------------------------------------
    // ---------------------------------------------------------
    // 3B. INDIVIDUAL 3D BREAK-IN ROOM ENCLOSURE (ATMOSPHERE + ROOM BREACH)
    // ---------------------------------------------------------
    const breakInRoomGroup = new THREE.Group();
    breakInRoomGroup.position.set(0, -1.66, 0.15);
    scene.add(breakInRoomGroup);

    function makeRoomPixelFloorTex(accentHex) {
      const c = document.createElement('canvas'); c.width = 128; c.height = 128;
      const cx = c.getContext('2d'); cx.imageSmoothingEnabled = false;
      cx.fillStyle = '#090a0f'; cx.fillRect(0, 0, 128, 128);
      cx.strokeStyle = '#1d2230'; cx.lineWidth = 2;
      for (let i = 0; i <= 128; i += 32) {
        cx.beginPath(); cx.moveTo(i, 0); cx.lineTo(i, 128); cx.stroke();
        cx.beginPath(); cx.moveTo(0, i); cx.lineTo(128, i); cx.stroke();
      }
      cx.fillStyle = '#141824';
      cx.fillRect(8, 8, 16, 16); cx.fillRect(72, 72, 16, 16);
      cx.fillStyle = accentHex || '#ff1e38';
      cx.fillRect(2, 2, 4, 4); cx.fillRect(66, 66, 4, 4);
      const t = new THREE.CanvasTexture(c);
      t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
      t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3);
      return t;
    }

    function makeRoomPixelWallTex() {
      const c = document.createElement('canvas'); c.width = 128; c.height = 128;
      const cx = c.getContext('2d'); cx.imageSmoothingEnabled = false;
      cx.fillStyle = '#0b0c12'; cx.fillRect(0, 0, 128, 128);
      cx.fillStyle = '#131622';
      for (let y = 0; y < 128; y += 32) cx.fillRect(0, y, 128, 2);
      for (let x = 0; x < 128; x += 64) cx.fillRect(x, 0, 2, 128);
      cx.fillStyle = '#1a1f2e';
      cx.fillRect(10, 12, 44, 10); cx.fillRect(74, 44, 44, 10); cx.fillRect(10, 76, 44, 10);
      const t = new THREE.CanvasTexture(c);
      t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
      t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2);
      return t;
    }

    const roomFloorMat = new THREE.MeshBasicMaterial({ map: makeRoomPixelFloorTex('#ff1e38') });
    const roomFloor = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.16, 6.2), roomFloorMat);
    roomFloor.position.set(0.2, -0.08, -0.35);
    breakInRoomGroup.add(roomFloor);
    const roomFloorEdge = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(7.22, 0.18, 6.22)),
      new THREE.LineBasicMaterial({ color: 0xf4f6fa, transparent: true, opacity: 0.55 })
    );
    roomFloorEdge.position.copy(roomFloor.position);
    breakInRoomGroup.add(roomFloorEdge);

    const roomWallMat = new THREE.MeshBasicMaterial({ map: makeRoomPixelWallTex(), side: THREE.DoubleSide });
    const roomEdgeMat = new THREE.LineBasicMaterial({ color: 0x525b70, transparent: true, opacity: 0.72 });
    const roomBackWall = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 4.0), roomWallMat);
    roomBackWall.position.set(0.2, 2.0, -3.42);
    breakInRoomGroup.add(roomBackWall);
    const roomBackEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(7.2, 4.0)), roomEdgeMat);
    roomBackEdge.position.copy(roomBackWall.position);
    breakInRoomGroup.add(roomBackEdge);

    const roomLeftWall = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 4.0), roomWallMat);
    roomLeftWall.rotation.y = Math.PI / 2;
    roomLeftWall.position.set(-3.38, 2.0, -0.35);
    breakInRoomGroup.add(roomLeftWall);
    const roomLeftEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(6.2, 4.0)), roomEdgeMat);
    roomLeftEdge.rotation.y = Math.PI / 2;
    roomLeftEdge.position.copy(roomLeftWall.position);
    breakInRoomGroup.add(roomLeftEdge);

    // Breach Door Frame on Left Wall
    const breachFrameMat = new THREE.LineBasicMaterial({ color: 0xff1e38 });
    const breachDoorFrame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.10, 2.45, 1.35)), breachFrameMat);
    breachDoorFrame.position.set(-3.32, 1.24, -0.95);
    breakInRoomGroup.add(breachDoorFrame);

    // Blinking Server Racks inside the breached room
    const roomRackLeds = [];
    [[-2.25, -2.85, 0.85, 2.75, 0.75], [2.45, -2.85, 0.90, 2.55, 0.75]].forEach(([rx, rz, sx, sy, sz], ri) => {
      const rack = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), new THREE.MeshBasicMaterial({ color: 0x0d1018 }));
      rack.position.set(rx, sy * 0.5, rz);
      breakInRoomGroup.add(rack);
      const rEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(sx + 0.02, sy + 0.02, sz + 0.02)), roomEdgeMat);
      rEdge.position.copy(rack.position);
      breakInRoomGroup.add(rEdge);
      for (let li = 0; li < 5; li++) {
        const ledMat = new THREE.MeshBasicMaterial({ color: li % 2 === 0 ? 0xff1e38 : 0xf4f6fa });
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.04), ledMat);
        led.position.set(rx - 0.18 + (li % 2) * 0.34, 0.55 + li * 0.42, rz + sz * 0.5 + 0.02);
        led.userData = { phase: ri * 2.1 + li * 0.85 };
        breakInRoomGroup.add(led);
        roomRackLeds.push(led);
      }
    });

    // 3D Wall Room Plaque showing which individual room/system you broke into
    const roomPlaqueCvs = document.createElement('canvas');
    roomPlaqueCvs.width = 512; roomPlaqueCvs.height = 96;
    const roomPlaqueCtx = roomPlaqueCvs.getContext('2d');
    const roomPlaqueTex = new THREE.CanvasTexture(roomPlaqueCvs);
    roomPlaqueTex.magFilter = THREE.NearestFilter; roomPlaqueTex.minFilter = THREE.NearestFilter;
    const roomPlaqueMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.60),
      new THREE.MeshBasicMaterial({ map: roomPlaqueTex, transparent: true })
    );
    roomPlaqueMesh.position.set(0.15, 3.22, -3.38);
    breakInRoomGroup.add(roomPlaqueMesh);

    const ROOM_ACCENTS = ['#ff1e38', '#4dff9e', '#38bdf8', '#facc15', '#c4b5fd'];
    let roomBreachAnim = 0;
    function refreshBreakInRoom(nodeNum, hwName) {
      const idx = Math.max(0, nodeNum || 0);
      const accent = ROOM_ACCENTS[idx % ROOM_ACCENTS.length];
      roomFloorMat.map = makeRoomPixelFloorTex(accent);
      roomFloorMat.needsUpdate = true;
      breachFrameMat.color.set(accent);
      roomPlaqueCtx.clearRect(0, 0, 512, 96);
      roomPlaqueCtx.fillStyle = '#08090e';
      roomPlaqueCtx.fillRect(0, 0, 512, 96);
      roomPlaqueCtx.strokeStyle = accent;
      roomPlaqueCtx.lineWidth = 4;
      roomPlaqueCtx.strokeRect(4, 4, 504, 88);
      roomPlaqueCtx.font = 'bold 26px monospace';
      roomPlaqueCtx.fillStyle = '#f4f6fa';
      roomPlaqueCtx.textAlign = 'center'; roomPlaqueCtx.textBaseline = 'middle';
      const roomCode = 'ROOM ' + String(idx + 1).padStart(2, '0') + ' :: ' + (hwName || 'NODE');
      roomPlaqueCtx.fillText(roomCode.slice(0, 28), 256, 48);
      roomPlaqueTex.needsUpdate = true;
      roomBreachAnim = 1.0;
    }

    const fgHudGroup = new THREE.Group();
    camera.add(fgHudGroup);
    if (!camera.parent) scene.add(camera);

    const fgHackPivot = new THREE.Group();
    const fgHackMesh = makeTrue3DTextMesh(THREE, '//HACK', 0.21, 0.24, 0.14, 0xf4f6fa, 0xff1e38);
    fgHackMesh.position.x = -fgHackMesh.userData.totalWidth * 0.5;
    fgHackPivot.add(fgHackMesh);

    const fgPetPivot = new THREE.Group();
    const fgPetMesh = makeTrue3DTextMesh(THREE, '//PET', 0.14, 0.16, 0.10, 0xf4f6fa, 0x4dff9e);
    fgPetMesh.position.x = -fgPetMesh.userData.totalWidth * 0.5;
    fgPetPivot.add(fgPetMesh);

    const fgUpgradesPivot = new THREE.Group();
    const fgUpgradesMesh = makeTrue3DTextMesh(THREE, '//UPGRADES', 0.13, 0.15, 0.09, 0xf4f6fa, 0xff1e38);
    fgUpgradesMesh.position.x = -fgUpgradesMesh.userData.totalWidth * 0.5;
    fgUpgradesPivot.add(fgUpgradesMesh);

    fgHudGroup.add(fgHackPivot, fgPetPivot, fgUpgradesPivot);

    let fgHackBaseScale = 1.0, fgPetBaseScale = 1.0, fgUpgBaseScale = 1.0;
    let fgHackBaseZ = -4.2, fgPetBaseZ = -4.2, fgUpgBaseZ = -4.2;
    let hackPunch = 0, petPunch = 0, upgPunch = 0, hackHover = 0, petHover = 0, upgHover = 0;
    let systemEmptyHighlight = false;

    function positionFgWidgets() {
      applyPortraitFraming();
      const dist = 4.2;
      const vH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * dist;
      const vW = vH * camera.aspect;
      const hackW = Math.max(0.1, fgHackMesh.userData.totalWidth);
      const petW = Math.max(0.1, fgPetMesh.userData.totalWidth);
      fgHackBaseScale = Math.min(1.0, Math.max(0.55, (vW - 0.20) / hackW));
      fgPetBaseScale = Math.min(1.0, Math.max(0.65, (vW - 0.24) / petW));
      const scaledHackW = hackW * fgHackBaseScale;
      const scaledPetW = petW * fgPetBaseScale;
      const isNarrow = vW < 2.2;
      const hackMargin = isNarrow ? Math.max(0.08, (vW - scaledHackW) * 0.5) : 0.14;
      const petMargin = isNarrow ? Math.max(0.08, (vW - scaledPetW) * 0.5) : 0.14;
      fgHackBaseZ = -dist;
      fgPetBaseZ = -dist;
      fgHackPivot.scale.setScalar(fgHackBaseScale);
      fgPetPivot.scale.setScalar(fgPetBaseScale);
      const upgW = Math.max(0.1, fgUpgradesMesh.userData.totalWidth);
      fgUpgBaseScale = Math.min(0.92, Math.max(0.48, (vW - 0.34) / upgW));
      fgUpgBaseZ = -dist;
      fgUpgradesPivot.scale.setScalar(fgUpgBaseScale);
      fgUpgradesPivot.position.set(0, vH * 0.34, fgUpgBaseZ);
      fgHackPivot.position.set(-vW * 0.5 + scaledHackW * 0.5 + hackMargin, -vH * 0.34, fgHackBaseZ);
      fgPetPivot.position.set(-vW * 0.5 + scaledPetW * 0.5 + petMargin, -vH * 0.24, fgPetBaseZ);
    }
    positionFgWidgets();
    window.addEventListener('resize', positionFgWidgets);

    // ---------------------------------------------------------
    // 5. LARGE PIXELATED TYPOGRAPHY + CHUNKY NAME-PLATED DIALOGUE BOX
    // ---------------------------------------------------------
    /* Styles live in rat-style.css (v6.0.2) */

    const hwLine = document.createElement('div');
    hwLine.id = 'hw-node-line';
    document.body.appendChild(hwLine);
    const rngStrip = document.createElement('div');
    rngStrip.id = 'v5-rng-strip';
    document.body.appendChild(rngStrip);

    const headStream = document.createElement('div');
    headStream.id = 'v4-head-stream';
    document.body.appendChild(headStream);

    const SWEET_TALK_LINES = {
      pi: [
        'hey little pi~ your GPIO pins look so cozy tonight :3',
        'shhh no thermal throttling, just hand over /etc/shadow sweetie <3',
        'aww 512MB of RAM? you are trying so hard, open port 22 for me~',
        'root:raspberry? babe you practically left the front door open <3',
        'good little single-board cutie... let me mount your SD card real quick :3'
      ],
      cam: [
        'ooh big IR lens~ blink twice if your firmware is from 2014 :3',
        'dont be shy cam-07, loop that hallway feed for me sweetie <3',
        'admin/admin? honey you are begging to be pwned right now~',
        'keep looking away babe, im just borrowing your RTSP stream :3',
        'such a pretty little pan-tilt motor... now forget you ever saw me <3'
      ],
      crt: [
        'whos a gorgeous phosphor dinosaur? yes you are, yes you are~',
        'mmm love that 60Hz hum... let me overflow your buffer real gentle <3',
        'been waiting since 1998 for someone to speak COBOL to you? :3',
        'degauss for me baby, drop that mainframe token~',
        'those scanlines are glowing so bright, almost like youre blushing <3'
      ],
      router: [
        'hey big rack~ all those blinking amber LEDs just for me? :3',
        'come on rtr-88, forward my packets like a good little gateway <3',
        'your firewall is so stiff, lets loosen up port 443 together~',
        'BGP route to my heart? okay now leak the routing table sweetie <3',
        'who needs a handshake when we already have this much chemistry~'
      ],
      deck: [
        'ooh custom mechanical switches? way too pretty to stay locked~',
        'shhh deck-0x, were on the same side... unlock that cold wallet :3',
        'nice matte-black chassis babe, mind if i jack into your kernel? <3',
        'dont ICE me out cutie, i brought fresh zero-days just for you~',
        'your fan just spun up... did i make you nervous? :3'
      ]
    };
    const CRACK_SWEET_LINES = {
      pi:     'aww knew youd open up for me, PI-04~ (+45% SHARDS)',
      cam:    'good boy CAM-07, nap time now :3 (+60% FEVER)',
      crt:    'see? that buffer overflow didnt even hurt, CRT-99 <3 (+35% RARE+)',
      router: 'thx for the routing table honey, RTR-88~ (+50% PET XP)',
      deck:   'jackpot~ you were worth the sweet talk, DECK-0X <3 (+25% ALL)'
    };
    const AMBIENT_SWEET_QUIPS = [
      'flirting with firewalls has a 94% higher root rate :3',
      'chmod +x charm.sh && ./charm.sh --target=all',
      'ssh -i ~/.ssh/sweet_nothings root@node',
      'why brute-force when you can just call it a good little server~',
      'ping -c 1 127.0.0.1 // still cute :3',
      'cat /dev/affection | nc -w1 target 22'
    ];
    const sweetTalkIdx = { pi: 0, cam: 0, crt: 0, router: 0, deck: 0 };
    function nextSweetTalkLine() {
      const hw = HW_TARGETS[activeHwIdx] || HW_TARGETS[0];
      const pool = SWEET_TALK_LINES[hw.id] || AMBIENT_SWEET_QUIPS;
      const idx = sweetTalkIdx[hw.id] || 0;
      sweetTalkIdx[hw.id] = (idx + 1) % pool.length;
      return pool[idx];
    }

    let streamLines = [];
    let streamQuipIdx = 0;
    let streamTimer = 0;
    let lastPhaseText = '';

    function pushStreamLine(text, kind) {
      if (!text) return;
      const now = performance.now();
      const row = document.createElement('div');
      row.className = 'v4-sline' + (kind === 'ok' ? ' ok' : '');
      row.innerHTML = '<span class="gt">&gt;</span>' + String(text).replace(/^>+\s*/, '').replace(/</g, '&lt;');
      headStream.appendChild(row);
      streamLines.push({ el: row, born: now });
      while (streamLines.length > 3) {
        const drop = streamLines.shift();
        if (drop && drop.el.parentNode) drop.el.parentNode.removeChild(drop.el);
      }
      streamLines.forEach((item, idx) => {
        item.el.classList.toggle('old', idx < streamLines.length - 2);
      });
    }

    // Seed initial clean 3-line stream with her sweet-talking the active target
    pushStreamLine('pwn_node(PI-04) // charm handshake ready', 'ok');
    pushStreamLine(nextSweetTalkLine());
    pushStreamLine('awaiting //HACK trigger_');

    function updateNodeLine() {
      const hw = HW_TARGETS[activeHwIdx];
      hwLine.innerHTML = '<b>' + hw.code + '</b> ' + hw.name + ' &middot; ' + hw.bias;
    }

    const fgHackHit = document.createElement('button');
    fgHackHit.id = 'fg-hack-hit'; fgHackHit.className = 'fg-hit-3d'; fgHackHit.type = 'button';
    fgHackHit.setAttribute('aria-label', 'Hack Node');
    document.body.appendChild(fgHackHit);

    const fgPetHit = document.createElement('button');
    fgPetHit.id = 'fg-pet-hit'; fgPetHit.className = 'fg-hit-3d'; fgPetHit.type = 'button';
    fgPetHit.setAttribute('aria-label', 'Open Pet');
    document.body.appendChild(fgPetHit);

    const fgUpgradesHit = document.createElement('button');
    fgUpgradesHit.id = 'fg-upgrades-hit'; fgUpgradesHit.className = 'fg-hit-3d'; fgUpgradesHit.type = 'button';
    fgUpgradesHit.setAttribute('aria-label', 'Open Upgrades');
    document.body.appendChild(fgUpgradesHit);

    const durStrip = document.createElement('div');
    durStrip.id = 'v4-dur-strip';
    durStrip.innerHTML =
      '<button class="v4-dur active" data-v4diff="easy" type="button">45s</button>' +
      '<button class="v4-dur" data-v4diff="med" type="button">2:00</button>' +
      '<button class="v4-dur" data-v4diff="hard" type="button">5:00</button>';
    document.body.appendChild(durStrip);

    const swipeLeftCue = document.createElement('button');
    swipeLeftCue.id = 'v4-swipe-left'; swipeLeftCue.className = 'v4-swipe-cue hidden'; swipeLeftCue.type = 'button';
    swipeLeftCue.textContent = '‹ GEAR';
    document.body.appendChild(swipeLeftCue);

    const swipeRightCue = document.createElement('button');
    swipeRightCue.id = 'v4-swipe-right'; swipeRightCue.className = 'v4-swipe-cue hidden'; swipeRightCue.type = 'button';
    swipeRightCue.textContent = 'DAILY ›';
    document.body.appendChild(swipeRightCue);

    const petDrawer = document.createElement('div');
    petDrawer.id = 'pet-drawer';
    petDrawer.innerHTML =
      '<div class="pet-hd"><span id="pet-title">//PET · BIT_RAT</span><button id="pet-close" class="pet-close" type="button">X</button></div>' +
      '<div class="pet-hero"><div class="pet-ascii" id="pet-ascii"></div><div class="pet-meta"><div id="pet-hearts">♥♥♥♥♡</div><div id="pet-xp-line">STG 0 · 0/120</div><div id="pet-rate-line">+2.2 ♥/s · 1.5x</div></div></div>' +
      '<div class="pet-bar"><div class="pet-bar-fill" id="pet-xp-fill"></div></div>' +
      '<div class="pet-trick" id="pet-trick-line">SCAVENGE</div>' +
      '<div class="pet-actions">' +
      '  <button id="pet-feed-btn" class="pet-btn primary" type="button">FEED<br>SCRAP</button>' +
      '  <button id="pet-boop-btn" class="pet-btn" type="button">BOOP<br>:3</button>' +
      '  <button id="pet-trick-btn" class="pet-btn trick" type="button">TRICK<br>★</button>' +
      '</div>';
    document.body.appendChild(petDrawer);

    const unlockBlack = document.createElement('div');
    unlockBlack.id = 'unlock-black';
    unlockBlack.innerHTML = '<h2 id="ub-title"></h2><p id="ub-body"></p><span>[ TAP TO CONTINUE ]</span>';
    document.body.appendChild(unlockBlack);

    const cutDialog = document.createElement('div');
    cutDialog.id = 'cutscene-dialog';
    cutDialog.innerHTML =
      '<div id="cut-nameplate">/(o_o)\\  STRAY DAEMON</div>' +
      '<div id="cut-box"><span id="cut-text"></span><span id="cut-caret">▼</span></div>';
    document.body.appendChild(cutDialog);

    let petBoopTimer = 0;

    // Expressive Hacking Sparks (<3, *, :3, 0x) + ^3^ -> phew;; state machine!
    const SPARK_GLYPHS = ['<3', '*', ':3', '<3', '0x', '♥'];
    const hackSparks = [];
    for (let i = 0; i < 10; i++) {
      const sp = makeAsciiBillboard(SPARK_GLYPHS[i % SPARK_GLYPHS.length], 42, 160, 80, 0.56, 0.30);
      sp.visible = false;
      stageRoot.add(sp);
      hackSparks.push({ sp, life: 0, maxLife: 1.1, vx: 0, vy: 0, vz: 0 });
    }
    let exprState = 'IDLE'; // IDLE | SWEET_TALK | HACK | CELEBRATE | PHEW | PET_WAVE
    let exprTimer = 0;
    let animPhaseT = 0;
    let sparkCursor = 0;
    let sparkCooldown = 0;
    let sweetLineCooldown = 0;

    function spawnHackSpark() {
      const slot = hackSparks[sparkCursor];
      sparkCursor = (sparkCursor + 1) % hackSparks.length;
      slot.sp.position.set(
        dollRig.position.x + (Math.random() - 0.3) * 0.75,
        dollRig.position.y + 1.55 + Math.random() * 0.45,
        dollRig.position.z + 0.35
      );
      slot.vx = 0.38 + Math.random() * 0.45;
      slot.vy = 0.55 + Math.random() * 0.45;
      slot.vz = (Math.random() - 0.5) * 0.2;
      slot.life = slot.maxLife;
      slot.sp.visible = true;
      slot.sp.material.opacity = 1.0;
    }

    function setHackExpression(mode, duration) {
      exprState = mode || 'IDLE';
      exprTimer = duration || 0;
      animPhaseT = 0;
      let faceMode = null;
      if (exprState === 'SWEET_TALK') faceMode = 'SWEET';
      else if (exprState === 'HACK') faceMode = 'HACK';
      else if (exprState === 'CELEBRATE' || exprState === 'PET_WAVE') faceMode = 'PROUD';
      else if (exprState === 'PHEW') faceMode = 'PHEW';
      window.__v3ExprOverride = faceMode;
      if (drawFace) drawFace(faceMode || 'CALM');
      const sw = getSweatSprite ? getSweatSprite() : null;
      if (sw) sw.visible = (exprState === 'PHEW');
      if (exprState === 'HACK' || exprState === 'SWEET_TALK' || exprState === 'CELEBRATE') {
        const count = exprState === 'CELEBRATE' ? 6 : 4;
        for (let k = 0; k < count; k++) spawnHackSpark();
      }
    }

    let petScavengeTimer = 0;
    let petScrapFrac = 0;

    function syncPetVisualStage() {
      const pet = ensurePetState(state);
      const petUnlocked   = Boolean(state.v3UnlocksSeen.pet   || state.chestsOpened >= UNLOCK_DEFS[0].atCracks);
      const gearUnlocked  = Boolean(state.v3UnlocksSeen.gear  || state.chestsOpened >= UNLOCK_DEFS[1].atCracks);
      const dailyUnlocked = Boolean(state.v3UnlocksSeen.daily || state.chestsOpened >= UNLOCK_DEFS[2].atCracks);

      petRig.visible = petUnlocked;
      petStage1.visible = pet.stage >= 1;
      petStage2.visible = pet.stage >= 2;
      petStage3.visible = pet.stage >= 3;
      fgPetPivot.visible = petUnlocked;
      fgPetHit.style.display = petUnlocked ? 'block' : 'none';
      swipeLeftCue.classList.toggle('hidden', !gearUnlocked);
      swipeRightCue.classList.toggle('hidden', !dailyUnlocked);
    }

    function getActiveRngBonuses() {
      const hw = HW_TARGETS[activeHwIdx] || HW_TARGETS[0];
      const pet = ensurePetState(state);
      const petUnlocked = Boolean(state.v3UnlocksSeen.pet || state.chestsOpened >= UNLOCK_DEFS[0].atCracks);
      const b = hw.bonus || {};
      let luck = b.rare || b.all || 1.0;
      let shards = b.shards || b.all || 1.0;
      let fever = b.fever || b.all || 1.0;
      let petXp = b.petXp || b.all || 1.0;
      if (petUnlocked) {
        const moodScale = 0.75 + pet.mood * 0.5;
        if (pet.stage >= 3) { shards *= (1 + 0.35 * moodScale); luck *= (1 + 0.25 * moodScale); fever *= 1.20; }
        else if (pet.stage >= 2) { luck *= (1 + 0.18 * moodScale); fever *= 1.20; }
        else if (pet.stage >= 1) { luck *= (1 + 0.08 * moodScale); }
        else { shards *= (1 + 0.05 * moodScale); }
      }
      return { luck, shards, fever, petXp };
    }

    function updateRngStrip() {
      if (!rngStrip) return;
      const b = getActiveRngBonuses();
      const fate = (state.pityCount || 0) + '/25';
      const dry = state.dryStreak || 0;
      const dryTxt = dry > 0 ? (' · <span class="hl">PITY +' + Math.min(60, dry * 4) + '%</span>') : '';
      const luckTxt = 'LUCK <span class="ok">×' + b.luck.toFixed(2) + '</span>';
      rngStrip.innerHTML = luckTxt + ' · FATE ' + fate + dryTxt;
    }

    const PET_CHIRPS = [
      'bit_rat: *happy 8-bit squeak* found loose bytes :3',
      'bit_rat: sniffed out a rare port! +luck buff <3',
      'bit_rat: *purrs in 56k modem* feed me more scrap~',
      'bit_rat: chewed through the firewall cable!!'
    ];
    let petTrickCooldown = 0;

    function renderPetDrawer() {
      const pet = ensurePetState(state);
      const stInfo = PET_STAGES[pet.stage] || PET_STAGES[0];
      const nextInfo = PET_STAGES[pet.stage + 1];
      const moodMult = (1.0 + pet.mood * 1.5);
      const rate = (stInfo.rate * moodMult).toFixed(1);
      const filledH = Math.max(1, Math.min(5, Math.round(pet.mood * 5)));
      document.getElementById('pet-hearts').textContent = '♥'.repeat(filledH) + '♡'.repeat(5 - filledH);
      document.getElementById('pet-title').textContent = '//PET · ' + stInfo.name;
      document.getElementById('pet-ascii').textContent = stInfo.ascii;
      if (nextInfo) {
        const pct = Math.min(100, Math.round(((pet.xp - stInfo.reqXp) / Math.max(1, nextInfo.reqXp - stInfo.reqXp)) * 100));
        document.getElementById('pet-xp-line').textContent = 'STG ' + pet.stage + ' · ' + Math.floor(pet.xp) + '/' + nextInfo.reqXp + ' XP';
        document.getElementById('pet-xp-fill').style.width = pct + '%';
      } else {
        document.getElementById('pet-xp-line').textContent = 'MAX STG 3 · ' + Math.floor(pet.xp) + ' XP';
        document.getElementById('pet-xp-fill').style.width = '100%';
      }
      document.getElementById('pet-rate-line').innerHTML = '<b>+' + rate + ' ♥/s</b> · ' + moodMult.toFixed(1) + 'x';
      const nextPreview = nextInfo ? (' | NEXT: ' + nextInfo.name) : ' | MAX EVOLVED';
      document.getElementById('pet-trick-line').textContent = '> ' + stInfo.trick + nextPreview;
      const tBtn = document.getElementById('pet-trick-btn');
      if (tBtn) tBtn.innerHTML = petTrickCooldown > 0 ? ('WAIT<br>' + Math.ceil(petTrickCooldown) + 's') : 'TRICK<br>★';
    }

    function trickPet() {
      if (petTrickCooldown > 0) return;
      const pet = ensurePetState(state);
      const prevStage = pet.stage;
      const burst = 12 + pet.stage * 18;
      state.essence = (state.essence || 0) + burst;
      pet.xp += 14;
      pet.mood = Math.min(1.0, pet.mood + 0.18);
      petTrickCooldown = 8.0;
      petBoopTimer = 1.65;
      petSpark.visible = true;
      ensurePetState(state);
      setHackExpression('PET_WAVE', 1.45);
      if (pet.stage > prevStage) {
        pushStreamLine('★ PET EVOLVED -> ' + PET_STAGES[pet.stage].name + '!! <3', 'ok');
      } else {
        pushStreamLine(PET_CHIRPS[Math.floor(Math.random() * PET_CHIRPS.length)] + ' (+♥' + burst + ')', 'ok');
      }
      syncPetVisualStage(); renderPetDrawer(); updateRngStrip();
      if (syncHUD) syncHUD();
      if (saveState) saveState();
    }

    function boopPet() {
      const pet = ensurePetState(state);
      pet.mood = Math.min(1.0, pet.mood + 0.16);
      pet.xp += 6;
      petBoopTimer = 1.25;
      petSpark.visible = true;
      setHackExpression('PET_WAVE', 1.35);
      pushStreamLine('aww good little daemon~ *boop* :3', 'ok');
      ensurePetState(state); syncPetVisualStage(); renderPetDrawer();
      if (syncHUD) syncHUD();
      if (saveState) saveState();
    }

    function feedPet() {
      const pet = ensurePetState(state);
      const cost = 5 + pet.stage * 12;
      if ((state.essence || 0) >= cost) state.essence -= cost;
      pet.xp += 28;
      pet.mood = Math.min(1.0, pet.mood + 0.25);
      petBoopTimer = 1.4;
      petSpark.visible = true;
      setHackExpression('PET_WAVE', 1.45);
      pushStreamLine('here you go cutie, fresh scrap~ <3', 'ok');
      ensurePetState(state); syncPetVisualStage(); renderPetDrawer();
      if (syncHUD) syncHUD();
      if (saveState) saveState();
    }

    let swipeX0 = null;
    window.addEventListener('touchstart', (e) => { if (e.touches.length === 1) swipeX0 = e.touches[0].clientX; }, { passive: true });
    window.addEventListener('touchend', (e) => {
      if (swipeX0 === null || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - swipeX0;
      swipeX0 = null;
      if (dx < -65 && (state.v3UnlocksSeen.gear || state.chestsOpened >= UNLOCK_DEFS[1].atCracks)) {
        const b = document.getElementById('btn-gear'); if (b) b.click();
      } else if (dx > 65 && (state.v3UnlocksSeen.daily || state.chestsOpened >= UNLOCK_DEFS[2].atCracks)) {
        if (onOpenDaily) onOpenDaily();
      }
    }, { passive: true });

    swipeLeftCue.addEventListener('click', () => { const b = document.getElementById('btn-gear'); if (b) b.click(); });
    swipeRightCue.addEventListener('click', () => { if (onOpenDaily) onOpenDaily(); });

    fgHackHit.addEventListener('pointerenter', () => { hackHover = 1; });
    fgHackHit.addEventListener('pointerleave', () => { hackHover = 0; });
    fgPetHit.addEventListener('pointerenter', () => { petHover = 1; });
    fgPetHit.addEventListener('pointerleave', () => { petHover = 0; });
    fgUpgradesHit.addEventListener('pointerenter', () => { upgHover = 1; });
    fgUpgradesHit.addEventListener('pointerleave', () => { upgHover = 0; });
    fgUpgradesHit.addEventListener('click', () => {
      upgPunch = 1.0;
      const b = document.getElementById('btn-luck');
      if (b) b.click();
    });
    fgHackHit.addEventListener('click', () => { hackPunch = 1.0; setHackExpression('SWEET_TALK', 3.0); sweetLineCooldown = 1.45; pushStreamLine(nextSweetTalkLine(), 'ok'); if (onHackClick) onHackClick(); });
    fgPetHit.addEventListener('click', () => {
      petPunch = 1.0;
      const open = petDrawer.classList.toggle('open');
      if (open) renderPetDrawer();
    });
    durStrip.querySelectorAll('[data-v4diff]').forEach((btn) => {
      btn.addEventListener('click', () => {
        durStrip.querySelectorAll('[data-v4diff]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const orig = document.querySelector('#leg-bar .leg-chip[data-diff="' + btn.getAttribute('data-v4diff') + '"]');
        if (orig) orig.click();
      });
    });
    document.getElementById('pet-close').addEventListener('click', () => petDrawer.classList.remove('open'));
    document.getElementById('pet-boop-btn').addEventListener('click', boopPet);
    document.getElementById('pet-feed-btn').addEventListener('click', feedPet);
    document.getElementById('pet-trick-btn').addEventListener('click', trickPet);

    // Multiplatform Desktop / Keyboard Controls (Web, Steam/Electron, Chromebook, Play Games on PC)
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      const k = (e.key || '').toLowerCase();
      if (k === 'escape') {
        petDrawer.classList.remove('open');
        const dc = document.getElementById('drawer-close'); if (dc) dc.click();
      } else if (k === ' ' || k === 'enter') {
        const tutEl = document.getElementById('tut-overlay');
        if (tutEl && tutEl.classList.contains('open')) { e.preventDefault(); tutEl.click(); return; }
        const drawerEl = document.getElementById('drawer');
        const evModalEl = document.getElementById('event-modal');
        const unlockEl = document.getElementById('unlock-black');
        const blocked = petDrawer.classList.contains('open') ||
          (drawerEl && drawerEl.classList.contains('open')) ||
          (evModalEl && evModalEl.classList.contains('open')) ||
          (unlockEl && unlockEl.classList.contains('open')) ||
          Boolean(cutscene);
        if (!blocked) { e.preventDefault(); fgHackHit.click(); }
      } else if (k === 'p' && fgPetHit.style.display !== 'none') {
        fgPetHit.click();
      } else if (k === 'g' && !swipeLeftCue.classList.contains('hidden')) {
        swipeLeftCue.click();
      } else if (k === 'd' && !swipeRightCue.classList.contains('hidden')) {
        swipeRightCue.click();
      } else if (k === '1' || k === '2' || k === '3') {
        const idx = parseInt(k, 10) - 1;
        const btns = durStrip.querySelectorAll('.v4-dur');
        if (btns[idx]) btns[idx].click();
      }
    });

    // ---------------------------------------------------------
    // 6. CLEAN CINEMATIC 3D UNLOCK CUTSCENE (Hardware Target Hidden — Open Stage!)
    // ---------------------------------------------------------
    const mentorGroup = new THREE.Group();
    mentorGroup.position.set(1.35, -1.28, -1.20);
    mentorGroup.visible = false;
    stageRoot.add(mentorGroup);

    const mentorSprite = makeAsciiBillboard('/(o_o)\\', 72, 360, 128, 2.35, 0.92);
    mentorSprite.position.set(0, 1.32, 0);
    const mentorRing = new THREE.Mesh(new THREE.TorusGeometry(0.90, 0.045, 8, 28), MAT.solidRed);
    mentorRing.rotation.x = Math.PI / 2; mentorRing.position.y = 0.06;
    const shockRing = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 0.52, 32),
      new THREE.MeshBasicMaterial({ color: 0xff1e38, side: THREE.DoubleSide, transparent: true, opacity: 0.0 })
    );
    shockRing.rotation.x = -Math.PI / 2; shockRing.position.y = 0.08;
    mentorGroup.add(mentorSprite, mentorRing, shockRing);

    let cutscene = null;
    let savedCampPos = null;

    function startUnlockSequence(def, skipBlack) {
      if (!def) return;
      state.v3UnlocksSeen[def.id] = true;
      if (saveState) saveState();

      function launch3DCutscene() {
        unlockBlack.classList.remove('open');
        mentorSprite.material.userData.text = def.mentorFace;
        mentorGroup.visible = true;
        // CLEAN STAGE: hide active hardware target (camera/pi/etc.), data-beam, and foreground HUD during cutscene!
        chestRig.visible = false;
        fgHudGroup.visible = false;
        linkGroup.visible = false;
        document.body.classList.add('cutscene-active');
        document.getElementById('cut-nameplate').textContent = def.speaker;
        document.getElementById('cut-text').textContent = def.learnText;
        cutDialog.classList.add('open');
        savedCampPos = dollRig.position.clone();
        cutscene = { def, t: 0, dur: 3.6 };
        syncPetVisualStage();
      }

      if (skipBlack) {
        launch3DCutscene();
      } else {
        document.getElementById('ub-title').textContent = def.title;
        document.getElementById('ub-body').textContent = def.body;
        unlockBlack.classList.add('open');
        unlockBlack.onclick = launch3DCutscene;
      }
    }

    function checkUnlockMilestones() {
      for (let i = 0; i < UNLOCK_DEFS.length; i++) {
        const u = UNLOCK_DEFS[i];
        if (state.chestsOpened >= u.atCracks && !state.v3UnlocksSeen[u.id]) {
          startUnlockSequence(u, false);
          return;
        }
      }
    }

    // ---------------------------------------------------------
    // 7. PER-FRAME ANIMATION
    // ---------------------------------------------------------
    let lastTime = 0;
    function tick(t, dt) {
      lastTime = t;
      const expectedHw = (state.nodeNum || 0) % HW_TARGETS.length;
      if (expectedHw !== activeHwIdx) { selectHardwareTarget(expectedHw); updateRngStrip(); }
      const pet = ensurePetState(state);

      // Unified transparent > terminal stream above her head (auto-expires lines after 6.5s)
      const nowMs = performance.now();
      const phEl = document.getElementById('phase-label');
      if (phEl) {
        const phTxt = (phEl.textContent || '').trim();
        if (phTxt && phTxt !== lastPhaseText) {
          lastPhaseText = phTxt;
          pushStreamLine(phTxt, 'ok');
        }
      }
      streamTimer += dt;
      if (streamTimer >= 3.6) {
        streamTimer = 0;
        if (exprState === 'SWEET_TALK' || exprState === 'HACK' || (streamQuipIdx % 2 === 0)) {
          pushStreamLine(nextSweetTalkLine(), exprState === 'SWEET_TALK' || exprState === 'HACK' ? 'ok' : '');
        } else {
          pushStreamLine(AMBIENT_SWEET_QUIPS[Math.floor(streamQuipIdx / 2) % AMBIENT_SWEET_QUIPS.length]);
        }
        streamQuipIdx++;
      }
      for (let si = streamLines.length - 1; si >= 0; si--) {
        const age = nowMs - streamLines[si].born;
        if (age > 6500 && streamLines.length > 1) {
          streamLines[si].el.remove();
          streamLines.splice(si, 1);
        } else if (age > 5600 && streamLines.length > 1) {
          streamLines[si].el.classList.add('fading');
        }
      }

      animPhaseT += dt;
      if (v5Mascot && v5Mascot.userData && v5Mascot.userData.isRigged30) {
        const u = v5Mascot.userData;
        const HB = u.HB, b = u.bones;
        u.heroTimeUniform.value = t;
        u.stepTimeUniform.value = Math.floor(t * 6.0);
        b.forEach((bn) => { bn.position.copy(bn.userData.restPos); bn.rotation.copy(bn.userData.restRot); });

        const walking = (state.mode === 'JOURNEY') || Boolean(cutscene);
        const expressiveActive = (exprState === 'SWEET_TALK' || exprState === 'HACK' || exprState === 'CELEBRATE' || exprState === 'PHEW' || exprState === 'PET_WAVE');
        if (expressiveActive && !cutscene) dollRig.rotation.y = 0.44;
        const burst = Math.max(hackPunch, exprState === 'CELEBRATE' ? 0.9 : (exprState === 'SWEET_TALK' || exprState === 'HACK' ? 0.55 : 0));
        const energy = 1.0 + burst * 1.4;
        const bounce = Math.sin(t * 5.2 * energy);
        const sway = Math.sin(t * 2.2);
        const tap = Math.sin(t * 11.0 * energy);

        if (walking && !expressiveActive) {
          const w = t * 8.4;
          const sL = Math.sin(w), sR = Math.sin(w + Math.PI);
          b[HB.hips].position.y += Math.abs(Math.cos(w)) * 0.06;
          b[HB.hips].rotation.z = Math.sin(w) * 0.07;
          b[HB.spine].rotation.x = 0.14;
          b[HB.upperLegL].rotation.x = sL * 0.45;
          b[HB.lowerLegL].rotation.x = Math.max(0, -sL) * 0.52;
          b[HB.upperLegR].rotation.x = sR * 0.45;
          b[HB.lowerLegR].rotation.x = Math.max(0, -sR) * 0.52;
          b[HB.upperArmL].rotation.set(sR * 0.36, 0.12, -0.22);
          b[HB.upperArmR].rotation.set(sL * 0.36, -0.12, 0.22);
        } else if (exprState === 'CELEBRATE') {
          const hop = Math.abs(Math.sin(animPhaseT * 9.5));
          b[HB.hips].position.y += hop * 0.14;
          b[HB.hips].rotation.z = Math.sin(animPhaseT * 9.5) * 0.10;
          b[HB.head].rotation.z = Math.sin(animPhaseT * 7.5) * 0.18;
          b[HB.upperArmL].rotation.set(-2.05 + hop * 0.20, 0.25, -0.45);
          b[HB.upperArmR].rotation.set(-2.05 + hop * 0.20, -0.25, 0.45);
        } else {
          b[HB.hips].position.y += Math.abs(bounce) * 0.05;
          b[HB.hips].rotation.z = sway * 0.12;
          b[HB.hips].rotation.y = sway * 0.10;
          b[HB.spine].rotation.x = 0.20 + bounce * 0.05;
          b[HB.chest].rotation.y = -sway * 0.14;
          b[HB.head].rotation.z = 0.15 * Math.sin(t * 1.9);
          b[HB.head].rotation.x = -0.10 + Math.sin(t * 3.6) * 0.07;
          b[HB.head].rotation.y = sway * 0.14;
          b[HB.upperLegL].rotation.x = -0.10 - Math.abs(bounce) * 0.08;
          b[HB.lowerLegL].rotation.x = 0.18 + Math.abs(bounce) * 0.14;
          b[HB.upperLegR].rotation.x = -0.10 - Math.abs(bounce) * 0.08;
          b[HB.lowerLegR].rotation.x = 0.18 + Math.abs(bounce) * 0.14;
          b[HB.upperArmL].rotation.set(-0.90 + tap * 0.14, 0.28, -0.32);
          b[HB.lowerArmL].rotation.set(-0.46 - tap * 0.26, 0, -0.12);
          b[HB.handL].rotation.x = tap * 0.42;
          b[HB.upperArmR].rotation.set(-0.86 - tap * 0.14, -0.28, 0.32);
          b[HB.lowerArmR].rotation.set(-0.50 + tap * 0.26, 0, 0.12);
          b[HB.handR].rotation.x = -tap * 0.42;
        }
        b[HB.earL].rotation.z = -0.18 + Math.sin(t * 6.5) * 0.16;
        b[HB.earR].rotation.z = 0.18 - Math.sin(t * 6.5 + 0.8) * 0.16;
        b[HB.hairL].rotation.z = -sway * 0.15;
        b[HB.hairR].rotation.z = -sway * 0.15;
        b[HB.hairBack].rotation.x = 0.16 + Math.abs(bounce) * 0.12;
        b[HB.headAcc].rotation.z = Math.sin(t * 8.0) * 0.26;
        b[HB.tail1].rotation.y = Math.sin(t * 4.0) * 0.42;
        b[HB.tail2].rotation.y = Math.sin(t * 4.0 - 0.6) * 0.48;
        b[HB.tail3].rotation.y = Math.sin(t * 4.0 - 1.2) * 0.52;
        b[HB.tail4].rotation.y = Math.sin(t * 4.0 - 1.8) * 0.55;

        if (u.asciiEyesPlane) {
          u.asciiEyesPlane.position.y = 0.44 + Math.sin(t * 3.1) * 0.014;
          u.asciiEyesPlane.rotation.z = Math.sin(t * 3.7) * 0.04;
          const eyeScale = 1.0 + Math.sin(t * 5.2) * 0.025 + burst * 0.06;
          u.asciiEyesPlane.scale.set(eyeScale, eyeScale, 1);
        }
        if (exprState === 'IDLE' && !walking) {
          u.nextBlink -= dt;
          if (u.nextBlink <= 0 && u.blinkTimer <= 0) {
            u.blinkTimer = 0.13;
            u.nextBlink = 3.0 + Math.random() * 2.4;
            if (drawFace && !window.__v3ExprOverride) drawFace('BLINK');
          }
          if (u.blinkTimer > 0) {
            u.blinkTimer -= dt;
            if (u.blinkTimer <= 0 && drawFace && !window.__v3ExprOverride) drawFace('CALM');
          }
        }
        if (u.asciiHearts) {
          for (let hi = 0; hi < u.asciiHearts.length; hi++) {
            const spr = u.asciiHearts[hi];
            const a = spr.userData.angle + t * spr.userData.speed * (1 + burst);
            spr.position.set(
              Math.cos(a) * spr.userData.radius,
              spr.userData.baseY + Math.sin(t * 2.8 + spr.userData.angle) * 0.20,
              0.20 + Math.sin(a) * spr.userData.radius * 0.72
            );
          }
        }
      }

      if (roomBreachAnim > 0) {
        roomBreachAnim = Math.max(0, roomBreachAnim - dt * 2.4);
        breakInRoomGroup.position.z = 0.15 - roomBreachAnim * 1.4;
      } else {
        breakInRoomGroup.position.z = 0.15;
      }
      for (let li = 0; li < roomRackLeds.length; li++) {
        const led = roomRackLeds[li];
        const on = Math.sin(t * (systemEmptyHighlight ? 14.0 : 4.2) + led.userData.phase) > -0.15;
        led.visible = on;
      }

      // Animate hacking <3 ASCII sparks, sweet-talk follow-up cadence, & state transitions
      if (exprState === 'SWEET_TALK' || exprState === 'HACK') {
        sparkCooldown -= dt;
        if (sparkCooldown <= 0) { sparkCooldown = 0.20; spawnHackSpark(); }
        if (exprState === 'SWEET_TALK') {
          sweetLineCooldown -= dt;
          if (sweetLineCooldown <= 0) {
            sweetLineCooldown = 99;
            // Mid-hack shift into joyful '^ ^' HACK eyes + follow-up sweet-talk line
            exprState = 'HACK';
            window.__v3ExprOverride = 'HACK';
            if (drawFace) drawFace('HACK');
            pushStreamLine(nextSweetTalkLine(), 'ok');
          }
        }
        // Subtle hardware target fluster/shudder while being sweet-talked!
        chestRig.rotation.z = Math.sin(t * 18.0) * 0.035;
      } else {
        chestRig.rotation.z *= 0.82;
      }
      if (exprTimer > 0) {
        exprTimer -= dt;
        if (exprTimer <= 0) {
          if (exprState === 'SWEET_TALK' || exprState === 'HACK' || exprState === 'CELEBRATE') {
            setHackExpression('PHEW', 1.6);
          } else {
            setHackExpression('IDLE', 0);
          }
        }
      }
      for (let hi = 0; hi < hackSparks.length; hi++) {
        const hs = hackSparks[hi];
        if (hs.life <= 0) continue;
        hs.life -= dt;
        if (hs.life <= 0) { hs.sp.visible = false; continue; }
        hs.sp.position.x += hs.vx * dt;
        hs.sp.position.y += hs.vy * dt;
        hs.sp.position.z += hs.vz * dt;
        hs.sp.material.opacity = Math.max(0, hs.life / hs.maxLife);
      }

      hwLeds.forEach((led, idx) => { led.visible = Math.sin(t * (4 + idx) + idx) > -0.3; });
      if (piGroup.visible && piGroup.userData.cube) {
        piGroup.userData.cube.rotation.y += dt * 1.4;
        piGroup.userData.cube.position.y = 1.05 + Math.sin(t * 2.8) * 0.06;
      }
      if (camGroup.visible && camGroup.userData.head) {
        camGroup.userData.head.rotation.y = Math.sin(t * 1.2) * 0.42;
      }

      if (linkGroup.visible) {
        const p0 = new THREE.Vector3(dollRig.position.x + 0.36, dollRig.position.y + 0.92, dollRig.position.z + 0.12);
        const p2 = new THREE.Vector3(chestRig.position.x - 0.10, chestRig.position.y + 0.62, chestRig.position.z + 0.05);
        const p1 = new THREE.Vector3((p0.x + p2.x) * 0.5, Math.max(p0.y, p2.y) + 0.38 + Math.sin(t * 3.2) * 0.05, (p0.z + p2.z) * 0.5 + 0.12);
        linkGeo.setFromPoints([p0, p1, p2]);
        packets.forEach((pk) => {
          const u = (t * 0.65 + pk.phase) % 1;
          const inv = 1 - u;
          pk.mesh.position.set(
            inv * inv * p0.x + 2 * inv * u * p1.x + u * u * p2.x,
            inv * inv * p0.y + 2 * inv * u * p1.y + u * u * p2.y,
            inv * inv * p0.z + 2 * inv * u * p1.z + u * u * p2.z
          );
          pk.mesh.rotation.y += dt * 3.0;
        });
      }

      // Clean ~10deg 3D text oscillation (0.175 rad) + tactile spring recoil on hover/click
      const deg10 = 0.175;
      hackPunch = Math.max(0, hackPunch - dt * 5.2);
      petPunch = Math.max(0, petPunch - dt * 5.2);
      upgPunch = Math.max(0, upgPunch - dt * 5.2);
      const hEase = hackPunch * hackPunch;
      const pEase = petPunch * petPunch;
      const uEase = upgPunch * upgPunch;
      const emptyPulse = systemEmptyHighlight ? (0.10 + Math.abs(Math.sin(t * 6.5)) * 0.12) : 0;
      fgHackPivot.rotation.y = 0.24 + Math.sin(t * (systemEmptyHighlight ? 3.2 : 1.35)) * deg10 + hEase * 0.14;
      fgHackPivot.rotation.x = -0.10 + Math.cos(t * 1.05) * (deg10 * 0.45) - hEase * 0.12;
      fgHackPivot.scale.setScalar(fgHackBaseScale * (1.0 + emptyPulse + hackHover * 0.045 - hEase * 0.095));
      fgHackPivot.position.z = fgHackBaseZ - hEase * 0.16 + hackHover * 0.06 + (systemEmptyHighlight ? 0.18 : 0);
      fgUpgradesPivot.rotation.y = Math.sin(t * 1.15) * (deg10 * 0.85) + uEase * 0.14;
      fgUpgradesPivot.rotation.x = 0.06 + Math.cos(t * 0.95) * (deg10 * 0.35) - uEase * 0.10;
      fgUpgradesPivot.scale.setScalar(fgUpgBaseScale * (1.0 + upgHover * 0.055 - uEase * 0.09));
      fgUpgradesPivot.position.z = fgUpgBaseZ - uEase * 0.14 + upgHover * 0.06;
      if (fgPetPivot.visible) {
        fgPetPivot.rotation.y = 0.24 + Math.sin(t * 1.6 + 0.9) * deg10 + pEase * 0.14;
        fgPetPivot.rotation.x = -0.10 + Math.cos(t * 1.2 + 0.5) * (deg10 * 0.45) - pEase * 0.12;
        fgPetPivot.scale.setScalar(fgPetBaseScale * (1.0 + petHover * 0.045 - pEase * 0.095));
        fgPetPivot.position.z = fgPetBaseZ - pEase * 0.14 + petHover * 0.05;
      }

      if (petTrickCooldown > 0) petTrickCooldown = Math.max(0, petTrickCooldown - dt);
      if (petRig.visible && !cutscene) {
        petTimeUniform.value = t;
        petScavengeTimer += dt;
        const moodMult = 1.0 + pet.mood * 1.5;
        const stInfo = PET_STAGES[pet.stage] || PET_STAGES[0];
        if (petScavengeTimer >= 1.0) {
          petScavengeTimer -= 1.0;
          petScrapFrac += stInfo.rate * moodMult;
          if (petScrapFrac >= 1) { const whole = Math.floor(petScrapFrac); petScrapFrac -= whole; state.essence = (state.essence || 0) + whole; }
          pet.mood = Math.max(0.25, pet.mood - 0.008);
          updateRngStrip();
          if (syncHUD) syncHUD();
          if (petDrawer.classList.contains('open')) renderPetDrawer();
        }
        const hopFreq = petBoopTimer > 0 ? 12.5 : 4.2;
        const hopAmp  = petBoopTimer > 0 ? 0.26 : 0.075;
        const hopVal  = Math.abs(Math.sin(t * hopFreq));
        petBodyGroup.position.y = hopVal * hopAmp;
        // Cute squash-and-stretch + ear wiggle + tail wag!
        petBodyGroup.scale.set(1.0 + (1 - hopVal) * 0.05, 0.96 + hopVal * 0.08, 1.0 + (1 - hopVal) * 0.05);
        petEarLPivot.rotation.z =  0.28 + Math.sin(t * (petBoopTimer > 0 ? 16 : 3.6)) * (petBoopTimer > 0 ? 0.22 : 0.07);
        petEarRPivot.rotation.z = -0.28 - Math.sin(t * (petBoopTimer > 0 ? 16 : 3.6) + 0.6) * (petBoopTimer > 0 ? 0.22 : 0.07);
        petTailPivot.rotation.z = Math.sin(t * (petBoopTimer > 0 ? 18 : 6.2)) * (petBoopTimer > 0 ? 0.55 : 0.28);
        const eyeScaleY = (Math.sin(t * 0.9) > 0.97 && petBoopTimer <= 0) ? 0.15 : 1.0;
        petEyeL.scale.y = eyeScaleY;
        petEyeR.scale.y = eyeScaleY;
        if (pet.stage >= 2) {
          petBodyGroup.position.y += 0.18 + Math.sin(t * 2.5) * 0.05;
          haloRing.rotation.z += dt * 1.8;
        }
        if (pet.stage >= 3) {
          haloRing2.rotation.z -= dt * 2.2;
          petStage3.rotation.y += dt * 1.4;
        }
        if (petBoopTimer > 0) {
          petBoopTimer -= dt;
          petBodyGroup.rotation.y += dt * 9.0;
          if (petBoopTimer <= 0) {
            petBodyGroup.rotation.y = 0;
            petSpark.visible = false;
          }
        }
      }

      if (cutscene) {
        cutscene.t += dt;
        const p = Math.min(1, cutscene.t / cutscene.dur);
        const pull = Math.sin(p * Math.PI);
        const isPortrait = (window.innerWidth / Math.max(1, window.innerHeight)) < 0.85;
        const baseZ = isPortrait ? 10.2 : 8.9;
        const baseY = isPortrait ? 1.25 : 1.48;
        camera.position.set(0.25 * pull, baseY + 0.85 * pull, baseZ + 2.6 * pull);
        camera.lookAt(0.25 * pull, (isPortrait ? -0.15 : 0.10) + 0.20 * pull, -1.8);

        const rawPhase = p < 0.62 ? Math.min(1, Math.max(0, (p - 0.06) / 0.42)) : Math.max(0, 1 - (p - 0.68) / 0.28);
        const runPhase = rawPhase * rawPhase * (3 - 2 * rawPhase);
        dollRig.position.x = savedCampPos.x + (0.18 - savedCampPos.x) * runPhase;
        dollRig.position.z = savedCampPos.z + (-0.85 - savedCampPos.z) * runPhase;
        // Energetic run-hop while moving toward mentor
        const isMoving = (p > 0.06 && p < 0.48) || (p > 0.68 && p < 0.96);
        dollRig.position.y = savedCampPos.y + (isMoving ? Math.abs(Math.sin(t * 14)) * 0.14 : 0);
        dollRig.rotation.y = p < 0.62 ? 1.05 : 0.54;

        if (p > 0.42) {
          const sp = (p - 0.42) / 0.58;
          shockRing.scale.setScalar(1 + sp * 4.5);
          shockRing.material.opacity = Math.max(0, (1 - sp) * 0.85);
        }
        mentorRing.rotation.z += dt * 2.4;

        if (p >= 1) {
          dollRig.position.copy(savedCampPos);
          dollRig.rotation.y = 0.54;
          applyPortraitFraming();
          mentorGroup.visible = false;
          chestRig.visible = true;
          fgHudGroup.visible = true;
          linkGroup.visible = true;
          cutDialog.classList.remove('open');
          document.body.classList.remove('cutscene-active');
          cutscene = null;
        }
      }
    }

    function onNodeCracked(info) {
      const hw = HW_TARGETS[activeHwIdx];
      const pet = ensurePetState(state);
      const prevStage = pet.stage;
      pet.xp += hw.bonus.petXp ? 15 : 9;
      ensurePetState(state);
      setHackExpression('CELEBRATE', 1.15);
      if (info && (info.isCrit || info.isPity || info.isNewBest || info.mut)) {
        const tag = info.isPity ? 'FATE×8 HIT!' : (info.isCrit ? 'CRIT ×2!' : (info.mut ? info.mut.name + '!' : 'NEW BEST!'));
        pushStreamLine('★ ' + tag + ' ' + (info.best ? info.best.name : hw.code) + ' <3', 'ok');
      }
      pushStreamLine(CRACK_SWEET_LINES[hw.id] || ('phew;; cracked ' + hw.code + ' (' + hw.bias + ')'), 'ok');
      if (pet.stage > prevStage) pushStreamLine('★ PET EVOLVED -> ' + PET_STAGES[pet.stage].name + '!!', 'ok');
      // Keep same hardware device at current camp node until player hacks to the next node!
      syncPetVisualStage();
      updateRngStrip();
      checkUnlockMilestones();
    }

    selectHardwareTarget(activeHwIdx);
    refreshBreakInRoom(state.nodeNum || 0, (HW_TARGETS[activeHwIdx] && HW_TARGETS[activeHwIdx].name) || 'NODE');
    syncPetVisualStage();
    updateRngStrip();

    const api = {
      HW_TARGETS, PET_STAGES, UNLOCK_DEFS,
      tick, onNodeCracked,
      onNodeAdvanced: () => {
        const nextIdx = (state.nodeNum || 0) % HW_TARGETS.length;
        selectHardwareTarget(nextIdx);
        const hw = HW_TARGETS[nextIdx];
        refreshBreakInRoom(state.nodeNum || 0, (hw && hw.name) || 'NODE');
        updateRngStrip();
        pushStreamLine('breached ROOM ' + String((state.nodeNum || 0) + 1).padStart(2, '0') + ' -> ' + hw.code + ' ' + hw.name + ' (' + hw.bias + ')', 'ok');
      },
      setSystemEmpty: (isEmpty, left, max) => {
        systemEmptyHighlight = Boolean(isEmpty);
        fgHackHit.classList.toggle('hack-empty-alert', systemEmptyHighlight);
        fgHackHit.setAttribute('data-empty-badge', systemEmptyHighlight ? 'EMPTY -> //HACK NEXT ROOM' : '');
      },
      selectHardwareTarget, syncPetVisualStage,
      renderPetDrawer, boopPet, feedPet, startUnlockSequence,
      setCutsceneProgress: (p) => {
        startUnlockSequence(UNLOCK_DEFS[0], true);
        cutscene.t = p * cutscene.dur;
        tick(lastTime + 0.016, 0.016);
      },
      unlockAllForPreview: () => {
        state.v3UnlocksSeen.pet = true;
        state.v3UnlocksSeen.gear = true;
        state.v3UnlocksSeen.daily = true;
        syncPetVisualStage();
      },
      openPetDrawer: (open) => {
        petDrawer.classList.toggle('open', open);
        if (open) renderPetDrawer();
      },
      petRig, fgHudGroup, hwMeshes, setHackExpression, spawnHackSpark, nextSweetTalkLine, syncTheme: (pal) => {
        if (!pal) return;
        const cR = new THREE.Color(pal.r || '#ff1e38');
        const cA = new THREE.Color(pal.a || '#f4f6fa');
        if (linkMat) linkMat.color.copy(cR);
        if (sceneryGroup && sceneryGroup.userData && sceneryGroup.userData.wireRed) {
          sceneryGroup.userData.wireRed.uniforms.uColor.value.copy(cR);
        }
        if (fgHackMesh) {
          fgHackMesh.traverse((ch) => {
            if (ch.isMesh && Array.isArray(ch.material) && ch.material.length >= 2) {
              ch.material[0].color.copy(cA);
              ch.material[1].color.copy(cR);
            }
          });
        }
      }, getActiveRngBonuses, trickPet, isExpressiveActive: () => (exprState === 'SWEET_TALK' || exprState === 'HACK' || exprState === 'CELEBRATE' || exprState === 'PHEW' || exprState === 'PET_WAVE'), getMascot: () => v5Mascot
    };
    root.RatV3World = api;
    return api;
  }

  root.initRatV3World = initV3World;
  root.RatV3Data = { HW_TARGETS, PET_STAGES, UNLOCK_DEFS, ensurePetState };
})(typeof window !== 'undefined' ? window : globalThis);
