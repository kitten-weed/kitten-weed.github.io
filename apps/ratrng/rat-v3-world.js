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
    { stage: 0, name: 'BIT_RAT',         ascii: '/\\_/\\\n( o.o )',    reqXp: 0,    rate: 1.2,  trick: 'SCAVENGE: passive +♥/s & scrap finds' },
    { stage: 1, name: 'VISOR_RAT',       ascii: '/\\_/\\\n[ === ]',    reqXp: 120,  rate: 2.4,  trick: 'SNIFF: +8% luck · +1 scrap per chest' },
    { stage: 2, name: 'ORBIT_DAEMON',    ascii: 'o /\\_/\\ o\n  [=^=]', reqXp: 380,  rate: 4.5, trick: 'ZAP: +18% luck · +20% fever' },
    { stage: 3, name: 'KERNEL_FAMILIAR', ascii: '* /\\_/\\ *\n <[@@@]>', reqXp: 900,  rate: 8.0, trick: 'OVERCLOCK PURR: +25% luck · +35% yields' },
    { stage: 4, name: 'VOID_FAMILIAR',   ascii: '✦ ^..^ ✦\n<[◈◈◈]>',       reqXp: 2200, rate: 14.0, trick: 'VOID PURR: +40% luck · +12% bonus tag' }
  ];

  const UNLOCK_DEFS = [
    {
      id: 'pet',
      atCracks: 8,
      title: '> SIGNAL ACQUIRED: //PET',
      body: 'After 8 cracked chests, a stray wireframe daemon followed you home.\nOpen //PET to feed it scrap, play with it and evolve it.',
      mentorFace: '/(o_o)\\',
      speaker: '/(o_o)\\  STRAY DAEMON',
      learnText: 'I FOLLOWED YOU OUT OF THE NODE. FEED ME SCRAP AND PLAY TO EVOLVE!'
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
    if (!state.v3Pet || typeof state.v3Pet !== 'object') state.v3Pet = { xp: 0, stage: 0, mood: 0.72, scrap: 2, boops: 0, tricks: 0, feeds: 0, bond: 0, playBuffSec: 0 };
    const pet = state.v3Pet;
    const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
    pet.xp = Math.max(0, num(pet.xp, 0));
    pet.mood = Math.min(1, Math.max(0.2, num(pet.mood, 0.72)));
    pet.scrap = Math.max(0, Math.floor(num(pet.scrap, 0)));
    pet.boops = Math.max(0, Math.floor(num(pet.boops, 0)));
    pet.tricks = Math.max(0, Math.floor(num(pet.tricks, 0)));
    pet.feeds = Math.max(0, Math.floor(num(pet.feeds, 0)));
    pet.bond = Math.min(100, Math.max(0, num(pet.bond, 0)));
    pet.playBuffSec = Math.max(0, num(pet.playBuffSec, 0));
    if (!state.v3UnlocksSeen || typeof state.v3UnlocksSeen !== 'object') state.v3UnlocksSeen = {};
    if (typeof state.v3HwIdx !== 'number' || !Number.isFinite(state.v3HwIdx)) state.v3HwIdx = 0;
    let st = 0;
    for (let i = PET_STAGES.length - 1; i >= 0; i--) {
      if (pet.xp >= PET_STAGES[i].reqXp) { st = i; break; }
    }
    pet.stage = st;
    return pet;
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
    } else if (ch === 'U') {
      poly([[0,0],[0.30,0],[0.30,0.78],[0.70,0.78],[0.70,0],[1,0],[1,0.82],[0.82,1],[0.18,1],[0,0.82]]);
    } else if (ch === 'G') {
      poly([[0.18,0],[1,0],[1,0.26],[0.32,0.26],[0.32,0.74],[0.70,0.74],[0.70,0.62],[0.52,0.62],[0.52,0.40],[1,0.40],[1,1],[0.18,1],[0,0.82],[0,0.18]]);
    } else if (ch === 'R') {
      poly([[0,0],[0.30,0],[0.30,0.36],[0.52,0.36],[0.68,0],[1,0],[0.78,0.46],[1,0.62],[1,0.82],[0.80,1],[0,1]]);
      hole([[0.30,0.62],[0.70,0.62],[0.70,0.78],[0.30,0.78]]);
    } else if (ch === 'D') {
      poly([[0,0],[0.80,0],[1,0.18],[1,0.82],[0.80,1],[0,1]]);
      hole([[0.30,0.24],[0.70,0.24],[0.70,0.76],[0.30,0.76]]);
    } else if (ch === 'S') {
      poly([[0.16,0],[1,0],[1,0.24],[0.32,0.24],[0.32,0.40],[0.82,0.40],[1,0.54],[1,0.84],[0.82,1],[0,1],[0,0.76],[0.70,0.76],[0.70,0.60],[0.18,0.60],[0,0.46],[0,0.16]]);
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
    group.userData.letterH = letterH;
    group.userData.depth = depth;
    return group;
  }

  function initV3World(ctx) {
    const {
      THREE, scene, camera, stageRoot, chestRig, dollRig,
      MAT, makeThickPart, makeAsciiBillboard, asciiChestMat, state, saveState, drawFace, getBodyPivot,
      syncHUD, onHackClick, onOpenDaily
    } = ctx;

    ensurePetState(state);

    // Shared R4TMAKER rat: the saved character drives the mascot colours, parts and proportions.
    const RC = root.RatCharacter || (typeof window !== 'undefined' ? window.RatCharacter : null);
    const RD = root.RatDoll || (typeof window !== 'undefined' ? window.RatDoll : null);
    // One shared fallback look for every app.
    const FALLBACK_LOOK = RC ? RC.FALLBACK_LOOK : null;
    let ratLook = RC ? RC.resolve(RC.load()) : FALLBACK_LOOK;

    // ---------------------------------------------------------
    // 0. R4TMAKER FPEDoll (direct port, shared/rat-doll.js)
    //    Same model, materials, face and update() wiring as r4tmaker.
    //    Saved RAT1 data drives parts, colours, FX, palette, pattern, pose and proportions.
    // ---------------------------------------------------------
    let fpeDoll = null;
    let v5Mascot = null;
    let currentFaceExpr = 'CALM';
    let currentOverlay = null;
    function buildFpeDoll(look) {
      const piv = getBodyPivot ? getBodyPivot() : null;
      if (!piv || !RD || !RC) return null;
      const L = look || ratLook || FALLBACK_LOOK;
      const data = (L && L.data) || RC.defaultData();
      if (!data) return null;
      if (!fpeDoll) fpeDoll = new RD.FPEDoll();
      const doll = fpeDoll;

      // Mirror r4tmaker applyCharacter(): shared tables + shared codec data.
      doll.config = { ...RC.DEFAULT_CONFIG, ...(data.cfg || {}) };
      doll.tone = RC.BODY_TONES.find((t) => t.id === doll.config.body) || RC.BODY_TONES[0];
      const styleIndex = Math.max(0, RC.SHADER_IDS.indexOf(data.fx));
      const paletteIndex = Math.max(0, RC.PALETTES.findIndex((p) => p.id === data.pal));
      doll.colors = JSON.parse(JSON.stringify(data.colors || {}));
      doll.proportions = { ...RD.DEFAULT_PROPORTIONS, ...(data.props || {}) };
      doll.setPose(data.pose || 'stand');
      doll.applyLook(styleIndex, paletteIndex);
      doll.setPattern(Math.max(0, RC.PATTERN_IDS.indexOf(data.pat)));
      doll.rebuild();
      doll.refreshFace(true);
      doll.setRigVisible(false);

      const v5Root = new THREE.Group();
      v5Root.name = 'ratrngFpeDoll';
      // Match the old ratrng hero root scale so the ported doll keeps the same framing.
      v5Root.scale.setScalar(1.06);
      v5Root.add(doll.root);
      const baseY = -0.04;
      v5Root.position.set(0, baseY, 0);
      piv.add(v5Root);

      // Orbiting ASCII Hearts (<3, ♥, :3) stay as ratrng stage dressing around the real doll.
      const disposables = [];
      const sweatSprite = typeof makeAsciiBillboard === 'function' ? makeAsciiBillboard('phew;;', 28, 180, 64, 0.56, 0.20) : null;
      if (sweatSprite) {
        sweatSprite.position.set(0.66, 2.12, 0.32);
        sweatSprite.visible = false;
        v5Root.add(sweatSprite);
        if (sweatSprite.material) {
          if (sweatSprite.material.map) disposables.push(sweatSprite.material.map);
          disposables.push(sweatSprite.material);
        }
      }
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
        disposables.push(tx, spr.material);
        return spr;
      });

      v5Root.userData = {
        ratrngFpeWrapper: true,
        isFpeDoll: true,
        doll,
        baseY,
        asciiHearts,
        sweatSprite,
        sweatBaseY: sweatSprite ? sweatSprite.position.y : 2.12,
        disposables,
        lookKey: L && L.key,
      };
      return v5Root;
    }

    // Game face states drive the visible FPEDoll face. The saved eyes/mouth/colours are
    // restored for IDLE/CALM/WALK/BLINK; saved mouth is never overwritten in storage.
    const FACE_OVERRIDES = {
      STRUGGLE: { eyes: 'enojado', mouth: 'wavy' },
      SWEET: { eyes: 'enamorado', mouth: 'cat' },
      SWEET_TALK: { eyes: 'enamorado', mouth: 'cat' },
      HACK: { eyes: 'feliz', mouth: 'open' },
      CELEBRATE: { eyes: 'feliz', mouth: 'open' },
      PET_WAVE: { eyes: 'feliz', mouth: 'smile' },
      PROUD: { eyes: 'star', mouth: 'smile' },
      PHEW: { eyes: 'somnoliento', mouth: 'wavy' },
      TIRED: { eyes: 'somnoliento', mouth: 'flat' },
    };
    function savedFaceCfg() {
      const L = ratLook || FALLBACK_LOOK;
      const data = (L && L.data) || (RC ? RC.defaultData() : null);
      return { ...(RC ? RC.DEFAULT_CONFIG : {}), ...((data && data.cfg) || {}) };
    }
    function setFpeFaceExpr(expr) {
      const mode = expr || 'CALM';
      currentFaceExpr = mode;
      if (!fpeDoll || !RC) return;
      const base = savedFaceCfg();
      const ov = FACE_OVERRIDES[mode] || null;
      const eyes = ov ? ov.eyes : base.eyes;
      const mouth = ov ? ov.mouth : base.mouth;
      if (fpeDoll.config.eyes !== eyes || fpeDoll.config.mouth !== mouth) {
        fpeDoll.config.eyes = eyes;
        fpeDoll.config.mouth = mouth;
        fpeDoll.refreshFace(true);
      }
      const u = v5Mascot && v5Mascot.userData;
      if (u && u.sweatSprite) u.sweatSprite.visible = (mode === 'PHEW' || mode === 'TIRED');
    }
    window.__ratV3SetFaceExpr = setFpeFaceExpr;

    function setProtagonistOverlay(ov) {
      currentOverlay = ov || null;
    }
    function clearProtagonistOverlay() {
      currentOverlay = null;
    }
    function getFaceState() {
      const u = v5Mascot && v5Mascot.userData;
      return {
        expr: currentFaceExpr,
        eyes: fpeDoll ? fpeDoll.config.eyes : null,
        mouth: fpeDoll ? fpeDoll.config.mouth : null,
        sweat: Boolean(u && u.sweatSprite && u.sweatSprite.visible),
        overlay: Boolean(currentOverlay),
      };
    }

    function disposeV5Mascot() {
      if (!v5Mascot) return;
      if (v5Mascot.parent) v5Mascot.parent.remove(v5Mascot);
      const list = v5Mascot.userData && v5Mascot.userData.disposables;
      if (Array.isArray(list)) list.forEach((d) => { if (d && d.dispose) d.dispose(); });
      v5Mascot = null;
    }
    function rebuildV5Mascot(nextLook) {
      ratLook = nextLook || (RC ? RC.resolve(RC.load()) : ratLook);
      const piv = getBodyPivot ? getBodyPivot() : null;
      if (!piv) return;
      disposeV5Mascot();
      // fpeDoll is reused: FPEDoll.rebuild() disposes old part geometries and materials stay shared.
      v5Mascot = buildFpeDoll(ratLook);
      if (drawFace) drawFace('CALM');
    }
    setTimeout(() => { rebuildV5Mascot(ratLook); }, 0);
    if (RC && RC.subscribe) {
      RC.subscribe((look) => {
        if (look && (!ratLook || look.key !== ratLook.key)) rebuildV5Mascot(look);
      });
    }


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
    // Reused scratch vectors so the tether update allocates nothing per frame.
    const _linkP0 = new THREE.Vector3();
    const _linkP1 = new THREE.Vector3();
    const _linkP2 = new THREE.Vector3();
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

    // Paws, belly patch & whiskers (chunky cute finish)
    const petPaws = [];
    [[-0.14, 0.045, 0.20], [0.14, 0.045, 0.20], [-0.15, 0.045, -0.16], [0.15, 0.045, -0.16]].forEach((p) => {
      const paw = petPart(new THREE.SphereGeometry(0.075, 8, 6));
      paw.scale.set(1, 0.72, 1.25);
      paw.position.set(p[0], p[1], p[2]);
      petBodyGroup.add(paw);
      petPaws.push(paw);
    });
    const petBelly = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), new THREE.MeshBasicMaterial({ color: 0xdfe7e2 }));
    petBelly.scale.set(0.95, 0.58, 0.40);
    petBelly.position.set(0, 0.15, 0.215);
    petBodyGroup.add(petBelly);
    const whiskerMat = new THREE.MeshBasicMaterial({ color: 0xf4f8ff });
    [-1, 1].forEach((side) => {
      [-0.04, 0.04].forEach((wy, wi) => {
        const wk = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.012, 0.012), whiskerMat);
        wk.position.set(side * 0.27, 0.235 + wy, 0.275);
        wk.rotation.z = side * (wi === 0 ? 0.16 : -0.16);
        petBodyGroup.add(wk);
      });
    });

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

    // Stage 4: Void Familiar — wireframe halo ring, energy wings and a red crown.
    const petStage4 = new THREE.Group();
    const voidMat = new THREE.MeshBasicMaterial({ color: 0xf4f6fa, wireframe: true });
    const voidRing = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.018, 6, 24), voidMat);
    voidRing.rotation.x = Math.PI / 2.4; voidRing.position.y = 0.34;
    const voidWingMat = new THREE.MeshBasicMaterial({ color: 0xff1e38, wireframe: true });
    const voidWingL = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.52, 4), voidWingMat);
    voidWingL.position.set(-0.36, 0.45, -0.12); voidWingL.rotation.z = 1.05;
    const voidWingR = voidWingL.clone();
    voidWingR.position.x = 0.36; voidWingR.rotation.z = -1.05;
    const voidCrown = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), MAT.solidRed);
    voidCrown.position.set(0, 0.73, 0.02);
    petStage4.add(voidRing, voidWingL, voidWingR, voidCrown);
    petBodyGroup.add(petStage4);

    // One-shot evolution shock ring.
    const petEvolveRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.52, 0.03, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0x4dff9e, transparent: true, opacity: 0 })
    );
    petEvolveRing.rotation.x = Math.PI / 2;
    petEvolveRing.position.y = 0.25;
    petEvolveRing.visible = false;
    petBodyGroup.add(petEvolveRing);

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
    let hackMode = false;
    let roomHackOut = 0;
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
      const isNarrow = vW < 2.2;
      // Narrow screens: keep the label stack compact on the left so the pet stays clear.
      fgHackBaseScale = isNarrow
        ? Math.min(1.0, Math.max(0.42, (vW * 0.56) / hackW))
        : Math.min(1.0, Math.max(0.55, (vW - 0.20) / hackW));
      fgPetBaseScale = isNarrow
        ? Math.min(1.0, Math.max(0.50, (vW * 0.36) / petW))
        : Math.min(1.0, Math.max(0.65, (vW - 0.24) / petW));
      const scaledHackW = hackW * fgHackBaseScale;
      const scaledPetW = petW * fgPetBaseScale;
      const hackMargin = isNarrow ? 0.10 : 0.14;
      const petMargin = isNarrow ? 0.10 : 0.14;
      fgHackBaseZ = -dist;
      fgPetBaseZ = -dist;
      fgHackPivot.scale.setScalar(fgHackBaseScale);
      fgPetPivot.scale.setScalar(fgPetBaseScale);
      const upgW = Math.max(0.1, fgUpgradesMesh.userData.totalWidth);
      fgUpgBaseScale = isNarrow
        ? Math.min(0.92, Math.max(0.40, (vW * 0.56) / upgW))
        : Math.min(0.92, Math.max(0.44, (vW - 0.44) / upgW));
      fgUpgBaseZ = -dist;
      fgUpgradesPivot.scale.setScalar(fgUpgBaseScale);
      const scaledUpgW = upgW * fgUpgBaseScale;
      const upgMargin = isNarrow ? 0.10 : 0.14;
      // Bottom-left stack: //HACK (big) -> //PET -> //UPGRADES (shop) above //PET.
      fgHackPivot.position.set(-vW * 0.5 + scaledHackW * 0.5 + hackMargin, -vH * 0.34, fgHackBaseZ);
      fgPetPivot.position.set(-vW * 0.5 + scaledPetW * 0.5 + petMargin, -vH * 0.25, fgPetBaseZ);
      fgUpgradesPivot.position.set(-vW * 0.5 + scaledUpgW * 0.5 + upgMargin, -vH * 0.185, fgUpgBaseZ);
    }
    positionFgWidgets();
    window.addEventListener('resize', () => { positionFgWidgets(); if (typeof syncFgHitboxes === 'function') syncFgHitboxes(); });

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
    let phaseLabelEl = null;
    let lastDurDiff = null;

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

    // Direct pet-body hit target (boops the 3D pet). Positioned from the projected pet rig.
    const fgPetBodyHit = document.createElement('button');
    fgPetBodyHit.id = 'pet-body-hit'; fgPetBodyHit.className = 'fg-hit-3d pet-body-hit'; fgPetBodyHit.type = 'button';
    fgPetBodyHit.setAttribute('aria-label', 'Boop Pet');
    document.body.appendChild(fgPetBodyHit);

    // Project each 3D label's local bounds to screen pixels so the DOM hitboxes match the visible text.
    // Scratch objects only: no per-frame allocations and one canvas rect read per sync.
    const _hitVec = new THREE.Vector3();
    const _hitCanvas = document.getElementById('gl-canvas');
    const _hitBounds = { x: 0, y: 0, w: 1, h: 1 };
    const _hitRect = { left: 0, top: 0, width: 0, height: 0 };
    function readHitRect() {
      if (_hitCanvas && _hitCanvas.getBoundingClientRect) {
        const r = _hitCanvas.getBoundingClientRect();
        _hitRect.left = r.left; _hitRect.top = r.top; _hitRect.width = r.width; _hitRect.height = r.height;
      } else {
        _hitRect.left = 0; _hitRect.top = 0; _hitRect.width = window.innerWidth; _hitRect.height = window.innerHeight;
      }
      return _hitRect;
    }
    function projectPivotRect(pivot, mesh, rect) {
      const ud = mesh.userData || {};
      const hw = (ud.totalWidth || 1) * 0.5;
      const hh = (ud.letterH || 0.15) * 0.5;
      const hd = (ud.depth || 0.1) * 0.5;
      const m = pivot.matrixWorld;
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (let xi = 0; xi < 2; xi++) {
        for (let yi = 0; yi < 2; yi++) {
          for (let zi = 0; zi < 2; zi++) {
            _hitVec.set(xi ? hw : -hw, yi ? hh : -hh, zi ? hd : -hd).applyMatrix4(m).project(camera);
            const px = rect.left + (_hitVec.x * 0.5 + 0.5) * rect.width;
            const py = rect.top + (-_hitVec.y * 0.5 + 0.5) * rect.height;
            if (px < minX) minX = px;
            if (px > maxX) maxX = px;
            if (py < minY) minY = py;
            if (py > maxY) maxY = py;
          }
        }
      }
      _hitBounds.x = minX; _hitBounds.y = minY;
      _hitBounds.w = Math.max(1, maxX - minX); _hitBounds.h = Math.max(1, maxY - minY);
      return _hitBounds;
    }
    function placeHitBox(el, x, y, w, h) {
      if (!el) return;
      const vw = window.innerWidth, vh = window.innerHeight;
      w = Math.min(w, vw - 8);
      h = Math.min(h, vh - 8);
      x = Math.max(4, Math.min(vw - w - 4, x));
      y = Math.max(4, Math.min(vh - h - 4, y));
      if (el.style.display !== 'block') el.style.display = 'block';
      if (el.style.pointerEvents !== 'auto') el.style.pointerEvents = 'auto';
      el.style.left = x.toFixed(1) + 'px';
      el.style.top = y.toFixed(1) + 'px';
      el.style.width = w.toFixed(1) + 'px';
      el.style.height = h.toFixed(1) + 'px';
    }
    function hideHitBox(el) {
      if (!el) return;
      if (el.style.display !== 'none') el.style.display = 'none';
      if (el.style.pointerEvents !== 'none') el.style.pointerEvents = 'none';
    }
    function syncPivotHitbox(pivot, mesh, el, show, rect) {
      if (!el) return;
      if (!show || !pivot.visible || !fgHudGroup.visible) { hideHitBox(el); return; }
      const r = projectPivotRect(pivot, mesh, rect);
      const w = Math.max(44, r.w + 16);
      const h = Math.max(40, r.h + 14);
      placeHitBox(el, r.x - (w - r.w) * 0.5, r.y - (h - r.h) * 0.5, w, h);
    }
    function syncFgHitboxes() {
      if (!fgHackHit) return;
      camera.updateMatrixWorld(true);
      const rect = readHitRect();
      syncPivotHitbox(fgHackPivot, fgHackMesh, fgHackHit, true, rect);
      syncPivotHitbox(fgPetPivot, fgPetMesh, fgPetHit, fgPetPivot.visible, rect);
      syncPivotHitbox(fgUpgradesPivot, fgUpgradesMesh, fgUpgradesHit, fgUpgradesPivot.visible && !hackMode, rect);
      // Pet-body hitbox: project the pet rig centre and a 0.62 world-space radius.
      const showPetBody = petRig.visible && fgHudGroup.visible && !cutscene && !hackMode;
      if (!showPetBody) { hideHitBox(fgPetBodyHit); }
      else {
        petRig.getWorldPosition(_hitVec);
        const bx = _hitVec.x, by = _hitVec.y, bz = _hitVec.z;
        _hitVec.project(camera);
        const cx = rect.left + (_hitVec.x * 0.5 + 0.5) * rect.width;
        const cy = rect.top + (-_hitVec.y * 0.5 + 0.5) * rect.height;
        const ndcX = _hitVec.x, ndcY = _hitVec.y;
        _hitVec.set(bx + 0.62, by, bz).project(camera);
        const rx = Math.abs((_hitVec.x - ndcX) * 0.5 * rect.width);
        _hitVec.set(bx, by + 0.62, bz).project(camera);
        const ry = Math.abs((_hitVec.y - ndcY) * 0.5 * rect.height);
        const w = Math.max(48, rx * 2);
        const h = Math.max(48, ry * 2);
        placeHitBox(fgPetBodyHit, cx - w * 0.5, cy - h * 0.5, w, h);
      }
    }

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
    petDrawer.setAttribute('role', 'dialog');
    petDrawer.setAttribute('aria-label', 'Pet console');
    petDrawer.innerHTML =
      '<div class="pet-hd"><span id="pet-title">//PET · BIT_RAT</span><span id="pet-pips" class="pet-pips"></span><button id="pet-close" class="pet-close" type="button" aria-label="Close pet console">X</button></div>' +
      '<div class="pet-hero">' +
        '<div class="pet-ascii" id="pet-ascii"></div>' +
        '<div class="pet-meta">' +
          '<div id="pet-hearts">♥♥♥♥♡</div>' +
          '<div id="pet-xp-line">STG 0 · 0/120</div>' +
          '<div id="pet-rate-line">+0.0 ♥/s · ◈0 SCRAP</div>' +
          '<div id="pet-buff-line" class="pet-buff"></div>' +
        '</div>' +
      '</div>' +
      '<div class="pet-bar"><div class="pet-bar-fill" id="pet-xp-fill"></div></div>' +
      '<div class="pet-trick" id="pet-trick-line">SCAVENGE</div>' +
      '<div class="pet-actions">' +
      '  <button id="pet-feed-btn" class="pet-btn primary" type="button">FEED<br>SCRAP</button>' +
      '  <button id="pet-boop-btn" class="pet-btn" type="button">BOOP<br>:3</button>' +
      '  <button id="pet-trick-btn" class="pet-btn trick" type="button">TRICK<br>★</button>' +
      '  <button id="pet-play-btn" class="pet-btn play" type="button">PLAY<br>FETCH</button>' +
      '</div>' +
      '<div class="pet-stages" id="pet-stages"></div>' +
      '<div class="pet-stats" id="pet-stats"></div>';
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
    let petBoopCooldown = 0;
    let petPlayCooldown = 0;
    let petEvolveFx = 0;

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
      if (exprState === 'HACK' || exprState === 'SWEET_TALK' || exprState === 'CELEBRATE') {
        const count = exprState === 'CELEBRATE' ? 6 : 4;
        for (let k = 0; k < count; k++) spawnHackSpark();
      }
    }

    let petScavengeTimer = 0;
    let petScrapFrac = 0;
    let petScrapTimer = 4;
    let petDrawerUiTimer = 0;

    function isPetUnlocked() {
      return Boolean((state.v3UnlocksSeen && state.v3UnlocksSeen.pet) || state.chestsOpened >= UNLOCK_DEFS[0].atCracks);
    }

    function syncPetVisualStage() {
      const pet = ensurePetState(state);
      const petUnlocked   = isPetUnlocked();
      const gearUnlocked  = Boolean(state.v3UnlocksSeen.gear  || state.chestsOpened >= UNLOCK_DEFS[1].atCracks);
      const dailyUnlocked = Boolean(state.v3UnlocksSeen.daily || state.chestsOpened >= UNLOCK_DEFS[2].atCracks);

      petRig.visible = petUnlocked && !cutscene;
      petStage1.visible = pet.stage >= 1;
      petStage2.visible = pet.stage >= 2;
      petStage3.visible = pet.stage >= 3;
      petStage4.visible = pet.stage >= 4;
      fgPetPivot.visible = petUnlocked && !hackMode && !cutscene;
      fgUpgradesPivot.visible = !hackMode;
      swipeLeftCue.classList.toggle('hidden', !gearUnlocked);
      swipeRightCue.classList.toggle('hidden', !dailyUnlocked);
      if (fgHackHit) syncFgHitboxes();
    }

    function getActiveRngBonuses() {
      const hw = HW_TARGETS[activeHwIdx] || HW_TARGETS[0];
      const pet = ensurePetState(state);
      const petUnlocked = isPetUnlocked();
      const stInfo = PET_STAGES[pet.stage] || PET_STAGES[0];
      const b = hw.bonus || {};
      let luck = b.rare || b.all || 1.0;
      let shards = b.shards || b.all || 1.0;
      let fever = b.fever || b.all || 1.0;
      let petXp = b.petXp || b.all || 1.0;
      let extraTagChance = 0;
      let heartRate = 0;
      const moodMult = 1.0 + pet.mood * 1.5;
      if (petUnlocked) {
        const moodScale = 0.75 + pet.mood * 0.5;
        const bondMult = 1 + (pet.bond || 0) * 0.0008;
        const playMult = pet.playBuffSec > 0 ? 1.12 : 1.0;
        heartRate = stInfo.rate * moodMult * (pet.stage >= 3 ? 1.35 : 1) * (pet.stage >= 4 ? 1.25 : 1);
        if (pet.stage >= 4) {
          luck *= (1 + 0.40 * moodScale);
          shards *= (1 + 0.35 * moodScale);
          fever *= 1.25;
          petXp *= 1.35;
          extraTagChance = 0.12;
        } else if (pet.stage >= 3) {
          luck *= (1 + 0.25 * moodScale);
          shards *= (1 + 0.35 * moodScale);
          fever *= 1.20;
          petXp *= 1.25;
        } else if (pet.stage >= 2) {
          luck *= (1 + 0.18 * moodScale);
          fever *= 1.20;
        } else if (pet.stage >= 1) {
          luck *= (1 + 0.08 * moodScale);
        } else {
          shards *= (1 + 0.05 * moodScale);
        }
        luck *= bondMult * playMult;
      }
      return { luck, shards, fever, petXp, extraTagChance, heartRate, petUnlocked };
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

    function getFeedCost(pet) { return 3 + (pet.stage || 0) * 2; }
    function getScrapInterval(pet) {
      const moodFactor = 0.55 + pet.mood * 0.6;
      return Math.max(2.2, (8.0 - pet.stage * 1.1) / Math.max(0.5, moodFactor));
    }
    function setPetSparkText(txt) {
      if (!petSpark || !petSpark.material || !petSpark.material.userData) return;
      const ud = petSpark.material.userData;
      ud.text = txt;
      if (!ud.ctx || !ud.canvas || !ud.tex) return;
      const cs = getComputedStyle(document.documentElement);
      const accent = (cs.getPropertyValue('--accent') || '#f4f6fa').trim() || '#f4f6fa';
      const signal = (cs.getPropertyValue('--signal') || '#a1a8b8').trim() || '#a1a8b8';
      ud.ctx.clearRect(0, 0, ud.canvas.width, ud.canvas.height);
      ud.ctx.imageSmoothingEnabled = false;
      ud.ctx.font = '900 ' + (ud.fontSize || 38) + 'px "Press Start 2P", "Courier New", monospace';
      ud.ctx.textAlign = 'center';
      ud.ctx.textBaseline = 'middle';
      ud.ctx.fillStyle = signal;
      ud.ctx.fillText(txt, ud.canvas.width / 2 + 4, ud.canvas.height / 2 + 4);
      ud.ctx.fillStyle = accent;
      ud.ctx.fillText(txt, ud.canvas.width / 2, ud.canvas.height / 2);
      ud.tex.needsUpdate = true;
    }
    function triggerPetEvolution() {
      const pet = ensurePetState(state);
      petEvolveFx = 1.0;
      petBoopTimer = 1.9;
      petSpark.visible = true;
      setPetSparkText('EVOLVED!');
      setHackExpression('CELEBRATE', 1.35);
      pushStreamLine('★ PET EVOLVED -> ' + PET_STAGES[pet.stage].name + '!! <3', 'ok');
      syncPetVisualStage();
    }
    function awardPetXp(amount) {
      if (!isPetUnlocked()) return false;
      const pet = ensurePetState(state);
      const gain = Math.max(0, Math.round(Number(amount) || 0));
      if (!gain) return false;
      const prevStage = pet.stage;
      pet.xp += gain;
      ensurePetState(state);
      if (pet.stage > prevStage) triggerPetEvolution();
      if (petDrawer.classList.contains('open')) renderPetDrawer();
      updateRngStrip();
      return true;
    }

    function renderPetDrawer() {
      const pet = ensurePetState(state);
      const stInfo = PET_STAGES[pet.stage] || PET_STAGES[0];
      const nextInfo = PET_STAGES[pet.stage + 1];
      const rate = Math.max(0, getActiveRngBonuses().heartRate || 0).toFixed(1);
      const filledH = Math.max(1, Math.min(5, Math.round(pet.mood * 5)));
      document.getElementById('pet-hearts').textContent = '♥'.repeat(filledH) + '♡'.repeat(5 - filledH);
      document.getElementById('pet-title').textContent = '//PET · ' + stInfo.name;
      document.getElementById('pet-ascii').textContent = stInfo.ascii;
      const pips = document.getElementById('pet-pips');
      if (pips) pips.textContent = PET_STAGES.map((s, i) => (i <= pet.stage ? '●' : '○')).join('');
      if (nextInfo) {
        const pct = Math.min(100, Math.max(0, Math.round(((pet.xp - stInfo.reqXp) / Math.max(1, nextInfo.reqXp - stInfo.reqXp)) * 100)));
        document.getElementById('pet-xp-line').textContent = 'STG ' + pet.stage + '/' + (PET_STAGES.length - 1) + ' · ' + Math.floor(pet.xp) + '/' + nextInfo.reqXp + ' XP';
        document.getElementById('pet-xp-fill').style.width = pct + '%';
      } else {
        document.getElementById('pet-xp-line').textContent = 'MAX STG ' + pet.stage + ' · ' + Math.floor(pet.xp) + ' XP';
        document.getElementById('pet-xp-fill').style.width = '100%';
      }
      document.getElementById('pet-rate-line').innerHTML = '<b>+' + rate + ' ♥/s</b> · ◈' + pet.scrap + ' SCRAP';
      const buffEl = document.getElementById('pet-buff-line');
      if (buffEl) {
        const parts = ['<span class="bond">BOND ' + Math.round(pet.bond) + '%</span>'];
        if (pet.stage >= 1) parts.push('<span>+1 SCRAP / CHEST</span>');
        if (pet.playBuffSec > 0) parts.push('<span class="play">PLAYFUL +12% LUCK ' + Math.ceil(pet.playBuffSec) + 's</span>');
        buffEl.innerHTML = parts.join(' · ');
      }
      const nextPreview = nextInfo ? (' | NEXT: ' + nextInfo.name + ' @' + nextInfo.reqXp + ' XP') : ' | MAX EVOLVED';
      document.getElementById('pet-trick-line').textContent = '> ' + stInfo.trick + nextPreview;
      const feedBtn = document.getElementById('pet-feed-btn');
      const cost = getFeedCost(pet);
      const canFeed = pet.scrap >= cost;
      if (feedBtn) {
        feedBtn.disabled = !canFeed;
        feedBtn.innerHTML = 'FEED<br>' + (canFeed ? ('◈' + cost + ' SCRAP') : ('NEED ◈' + cost));
      }
      const boopBtn = document.getElementById('pet-boop-btn');
      if (boopBtn) {
        boopBtn.disabled = petBoopCooldown > 0;
        boopBtn.innerHTML = petBoopCooldown > 0 ? ('BOOP<br>' + Math.max(1, Math.ceil(petBoopCooldown)) + 's') : 'BOOP<br>:3';
      }
      const tBtn = document.getElementById('pet-trick-btn');
      if (tBtn) {
        tBtn.disabled = petTrickCooldown > 0;
        tBtn.innerHTML = petTrickCooldown > 0 ? ('TRICK<br>' + Math.ceil(petTrickCooldown) + 's') : 'TRICK<br>★';
      }
      const playBtn = document.getElementById('pet-play-btn');
      if (playBtn) {
        const canPlay = petPlayCooldown <= 0 && pet.scrap >= 1;
        playBtn.disabled = !canPlay;
        playBtn.innerHTML = petPlayCooldown > 0 ? ('PLAY<br>' + Math.ceil(petPlayCooldown) + 's') : (pet.scrap < 1 ? 'PLAY<br>NEED ◈1' : 'PLAY<br>FETCH ◈1');
      }
      const stagesEl = document.getElementById('pet-stages');
      if (stagesEl) {
        const prevScroll = stagesEl.scrollTop;
        stagesEl.innerHTML = PET_STAGES.map((s) => {
          const on = pet.stage >= s.stage;
          return '<div class="pet-perk' + (on ? ' on' : '') + '"><b>' + (on ? '● ' : '○ ') + s.name + '</b><span>' + s.trick + '</span></div>';
        }).join('');
        stagesEl.scrollTop = prevScroll;
      }
      const statsEl = document.getElementById('pet-stats');
      if (statsEl) {
        statsEl.textContent = 'BOOPS ' + pet.boops + ' · TRICKS ' + pet.tricks + ' · FEASTS ' + pet.feeds + ' · BOND ' + Math.round(pet.bond) + '%';
      }
    }

    function trickPet() {
      if (petTrickCooldown > 0 || !isPetUnlocked()) return;
      const pet = ensurePetState(state);
      const prevStage = pet.stage;
      const moodMult = 1.0 + pet.mood * 1.5;
      const burst = Math.round((12 + pet.stage * 18) * moodMult);
      state.essence = (state.essence || 0) + burst;
      pet.xp += 12 + pet.stage * 4;
      pet.mood = Math.min(1.0, pet.mood + 0.18);
      pet.tricks += 1;
      pet.bond = Math.min(100, pet.bond + 2);
      petTrickCooldown = 8.0;
      petBoopTimer = 1.65;
      petSpark.visible = true;
      setPetSparkText('+' + burst + ' <3');
      setHackExpression('PET_WAVE', 1.45);
      ensurePetState(state);
      if (pet.stage > prevStage) triggerPetEvolution();
      else pushStreamLine(PET_CHIRPS[Math.floor(Math.random() * PET_CHIRPS.length)] + ' (+♥' + burst + ')', 'ok');
      syncPetVisualStage(); renderPetDrawer(); updateRngStrip();
      if (syncHUD) syncHUD();
      if (saveState) saveState();
    }

    function boopPet() {
      if (petBoopCooldown > 0 || !isPetUnlocked()) return;
      const pet = ensurePetState(state);
      const prevStage = pet.stage;
      pet.mood = Math.min(1.0, pet.mood + 0.12);
      pet.xp += 6;
      pet.boops += 1;
      pet.bond = Math.min(100, pet.bond + 1);
      petBoopCooldown = 0.8;
      petBoopTimer = 1.25;
      petSpark.visible = true;
      setPetSparkText(':3 +6 XP');
      setHackExpression('PET_WAVE', 1.25);
      pushStreamLine('aww good little daemon~ *boop* :3', 'ok');
      ensurePetState(state);
      if (pet.stage > prevStage) triggerPetEvolution();
      syncPetVisualStage(); renderPetDrawer();
      if (syncHUD) syncHUD();
      if (saveState) saveState();
    }

    function feedPet() {
      if (!isPetUnlocked()) return;
      const pet = ensurePetState(state);
      const cost = getFeedCost(pet);
      if (pet.scrap < cost) {
        pushStreamLine('pet needs ◈' + cost + ' scrap — let it scavenge or crack chests!', '');
        if (petDrawer.classList.contains('open')) renderPetDrawer();
        return;
      }
      const prevStage = pet.stage;
      pet.scrap -= cost;
      pet.xp += 24 + pet.stage * 8;
      pet.mood = Math.min(1.0, pet.mood + 0.24);
      pet.feeds += 1;
      pet.bond = Math.min(100, pet.bond + 3);
      petBoopTimer = 1.4;
      petSpark.visible = true;
      setPetSparkText('NOM +XP');
      setHackExpression('PET_WAVE', 1.45);
      pushStreamLine('here you go cutie, fresh scrap~ <3', 'ok');
      ensurePetState(state);
      if (pet.stage > prevStage) triggerPetEvolution();
      syncPetVisualStage(); renderPetDrawer(); updateRngStrip();
      if (syncHUD) syncHUD();
      if (saveState) saveState();
    }

    function playPet() {
      if (petPlayCooldown > 0 || !isPetUnlocked()) return;
      const pet = ensurePetState(state);
      if (pet.scrap < 1) {
        pushStreamLine('pet wants 1 scrap to play fetch!', '');
        if (petDrawer.classList.contains('open')) renderPetDrawer();
        return;
      }
      const prevStage = pet.stage;
      pet.scrap -= 1;
      pet.xp += 16 + pet.stage * 4;
      pet.mood = Math.min(1.0, pet.mood + 0.2);
      pet.bond = Math.min(100, pet.bond + 3);
      pet.playBuffSec = 30;
      petPlayCooldown = 15.0;
      petBoopTimer = 1.7;
      petSpark.visible = true;
      setPetSparkText('FETCH!');
      setHackExpression('PET_WAVE', 1.5);
      pushStreamLine('fetch protocol engaged! +12% LUCK for 30s :3', 'ok');
      ensurePetState(state);
      if (pet.stage > prevStage) triggerPetEvolution();
      syncPetVisualStage(); renderPetDrawer(); updateRngStrip();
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
      if (open) {
        const dc = document.getElementById('drawer-close');
        if (dc) dc.click();
        renderPetDrawer();
      }
    });
    fgPetBodyHit.addEventListener('click', () => {
      petPunch = 1.0;
      boopPet();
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
    document.getElementById('pet-play-btn').addEventListener('click', playPet);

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
      } else if ((k === '1' || k === '2' || k === '3') && !hackMode) {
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
        petRig.visible = false;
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
      if (lastDurDiff !== state.legDiff) {
        lastDurDiff = state.legDiff;
        durStrip.querySelectorAll('[data-v4diff]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-v4diff') === state.legDiff));
      }
      const pet = ensurePetState(state);

      // Unified transparent > terminal stream above her head (auto-expires lines after 6.5s)
      const nowMs = performance.now();
      if (!phaseLabelEl || !phaseLabelEl.isConnected) phaseLabelEl = document.getElementById('phase-label');
      const phEl = phaseLabelEl;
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
      if (v5Mascot && v5Mascot.userData && v5Mascot.userData.isFpeDoll) {
        const u = v5Mascot.userData;
        const doll = u.doll;
        // r4tmaker update() drives shader time, saved pose, idle sway, blink, ears, mane and skirt.
        doll.update(t, dt);
        const J = doll.J;
        // Reset wrapper transforms and non-pose joint channels each frame so game overlays never accumulate.
        v5Mascot.position.set(0, u.baseY, 0);
        v5Mascot.rotation.set(0, 0, 0);
        v5Mascot.scale.setScalar(1.06);
        if (J.skirt) J.skirt.rotation.y = 0;
        if (J.mane) J.mane.rotation.y = 0;

        // Expressive reaction from player hack/sweet-talk actions (index game layer adds the rest).
        const expressiveActive = (exprState === 'SWEET_TALK' || exprState === 'HACK' || exprState === 'CELEBRATE' || exprState === 'PHEW' || exprState === 'PET_WAVE');
        if (expressiveActive && !cutscene) dollRig.rotation.y = 0.44;
        const burst = Math.max(hackPunch, exprState === 'CELEBRATE' ? 0.9 : (exprState === 'SWEET_TALK' || exprState === 'HACK' ? 0.55 : 0));
        const energy = 1.0 + burst * 1.4;
        const bounce = Math.sin(t * 5.2 * energy);
        let rootLift = 0;
        if (exprState === 'CELEBRATE') {
          const hop = Math.abs(Math.sin(animPhaseT * 9.5));
          rootLift = hop * 0.12;
          if (J.armL) J.armL.rotation.z += -1.95 + hop * 0.22;
          if (J.armR) J.armR.rotation.z += 1.95 - hop * 0.22;
          if (J.elbowL) J.elbowL.rotation.z += 0.25;
          if (J.elbowR) J.elbowR.rotation.z += -0.25;
          if (J.head) J.head.rotation.z += Math.sin(animPhaseT * 7.5) * 0.12;
        } else if (burst > 0.01) {
          rootLift = Math.abs(bounce) * 0.035 * burst;
          if (J.armL) J.armL.rotation.x += -0.25 * burst;
          if (J.armR) J.armR.rotation.x += -0.25 * burst;
          if (J.head) J.head.rotation.z += Math.sin(t * 9.0) * 0.04 * burst;
        } else {
          rootLift = Math.abs(bounce) * 0.012;
        }
        v5Mascot.position.y = u.baseY + rootLift;
        if (u.sweatSprite && u.sweatSprite.visible) {
          u.sweatSprite.position.y = u.sweatBaseY + Math.sin(t * 6.0) * 0.04;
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

        // Game layer overlay from index.html: walking, struggle, proud/rare chest stunts, journey.
        const ov = currentOverlay;
        if (ov) {
          if (ov.offsetX) v5Mascot.position.x += ov.offsetX;
          if (ov.offsetZ) v5Mascot.position.z += ov.offsetZ;
          if (ov.liftY) v5Mascot.position.y += ov.liftY;
          if (ov.rotX) v5Mascot.rotation.x += ov.rotX;
          if (ov.rotY) v5Mascot.rotation.y += ov.rotY;
          if (ov.rotZ) v5Mascot.rotation.z += ov.rotZ;
          if (typeof ov.scale === 'number') {
            v5Mascot.scale.setScalar(1.06 * ov.scale);
          } else if (ov.scale) {
            const sx = ov.scale.x === undefined ? 1 : ov.scale.x;
            const sy = ov.scale.y === undefined ? 1 : ov.scale.y;
            const sz = ov.scale.z === undefined ? 1 : ov.scale.z;
            v5Mascot.scale.set(1.06 * sx, 1.06 * sy, 1.06 * sz);
          }
          if (ov.joints) {
            for (const key of Object.keys(ov.joints)) {
              const j = J[key];
              const off = ov.joints[key];
              if (!j || !off) continue;
              j.rotation.x += off[0] || 0;
              j.rotation.y += off[1] || 0;
              j.rotation.z += off[2] || 0;
            }
          }
        }
      }

      if (roomBreachAnim > 0) roomBreachAnim = Math.max(0, roomBreachAnim - dt * 2.4);
      const roomTarget = hackMode ? 1 : 0;
      if (roomHackOut !== roomTarget) {
        const roomDir = roomTarget > roomHackOut ? 1 : -1;
        roomHackOut = Math.max(0, Math.min(1, roomHackOut + roomDir * dt * 3.4));
      }
      breakInRoomGroup.visible = roomHackOut < 0.985;
      const roomEase = roomHackOut * roomHackOut;
      breakInRoomGroup.position.z = 0.15 - roomBreachAnim * 1.4 - roomEase * 12.0;
      breakInRoomGroup.position.y = -1.66 - roomEase * 3.4;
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
        const p0 = _linkP0.set(dollRig.position.x + 0.36, dollRig.position.y + 0.92, dollRig.position.z + 0.12);
        const p2 = _linkP2.set(chestRig.position.x - 0.10, chestRig.position.y + 0.62, chestRig.position.z + 0.05);
        const p1 = _linkP1.set((p0.x + p2.x) * 0.5, Math.max(p0.y, p2.y) + 0.38 + Math.sin(t * 3.2) * 0.05, (p0.z + p2.z) * 0.5 + 0.12);
        const linkPos = linkGeo.getAttribute('position');
        if (linkPos) {
          linkPos.setXYZ(0, p0.x, p0.y, p0.z);
          linkPos.setXYZ(1, p1.x, p1.y, p1.z);
          linkPos.setXYZ(2, p2.x, p2.y, p2.z);
          linkPos.needsUpdate = true;
          linkGeo.computeBoundingSphere();
        }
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
      syncFgHitboxes();

      if (petTrickCooldown > 0) petTrickCooldown = Math.max(0, petTrickCooldown - dt);
      if (petBoopCooldown > 0) petBoopCooldown = Math.max(0, petBoopCooldown - dt);
      if (petPlayCooldown > 0) petPlayCooldown = Math.max(0, petPlayCooldown - dt);
      if (pet.playBuffSec > 0) {
        pet.playBuffSec = Math.max(0, pet.playBuffSec - dt);
        if (pet.playBuffSec <= 0) { pushStreamLine('playful buff faded — pet wants to play again!', ''); updateRngStrip(); }
      }
      if (petEvolveFx > 0) {
        petEvolveFx = Math.max(0, petEvolveFx - dt * 1.4);
        const ef = petEvolveFx;
        petEvolveRing.visible = ef > 0;
        petEvolveRing.scale.setScalar(1 + (1 - ef) * 2.6);
        petEvolveRing.material.opacity = ef * 0.9;
        petEvolveRing.rotation.z += dt * 4.0;
      } else if (petEvolveRing.visible) {
        petEvolveRing.visible = false;
      }
      if (petRig.visible && !cutscene) {
        petTimeUniform.value = t;
        petScavengeTimer += dt;
        const petInfo = ensurePetState(state);
        const stInfo = PET_STAGES[petInfo.stage] || PET_STAGES[0];
        if (petScavengeTimer >= 1.0) {
          petScavengeTimer -= 1.0;
          const heartRate = Math.max(0, getActiveRngBonuses().heartRate || 0);
          petScrapFrac += heartRate;
          if (petScrapFrac >= 1) { const whole = Math.floor(petScrapFrac); petScrapFrac -= whole; state.essence = (state.essence || 0) + whole; }
          petScrapTimer -= 1;
          if (petScrapTimer <= 0) {
            petScrapTimer = getScrapInterval(petInfo);
            petInfo.scrap += 1;
            if (petDrawer.classList.contains('open')) renderPetDrawer();
          }
          petInfo.mood = Math.max(0.2, petInfo.mood - 0.004);
          updateRngStrip();
          if (syncHUD) syncHUD();
        }
        if (petDrawer.classList.contains('open')) {
          petDrawerUiTimer += dt;
          if (petDrawerUiTimer >= 0.25) {
            petDrawerUiTimer = 0;
            renderPetDrawer();
          }
        } else {
          petDrawerUiTimer = 0;
        }
        const hopFreq = petBoopTimer > 0 ? 12.5 : (3.8 + petInfo.mood * 1.6);
        const hopAmp  = petBoopTimer > 0 ? 0.26 : (0.045 + petInfo.mood * 0.045);
        const hopVal  = Math.abs(Math.sin(t * hopFreq));
        petBodyGroup.position.y = hopVal * hopAmp;
        // Cute squash-and-stretch + ear wiggle + tail wag!
        petBodyGroup.scale.set(1.0 + (1 - hopVal) * 0.05, 0.96 + hopVal * 0.08, 1.0 + (1 - hopVal) * 0.05);
        petEarLPivot.rotation.z =  0.28 + Math.sin(t * (petBoopTimer > 0 ? 16 : 3.6)) * (petBoopTimer > 0 ? 0.22 : 0.07);
        petEarRPivot.rotation.z = -0.28 - Math.sin(t * (petBoopTimer > 0 ? 16 : 3.6) + 0.6) * (petBoopTimer > 0 ? 0.22 : 0.07);
        petTailPivot.rotation.z = Math.sin(t * (petBoopTimer > 0 ? 18 : 4.5 + petInfo.mood * 3.0)) * (petBoopTimer > 0 ? 0.55 : 0.28);
        const sleepy = petInfo.mood < 0.32;
        const eyeScaleY = ((Math.sin(t * 0.9) > 0.97 && petBoopTimer <= 0) ? 0.15 : (sleepy && petBoopTimer <= 0 ? 0.45 : 1.0));
        petEyeL.scale.y = eyeScaleY;
        petEyeR.scale.y = eyeScaleY;
        petEyeMat.color.set(petInfo.playBuffSec > 0 ? 0x4dff9e : 0xf4f8ff);
        if (petInfo.stage >= 2) {
          petBodyGroup.position.y += 0.18 + Math.sin(t * 2.5) * 0.05;
          haloRing.rotation.z += dt * 1.8;
        }
        if (petInfo.stage >= 3) {
          haloRing2.rotation.z -= dt * 2.2;
          petStage3.rotation.y += dt * 1.4;
        }
        if (petInfo.stage >= 4) {
          voidRing.rotation.z += dt * 1.6;
          petStage4.rotation.y += dt * 1.1;
          voidWingL.rotation.z = 1.05 + Math.sin(t * 4.2) * 0.16;
          voidWingR.rotation.z = -1.05 - Math.sin(t * 4.2) * 0.16;
        }
        if (hackMode) {
          petBodyGroup.position.y += 0.42 + Math.sin(t * 2.8) * 0.07;
          petRig.rotation.y = -0.18;
        } else {
          petRig.rotation.y = -0.52;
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
          cutscene = null;
          syncPetVisualStage();
          cutDialog.classList.remove('open');
          document.body.classList.remove('cutscene-active');
        }
      }
    }

    function onNodeCracked(info) {
      const hw = HW_TARGETS[activeHwIdx];
      const pet = ensurePetState(state);
      const prevStage = pet.stage;
      if (isPetUnlocked()) {
        const b = getActiveRngBonuses();
        pet.xp += Math.round((hw.bonus.petXp ? 15 : 9) * (b.petXp || 1) * (0.75 + pet.mood * 0.5));
        ensurePetState(state);
      }
      setHackExpression('CELEBRATE', 1.15);
      if (info && (info.isCrit || info.isPity || info.isNewBest || info.mut)) {
        const tag = info.isPity ? 'FATE×8 HIT!' : (info.isCrit ? 'CRIT ×2!' : (info.mut ? info.mut.name + '!' : 'NEW BEST!'));
        pushStreamLine('★ ' + tag + ' ' + (info.best ? info.best.name : hw.code) + ' <3', 'ok');
      }
      pushStreamLine(CRACK_SWEET_LINES[hw.id] || ('phew;; cracked ' + hw.code + ' (' + hw.bias + ')'), 'ok');
      if (pet.stage > prevStage) triggerPetEvolution();
      else if (isPetUnlocked() && petDrawer.classList.contains('open')) renderPetDrawer();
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
      renderPetDrawer, boopPet, feedPet, trickPet, playPet, awardPetXp, startUnlockSequence,
      setHackMode: (active) => {
        hackMode = Boolean(active);
        if (hackMode) {
          if (petDrawer.classList.contains('open')) petDrawer.classList.remove('open');
        }
        fgPetPivot.visible = !hackMode && isPetUnlocked();
        fgUpgradesPivot.visible = !hackMode;
        syncFgHitboxes();
      },
      onChestOpened: () => {
        if (!isPetUnlocked()) return;
        const pet = ensurePetState(state);
        if (pet.stage >= 1) pet.scrap += 1;
        awardPetXp(3 + Math.floor(pet.stage / 2));
        updateRngStrip();
      },
      onHackCleared: () => {
        if (!isPetUnlocked()) return;
        const pet = ensurePetState(state);
        pet.scrap += 2;
        pet.mood = Math.min(1, pet.mood + 0.08);
        if (petDrawer.classList.contains('open')) renderPetDrawer();
        updateRngStrip();
      },
      closePetDrawer: () => petDrawer.classList.remove('open'),
      getPetState: () => ensurePetState(state),
      syncFgHitboxes,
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
        if (open) {
          const dc = document.getElementById('drawer-close');
          if (dc) dc.click();
          renderPetDrawer();
        }
      },
      petRig, fgHudGroup, hwMeshes, setHackExpression, spawnHackSpark, nextSweetTalkLine, setFaceExpr: setFpeFaceExpr, setProtagonistOverlay, clearProtagonistOverlay, getFaceState, getDoll: () => fpeDoll, getMascot: () => v5Mascot, syncTheme: (pal) => {
        if (petSpark && petSpark.material && petSpark.material.userData) setPetSparkText(petSpark.material.userData.text || ':3 +XP');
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
      }, getActiveRngBonuses, trickPet, isExpressiveActive: () => (exprState === 'SWEET_TALK' || exprState === 'HACK' || exprState === 'CELEBRATE' || exprState === 'PHEW' || exprState === 'PET_WAVE')
    };
    root.RatV3World = api;
    return api;
  }

  root.initRatV3World = initV3World;
  root.RatV3Data = { HW_TARGETS, PET_STAGES, UNLOCK_DEFS, ensurePetState };
})(typeof window !== 'undefined' ? window : globalThis);
