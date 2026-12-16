import * as THREE from 'three';
import { FPEDoll, DEFAULT_PROPORTIONS } from '../../r4tmaker/src/doll.js';

// R4TMAKER protagonist: imports the exact FPEDoll model + materials/face used by r4tmaker.
// Saved RAT1 data drives parts, colours, FX, palette, pattern, pose and proportions.
const RC = (typeof window !== 'undefined' && window.RatCharacter) || null;
const FALLBACK_LOOK = RC ? RC.FALLBACK_LOOK : null;

export function createCatgirlPlayer(scene) {
  const glitchUniforms = {
    uGlitch: { value: 0.0 },
    uTime: { value: 0.0 }
  };

  const playerRoot = new THREE.Group();
  scene.add(playerRoot);

  const coreDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  const coreRing = new THREE.Mesh(
    new THREE.RingGeometry(0.17, 0.24, 12),
    new THREE.MeshBasicMaterial({ color: 0xff1e38, side: THREE.DoubleSide })
  );
  coreDot.visible = false;
  coreRing.visible = false;
  playerRoot.add(coreDot, coreRing);

  const splatStarsGroup = new THREE.Group();
  splatStarsGroup.visible = false;
  playerRoot.add(splatStarsGroup);
  const splatStars = [];
  const starGeo = new THREE.OctahedronGeometry(0.18, 0);
  const starMat = new THREE.MeshBasicMaterial({ color: 0xffd84d });
  const starOutMat = new THREE.MeshBasicMaterial({ color: 0x14151c, side: THREE.BackSide });
  for (let i = 0; i < 6; i++) {
    const st = new THREE.Mesh(starGeo, starMat);
    const so = new THREE.Mesh(starGeo, starOutMat);
    so.scale.setScalar(1.25);
    st.add(so);
    splatStarsGroup.add(st);
    splatStars.push(st);
  }

  const root = new THREE.Group();
  playerRoot.add(root);

  // The old f4ll body was centred near root origin; FPEDoll stands on y=0, so put its
  // feet on the platform surface (playerRoot sits 1.05 above the platform top).
  const modelGroup = new THREE.Group();
  modelGroup.scale.setScalar(0.92);
  modelGroup.position.y = -1.05;
  root.add(modelGroup);

  const maneSpring = { angle: 0, vel: 0 };
  const tailDummy = new THREE.Object3D();
  let ratLook = RC ? RC.resolve(RC.load()) : FALLBACK_LOOK;
  let doll = null;

  function applyLookToDoll(look) {
    const L = look || ratLook || FALLBACK_LOOK;
    const data = (L && L.data) || (RC ? RC.defaultData() : null);
    if (!doll || !RC || !data) return;
    // Same wiring as r4tmaker applyCharacter(): shared tables + shared codec data.
    doll.config = { ...RC.DEFAULT_CONFIG, ...(data.cfg || {}) };
    doll.tone = RC.BODY_TONES.find((t) => t.id === doll.config.body) || RC.BODY_TONES[0];
    const styleIndex = Math.max(0, RC.SHADER_IDS.indexOf(data.fx));
    const paletteIndex = Math.max(0, RC.PALETTES.findIndex((p) => p.id === data.pal));
    doll.colors = JSON.parse(JSON.stringify(data.colors || {}));
    doll.proportions = { ...DEFAULT_PROPORTIONS, ...(data.props || {}) };
    doll.setPose(data.pose || 'stand');
    doll.applyLook(styleIndex, paletteIndex);
    doll.setPattern(Math.max(0, RC.PATTERN_IDS.indexOf(data.pat)));
    doll.rebuild();
    doll.refreshFace(true);
    doll.setRigVisible(false);
    if (doll.J.body) doll.J.body.userData.restY = doll.J.body.position.y;
  }

  if (RC) {
    doll = new FPEDoll();
    modelGroup.add(doll.root);
    applyLookToDoll(ratLook);
  }

  function rebuild(nextLook) {
    ratLook = nextLook || (RC ? RC.resolve(RC.load()) : ratLook);
    // Reuse the doll: FPEDoll.rebuild() disposes old geometries; shared materials stay.
    applyLookToDoll(ratLook);
  }
  if (RC && RC.subscribe) {
    RC.subscribe((look) => {
      if (look && (!ratLook || look.key !== ratLook.key)) rebuild(look);
    });
  }

  // Rig facade: main.js drives these joints for walking, falling and splat poses.
  function legList() {
    if (!doll) return [];
    const d = doll;
    return [
      { side: -1, get hip() { return d.J.legL; }, get knee() { return d.J.kneeL; } },
      { side: 1, get hip() { return d.J.legR; }, get knee() { return d.J.kneeR; } }
    ];
  }
  function armList() {
    if (!doll) return [];
    const d = doll;
    return [
      { side: -1, get shoulder() { return d.J.armL; }, get elbow() { return d.J.elbowL; } },
      { side: 1, get shoulder() { return d.J.armR; }, get elbow() { return d.J.elbowR; } }
    ];
  }
  const rig = {
    get pelvisPivot() { return doll ? doll.J.body : root; },
    get skirtPivot() { return doll ? doll.J.skirt : root; },
    get spinePivot() { return doll ? doll.J.torso : root; },
    get neckPivot() { return doll ? doll.J.head : root; },
    get headPivot() { return doll ? doll.J.head : root; },
    get backManePivot() { return doll && doll.heroParts.mane ? doll.heroParts.mane : root; },
    get earL() { return doll && doll.heroParts.ears[0] ? doll.heroParts.ears[0] : tailDummy; },
    get earR() { return doll && doll.heroParts.ears[1] ? doll.heroParts.ears[1] : tailDummy; },
    get tailPivot() { return tailDummy; },
    get legs() { return legList(); },
    get arms() { return armList(); }
  };

  return {
    playerRoot,
    root,
    coreDot,
    coreRing,
    splatStarsGroup,
    splatStars,
    glitchUniforms,
    get pelvisPivot() { return rig.pelvisPivot; },
    get skirtPivot() { return rig.skirtPivot; },
    get spinePivot() { return rig.spinePivot; },
    get neckPivot() { return rig.neckPivot; },
    get headPivot() { return rig.headPivot; },
    get backManePivot() { return rig.backManePivot; },
    get earL() { return rig.earL; },
    get earR() { return rig.earR; },
    get tailPivot() { return rig.tailPivot; },
    get legs() { return rig.legs; },
    get arms() { return rig.arms; },
    get doll() { return doll; },
    maneSpring,
    update(t, dt) {
      // r4tmaker update(): shader time, saved pose, idle sway, blink, ears, mane and skirt.
      if (doll) doll.update(t, dt);
    },
    applyZoneContrast(zoneIdx) {
      if (!coreRing || !coreRing.material) return;
      if (zoneIdx === 0 || zoneIdx === 3) coreRing.material.color.setHex(0xff2442);
      else if (zoneIdx === 1) coreRing.material.color.setHex(0xffd84d);
      else coreRing.material.color.setHex(0x2ce6ff);
    },
    resetPose() {
      root.scale.set(1, 1, 1);
      root.rotation.set(0, 0, 0);
      root.position.set(0, 0, 0);
      maneSpring.angle = 0;
      maneSpring.vel = 0;
      if (doll) {
        if (doll.J.body && doll.J.body.userData.restY !== undefined) {
          doll.J.body.position.y = doll.J.body.userData.restY;
        }
        doll.applyPoseImmediately();
      }
      splatStarsGroup.visible = false;
      coreDot.visible = false;
      coreRing.visible = false;
      glitchUniforms.uGlitch.value = 0.0;
    },
    setSplatPose() {
      root.rotation.set(0, 0, 0);
      root.scale.set(1.48, 1.38, 0.16);
      if (doll) {
        const J = doll.J;
        if (J.head) J.head.rotation.set(0.12, 0, 0.32);
        if (J.armL) J.armL.rotation.set(0, 0, -1.45);
        if (J.armR) J.armR.rotation.set(0, 0, 1.45);
        if (J.elbowL) J.elbowL.rotation.set(0, 0, 0);
        if (J.elbowR) J.elbowR.rotation.set(0, 0, 0);
        if (J.legL) J.legL.rotation.set(0, 0, -0.65);
        if (J.legR) J.legR.rotation.set(0, 0, 0.65);
        if (J.kneeL) J.kneeL.rotation.set(0, 0, 0);
        if (J.kneeR) J.kneeR.rotation.set(0, 0, 0);
      }
      splatStarsGroup.visible = true;
      glitchUniforms.uGlitch.value = 0.0;
    }
  };
}
