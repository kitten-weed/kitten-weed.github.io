import * as THREE from 'three';
import {
  BODY_TONES,
  MAT,
  PALETTES,
  SHADER_MODES,
  SHARED,
  applyLook,
  setPattern,
  makeThickPart,
  updateShaderTime,
  FACE_VERT,
  FACE_FRAG,
} from './materials.js';
import { EYE_STYLES, MOUTH_STYLES, drawFace } from './face.js';

// Part names, ids, defaults and limits all come from the shared character module.
const RC = (typeof window !== 'undefined' && window.RatCharacter) || null;
if (!RC) throw new Error('Shared rat-character.js must load before r4tmaker modules');
export const HAIR_STYLES = RC.PART_ITEMS.hair;
export const TOP_STYLES = RC.PART_ITEMS.top;
export const BOTTOM_STYLES = RC.PART_ITEMS.bottom;
export const HAND_STYLES = RC.PART_ITEMS.hands;
export const SHOE_STYLES = RC.PART_ITEMS.shoes;
export const ACCESSORY_STYLES = RC.PART_ITEMS.accessory;
export const POSE_STYLES = RC.POSE_STYLES;
export const DEFAULT_CONFIG = RC.DEFAULT_CONFIG;

export const PART_GROUPS = [
  { id: 'body', label: 'BODY TONE', items: BODY_TONES },
  { id: 'eyes', label: 'EYES / EXPRESSION', items: RC.PART_ITEMS.eyes },
  { id: 'mouth', label: 'MOUTH', items: RC.PART_ITEMS.mouth },
  { id: 'hair', label: 'HAIR', items: HAIR_STYLES },
  { id: 'top', label: 'TOP', items: TOP_STYLES },
  { id: 'bottom', label: 'BOTTOM', items: BOTTOM_STYLES },
  { id: 'hands', label: 'HANDS', items: HAND_STYLES },
  { id: 'shoes', label: 'SHOES', items: SHOE_STYLES },
  { id: 'accessory', label: 'ACCESSORY', items: ACCESSORY_STYLES },
];

// Body proportions. Every value is a multiplier around 1.
export const PROPORTIONS = RC.PROPORTIONS;
export const DEFAULT_PROPORTIONS = Object.fromEntries(PROPORTIONS.map((p) => [p.id, p.def]));

export function clampProportion(id, value) {
  const lim = RC.PROP_LIMITS[id];
  if (!lim) return 1;
  const v = Number(value);
  if (!Number.isFinite(v)) return 1;
  const stepped = Math.round(v / lim[2]) * lim[2];
  return Number(Math.max(lim[0], Math.min(lim[1], stepped)).toFixed(3));
}

// Pose targets are absolute joint rotations. Shoulders rest at ±0.32 rad like
// the v6.0.3 V5 hero mascot.
const POSES = {
  // Silhouette-first stand: asymmetric shoulders, popped hip, tilted head.
  stand: {
    body: [0, 0.09, 0.042],
    torso: [0, -0.08, -0.05],
    head: [0.01, -0.05, 0.05],
    armL: [0.04, 0, -0.38],
    elbowL: [0, 0, 0.08],
    wristL: [0, 0, 0.05],
    armR: [-0.02, 0, 0.4],
    elbowR: [0, 0, -0.1],
    wristR: [0, 0, -0.05],
    legL: [-0.02, 0, -0.075],
    kneeL: [0.07, 0, 0],
    ankleL: [-0.03, 0, 0],
    legR: [0.04, 0, 0.155],
    kneeR: [0.18, 0, 0],
    ankleR: [-0.1, 0, 0],
  },
  // Hand-on-hip editorial pose: chin down, shoulder line long, hip out.
  look: {
    body: [0, -0.1, 0.04],
    torso: [0, 0.14, -0.055],
    head: [0.02, -0.26, 0.068],
    armL: [0.04, 0, -0.47],
    elbowL: [0.08, 0, 0.3],
    wristL: [0, 0, 0.08],
    armR: [-0.05, 0, 0.74],
    elbowR: [0, 0, 1.64],
    wristR: [0, 0, 0.15],
    legL: [-0.03, 0, -0.1],
    kneeL: [0.08, 0, 0],
    ankleL: [-0.05, 0, 0],
    legR: [0.05, 0, 0.2],
    kneeR: [0.26, 0, 0],
    ankleR: [-0.14, 0, 0],
  },
  wave: {
    body: [0, -0.04, 0],
    torso: [0, -0.1, -0.03],
    head: [0, 0.08, -0.07],
    armL: [0, 0, -0.34],
    elbowL: [0, 0, 0.08],
    wristL: [0, 0, 0],
    armR: [-0.28, 0, 2.02],
    elbowR: [0, 0, 0.68],
    wristR: [0, 0, 0.18],
    legL: [0, 0, -0.04],
    kneeL: [0, 0, 0],
    ankleL: [0, 0, 0],
    legR: [0, 0, 0.04],
    kneeR: [0, 0, 0],
    ankleR: [0, 0, 0],
  },
  peace: {
    body: [0, 0.08, 0.018],
    torso: [0, 0.12, 0.04],
    head: [0, -0.1, 0.08],
    armL: [-0.25, 0, -0.55],
    elbowL: [-0.62, 0, 1.35],
    wristL: [0, 0, 0],
    armR: [0, 0, 2.5],
    elbowR: [0, 0, 1.25],
    wristR: [0, 0, 0],
    legL: [-0.06, 0, -0.06],
    kneeL: [0.08, 0, 0],
    ankleL: [0, 0, 0],
    legR: [0.04, 0, 0.10],
    kneeR: [0.16, 0, 0],
    ankleR: [-0.1, 0, 0],
  },
  point: {
    body: [0, 0.1, 0.012],
    torso: [0, 0.15, 0],
    head: [0, 0.2, -0.04],
    armL: [0, 0, -0.32],
    elbowL: [0, 0, 0.09],
    wristL: [0, 0, 0],
    armR: [0, 0, 1.45],
    elbowR: [0, 0, -0.08],
    wristR: [0, 0, 0],
    legL: [0, 0, -0.04],
    kneeL: [0, 0, 0],
    ankleL: [0, 0, 0],
    legR: [0, 0, 0.06],
    kneeR: [0, 0, 0],
    ankleR: [0, 0, 0],
  },
  sass: {
    body: [0, -0.12, 0.032],
    torso: [0, -0.1, 0.08],
    head: [0, -0.14, -0.09],
    armL: [0, 0, -0.58],
    elbowL: [0, 0, 1.36],
    wristL: [0, 0, 0],
    armR: [0, 0, 0.36],
    elbowR: [0, 0, -0.18],
    wristR: [0, 0, 0],
    legL: [0, 0, -0.07],
    kneeL: [0, 0, 0],
    ankleL: [0, 0, 0],
    legR: [0.02, 0, 0.19],
    kneeR: [0.15, 0, 0],
    ankleR: [-0.08, 0, 0],
  },
  // Clasped-hands devotional pose: shoulders rolled in, hands meet at the chest, chin dipped.
  pray: {
    body: [0, 0.04, 0.022],
    torso: [0.04, 0.02, -0.024],
    head: [0.12, -0.06, 0.045],
    armL: [-0.36, 0.02, 0.14],
    elbowL: [-1.28, 0.2, 0.72],
    wristL: [-0.2, 0, 0.16],
    armR: [-0.36, -0.02, -0.14],
    elbowR: [-1.28, -0.2, -0.72],
    wristR: [-0.2, 0, -0.16],
    legL: [-0.02, 0, -0.035],
    kneeL: [0.04, 0, 0],
    ankleL: [-0.02, 0, 0],
    legR: [0.03, 0, 0.07],
    kneeR: [0.08, 0, 0],
    ankleR: [-0.04, 0, 0],
  },
  shy: {
    body: [0, 0.03, 0],
    torso: [0.1, 0, 0],
    head: [0.16, -0.1, 0.07],
    armL: [-0.5, 0, -0.24],
    elbowL: [-0.95, 0, 1.12],
    wristL: [0, 0, 0],
    armR: [-0.5, 0, 0.24],
    elbowR: [-0.95, 0, -1.12],
    wristR: [0, 0, 0],
    legL: [0.03, 0, -0.03],
    kneeL: [-0.1, 0, 0],
    ankleL: [0.07, 0, 0],
    legR: [0.03, 0, 0.03],
    kneeR: [-0.1, 0, 0],
    ankleR: [0.07, 0, 0],
  },
};

// ---------- v6.0.3 rat-v3-world V5 hero silhouette data ----------
const V5_TORSO_PTS = [
  [-0.14, 0.00],
  [-0.30, 0.28],
  [-0.19, 0.52],
  [-0.10, 0.52],
  [0.00, 0.34],
  [0.10, 0.52],
  [0.19, 0.52],
  [0.30, 0.28],
  [0.14, 0.00],
];

const V5_FRONT_HAIR = [
  [-0.48, 0.54], [-0.22, 0.76], [0.22, 0.76], [0.48, 0.54],
  [0.84, 0.56], [0.68, 0.38], [0.88, 0.26], [0.54, 0.14],
  [0.62, -0.22], [0.40, 0.04], [0.34, 0.42], [0.16, 0.46],
  [0.00, 0.26], [-0.16, 0.46], [-0.34, 0.42], [-0.40, 0.04],
  [-0.62, -0.22], [-0.54, 0.14], [-0.88, 0.26], [-0.68, 0.38], [-0.84, 0.56],
];

const V5_BACK_MANE = [
  [-0.32, 0.78], [0.32, 0.78], [0.56, 0.54], [0.96, 0.48],
  [0.76, 0.24], [1.04, 0.02], [0.80, -0.22], [0.96, -0.46],
  [0.66, -0.58], [0.74, -0.88], [0.36, -0.76], [0.28, -1.02],
  [0.00, -0.86], [-0.28, -1.02], [-0.36, -0.76], [-0.74, -0.88],
  [-0.66, -0.58], [-0.96, -0.46], [-0.80, -0.22], [-1.04, 0.02],
  [-0.76, 0.24], [-0.96, 0.48], [-0.56, 0.54],
];

const BOB_FRONT = [
  [-0.46, 0.52], [-0.22, 0.74], [0.22, 0.74], [0.46, 0.52],
  [0.80, 0.54], [0.66, 0.36], [0.62, 0.14], [0.40, 0.18],
  [0.34, 0.40], [0.16, 0.42], [0.00, 0.30], [-0.16, 0.42],
  [-0.34, 0.40], [-0.40, 0.18], [-0.62, 0.14], [-0.66, 0.36], [-0.80, 0.54],
];

const BOB_BACK = [
  [-0.22, 0.74], [0.22, 0.74], [0.58, 0.50], [0.72, 0.05],
  [0.68, -0.42], [0.42, -0.70], [0.00, -0.76], [-0.42, -0.70],
  [-0.68, -0.42], [-0.72, 0.05], [-0.58, 0.50],
];

const HIME_FRONT = [
  [-0.44, 0.54], [-0.22, 0.74], [0.22, 0.74], [0.44, 0.54],
  [0.58, 0.44], [0.56, -0.30], [0.38, -0.34], [0.34, 0.34],
  [0.16, 0.40], [0.00, 0.30], [-0.16, 0.40], [-0.34, 0.34],
  [-0.38, -0.34], [-0.56, -0.30], [-0.58, 0.44],
];

const HIME_BACK = [
  [-0.56, 0.64], [0.56, 0.64], [0.62, 0.36], [0.5, -0.98],
  [0.39, -0.86], [0.26, -1.02], [0.11, -0.9], [0.00, -1.06],
  [-0.11, -0.9], [-0.26, -1.02], [-0.39, -0.86], [-0.5, -0.98], [-0.62, 0.36],
];

const MOP_FRONT = [
  [-0.44, 0.52], [-0.20, 0.76], [0.20, 0.76], [0.44, 0.52],
  [0.74, 0.50], [0.62, 0.30], [0.70, 0.12], [0.48, 0.06],
  [0.52, -0.24], [0.36, 0.02], [0.32, 0.40], [0.15, 0.42],
  [0.00, 0.24], [-0.15, 0.42], [-0.32, 0.40], [-0.36, 0.02],
  [-0.52, -0.24], [-0.48, 0.06], [-0.70, 0.12], [-0.62, 0.30], [-0.74, 0.50],
];

const PONYTAIL_PTS = [
  [0.00, 0.35], [0.16, 0.30], [0.34, 0.06], [0.36, -0.28],
  [0.22, -0.62], [0.10, -0.20], [0.02, 0.06],
];

function scalePts(pts, sx, sy = sx, ox = 0, oy = 0) {
  return pts.map(([x, y]) => [x * sx + ox, y * sy + oy]);
}

function lerpAngle(cur, tgt, k) {
  return cur + (tgt - cur) * Math.min(1, k);
}

// Bounding box that ignores the given roots (used to ground the doll on her
// feet, so oversized gloves do not lift her off the floor).
function measureBox(root, skipRoots) {
  const skip = new Set(skipRoots);
  const box = new THREE.Box3();
  const tmp = new THREE.Box3();
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    let p = o;
    while (p && p !== root) {
      if (skip.has(p)) return;
      p = p.parent;
    }
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    tmp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    box.union(tmp);
  });
  return box;
}

// ---------- geometry helpers ----------
function addMesh(parent, geo, mat, pos, rot, scale) {
  const m = new THREE.Mesh(geo, mat);
  if (pos) m.position.set(pos[0], pos[1], pos[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  if (scale) {
    if (Array.isArray(scale)) m.scale.set(scale[0], scale[1], scale[2]);
    else m.scale.setScalar(scale);
  }
  m.frustumCulled = false;
  parent.add(m);
  return m;
}

function addThick(parent, geo, fillMat, outMat, pos, rot, scale, wire = false) {
  const part = makeThickPart(geo, fillMat, outMat, wire);
  if (pos) part.position.set(pos[0], pos[1], pos[2]);
  if (rot) part.rotation.set(rot[0], rot[1], rot[2]);
  if (scale) {
    if (Array.isArray(scale)) part.scale.set(scale[0], scale[1], scale[2]);
    else part.scale.setScalar(scale);
  }
  parent.add(part);
  return part;
}

function tubeMesh(parent, pts, radius = 0.01, mat = MAT.lineAccent, segs = 12) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, radius, 5, false), mat);
  m.frustumCulled = false;
  parent.add(m);
  return m;
}

function starShapeGeo(outer = 0.17, inner = 0.075, depth = 0.055) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
    const r = i % 2 === 0 ? outer : inner;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 });
  geo.center();
  return geo;
}


// Extruded 2D cutout in the V5 hero paper-doll language.
function ext2D(pts, df, db, fillMat, outMat) {
  const sh = new THREE.Shape();
  sh.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: df + db,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.02,
    bevelSegments: 1,
    curveSegments: 2,
  });
  geo.translate(0, 0, -db);
  geo.computeVertexNormals();
  return pPart(geo, fillMat, outMat, false);
}

function pPart(geo, fillMat, outMat, wire = false) {
  const g = new THREE.Group();
  const fill = new THREE.Mesh(geo, fillMat);
  fill.frustumCulled = false;
  g.add(fill);
  if (outMat) {
    const out = new THREE.Mesh(geo, outMat);
    out.frustumCulled = false;
    g.add(out);
  }
  if (wire) {
    const w = new THREE.Mesh(geo, MAT.heroWire);
    w.scale.setScalar(1.02);
    w.frustumCulled = false;
    g.add(w);
  }
  return g;
}

// ---------- flat gloves: forearm + glove as one rigged cutout ----------
// Each arm gets one extruded silhouette from the elbow to the fingertips.
// It is parented to the wrist joint (child of the elbow), so the whole piece
// follows the arm and bends at the elbow and at the wrist.
const GLOVE_TOP = 0.405;
const GLOVE_ELBOW_Y = 0.38;
const GLOVE_OVERLAP = 0.025;

const GLOVE_CUFF = [
  [-0.175, 0.02], [-0.21, 0.06], [-0.18, 0.13], [-0.115, 0.27], [-0.085, GLOVE_ELBOW_Y],
  [0, GLOVE_TOP],
  [0.085, GLOVE_ELBOW_Y], [0.115, 0.27], [0.18, 0.13], [0.21, 0.06], [0.175, 0.02],
];

// Hand outlines in wrist-local space. Points run from the left wrist around
// the fingers back to the right wrist. The thumb sits on +x and is mirrored
// for each arm so it always faces the body.
// Soft, rounded silhouettes: short fingers, full palms, same point counts as
// before so the mesh cost does not grow.
const GLOVE_SHAPES = {
  claws: [
    [-0.18, -0.01], [-0.24, -0.08], [-0.265, -0.20], [-0.255, -0.29], [-0.25, -0.45], [-0.13, -0.355],
    [0.0, -0.56], [0.13, -0.355], [0.25, -0.45], [0.255, -0.29], [0.265, -0.20], [0.24, -0.08], [0.18, -0.01],
  ],
  round: [
    [-0.175, -0.01], [-0.24, -0.07], [-0.28, -0.19], [-0.275, -0.31], [-0.205, -0.41], [-0.065, -0.465],
    [0.085, -0.455], [0.195, -0.40], [0.295, -0.315], [0.315, -0.195], [0.275, -0.09], [0.205, -0.04], [0.175, -0.01],
  ],
  boxy: [
    [-0.175, -0.01], [-0.24, -0.05], [-0.25, -0.15], [-0.25, -0.25], [-0.25, -0.36], [-0.18, -0.36], [-0.18, -0.25],
    [-0.115, -0.25], [-0.115, -0.42], [-0.045, -0.42], [-0.045, -0.25], [0.02, -0.25], [0.02, -0.42], [0.09, -0.42],
    [0.09, -0.25], [0.155, -0.25], [0.155, -0.36], [0.225, -0.36], [0.225, -0.25], [0.225, -0.185], [0.29, -0.205],
    [0.29, -0.08], [0.20, -0.03], [0.175, -0.01],
  ],
  sharp: [
    [-0.175, -0.01], [-0.22, -0.07], [-0.235, -0.19], [-0.23, -0.27], [-0.25, -0.37], [-0.21, -0.47], [-0.13, -0.31],
    [-0.10, -0.31], [-0.085, -0.37], [-0.05, -0.53], [0.0, -0.31], [0.035, -0.31], [0.06, -0.37], [0.11, -0.51],
    [0.14, -0.30], [0.175, -0.33], [0.27, -0.42], [0.235, -0.22], [0.215, -0.08], [0.175, -0.01],
  ],
  baby: [
    [-0.165, -0.01], [-0.225, -0.07], [-0.255, -0.19], [-0.25, -0.29], [-0.245, -0.36], [-0.18, -0.395], [-0.13, -0.35],
    [-0.11, -0.30], [-0.075, -0.34], [-0.025, -0.405], [0.045, -0.405], [0.085, -0.345], [0.095, -0.30], [0.135, -0.33],
    [0.19, -0.385], [0.245, -0.34], [0.265, -0.25], [0.315, -0.185], [0.30, -0.09], [0.195, -0.04], [0.165, -0.01],
  ],
  paw: [
    [-0.17, -0.01], [-0.235, -0.07], [-0.27, -0.19], [-0.275, -0.31], [-0.275, -0.40], [-0.215, -0.465], [-0.145, -0.445],
    [-0.13, -0.35], [-0.06, -0.35], [-0.04, -0.48], [0.04, -0.48], [0.06, -0.35], [0.13, -0.35], [0.145, -0.445],
    [0.215, -0.465], [0.275, -0.40], [0.275, -0.31], [0.27, -0.19], [0.235, -0.07], [0.17, -0.01],
  ],
  // Robot: one blocky two-prong clamp with a snug bridge.
  robot: [
    [-0.175, -0.01], [-0.24, -0.045], [-0.25, -0.11], [-0.25, -0.43], [-0.115, -0.43], [-0.105, -0.22],
    [0.105, -0.22], [0.115, -0.43], [0.25, -0.43], [0.25, -0.11], [0.24, -0.045], [0.175, -0.01],
  ],
  slender: [
    [-0.17, -0.01], [-0.21, -0.07], [-0.225, -0.19], [-0.225, -0.28], [-0.22, -0.47], [-0.115, -0.29], [-0.04, -0.29],
    [-0.045, -0.53], [0.06, -0.29], [0.12, -0.29], [0.14, -0.50], [0.225, -0.31], [0.245, -0.27], [0.33, -0.19],
    [0.30, -0.09], [0.205, -0.04], [0.17, -0.01],
  ],
  burnt: [
    [-0.165, -0.01], [-0.23, -0.08], [-0.25, -0.21], [-0.245, -0.29], [-0.27, -0.38], [-0.225, -0.49], [-0.135, -0.345],
    [-0.115, -0.30], [-0.08, -0.37], [0.015, -0.54], [0.075, -0.36], [0.09, -0.30], [0.11, -0.30], [0.16, -0.38],
    [0.245, -0.46], [0.255, -0.33], [0.25, -0.21], [0.23, -0.08], [0.165, -0.01],
  ],
};

function circlePts(cx, cy, r, n = 12) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

function ellipsePts(cx, cy, rx, ry, n = 14) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return pts;
}

function extFlat(pts, depth, fillMat) {
  const sh = new THREE.Shape();
  sh.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 1 });
  geo.translate(0, 0, -depth / 2);
  const mesh = new THREE.Mesh(geo, fillMat);
  mesh.frustumCulled = false;
  return mesh;
}

function buildGlove(handId, side, m) {
  const g = new THREE.Group();
  const { ink, red, outW, outS } = m;
  const mx = -side; // thumb side faces the body
  const wrap = (pts) => pts.map(([x, y]) => [x * mx, y]);
  const detail = (pts, mat) => {
    const mesh = extFlat(wrap(pts), 0.026, mat);
    mesh.position.z = 0.09;
    g.add(mesh);
    return mesh;
  };

  const id = GLOVE_SHAPES[handId] ? handId : 'round';
  const outline = wrap([...GLOVE_CUFF, ...GLOVE_SHAPES[id].slice().reverse()]);
  g.add(ext2D(outline, 0.055, 0.055, ink, outS || outW));

  // No surface marks: the glove is one clean cut. The paw is the only style
  // that carries inner shapes (four solid pads).
  if (id === 'paw') {
    detail(circlePts(-0.20, -0.40, 0.038, 10), red);
    detail(circlePts(0, -0.415, 0.046, 10), red);
    detail(circlePts(0.20, -0.40, 0.038, 10), red);
    detail(ellipsePts(0, -0.205, 0.11, 0.075, 14), red);
  }
  return g;
}

// ---------- optional shoes ----------
// Minimal cutout shoes: a sole and one or two bold upper shapes.
function buildShoe(shoeId, side, ankle, knee) {
  switch (shoeId) {
    case 'sneaker': {
      // Chunky sneaker: light sole, dark upper, light toe cap.
      addThick(ankle, new THREE.BoxGeometry(0.215, 0.065, 0.40), MAT.paper, MAT.outlineDark, [0, -0.085, 0.07]);
      addThick(ankle, new THREE.BoxGeometry(0.19, 0.125, 0.31), MAT.ink, MAT.outlineLight, [0, -0.01, 0.045]);
      addThick(ankle, new THREE.SphereGeometry(0.088, 10, 8), MAT.paper, MAT.outlineDark, [0, -0.025, 0.20], null, [1.02, 0.68, 1.0]);
      break;
    }
    case 'boot': {
      // Platform boot: dark shaft, red cuff, light platform, round dark toe.
      addThick(knee, new THREE.CylinderGeometry(0.145, 0.16, 0.38, 12), MAT.ink, MAT.outlineLight, [0, -0.11, 0.01]);
      addThick(knee, new THREE.TorusGeometry(0.148, 0.03, 6, 16), MAT.signal, MAT.outlineSignal, [0, -0.02, 0.01], [Math.PI / 2, 0, 0]);
      addThick(ankle, new THREE.BoxGeometry(0.23, 0.085, 0.40), MAT.paper, MAT.outlineDark, [0, -0.11, 0.06]);
      addThick(ankle, new THREE.SphereGeometry(0.115, 12, 9), MAT.ink, MAT.outlineLight, [0, -0.005, 0.07], null, [1.0, 0.78, 1.42]);
      break;
    }
    case 'loafer': {
      // Loafer: dark body and one light strap across the top.
      addThick(ankle, new THREE.BoxGeometry(0.195, 0.085, 0.36), MAT.ink, MAT.outlineLight, [0, -0.055, 0.07]);
      addThick(ankle, new THREE.SphereGeometry(0.098, 10, 8), MAT.ink, MAT.outlineLight, [0, -0.025, 0.15], null, [1.0, 0.70, 1.30]);
      addThick(ankle, new THREE.BoxGeometry(0.16, 0.04, 0.07), MAT.paper, MAT.outlineDark, [0, 0.02, 0.06]);
      break;
    }
    case 'skate': {
      // Roller skate: dark boot on a light plate with four red wheels.
      addThick(ankle, new THREE.BoxGeometry(0.20, 0.05, 0.36), MAT.paper, MAT.outlineDark, [0, -0.075, 0.05]);
      addThick(ankle, new THREE.SphereGeometry(0.108, 12, 9), MAT.ink, MAT.outlineLight, [0, 0.015, 0.055], null, [0.95, 0.86, 1.40]);
      for (const z of [0.17, -0.02]) {
        addThick(ankle, new THREE.CylinderGeometry(0.05, 0.05, 0.055, 10), MAT.signal, MAT.outlineSignal, [-0.108, -0.125, z], [0, 0, Math.PI / 2]);
        addThick(ankle, new THREE.CylinderGeometry(0.05, 0.05, 0.055, 10), MAT.signal, MAT.outlineSignal, [0.108, -0.125, z], [0, 0, Math.PI / 2]);
      }
      break;
    }
    default: {
      // Mary Jane: one round dark shoe and one red strap.
      addThick(ankle, new THREE.SphereGeometry(0.108, 12, 10), MAT.ink, MAT.outlineLight, [0, -0.012, 0.055], null, [0.95, 0.74, 1.38]);
      addThick(ankle, new THREE.TorusGeometry(0.095, 0.028, 6, 16), MAT.signal, MAT.outlineSignal, [0, 0.045, 0.01], [Math.PI / 2, 0, 0]);
      break;
    }
  }
}

// ---------- the V5 hero paper doll ----------
export class FPEDoll {
  constructor() {
    this.root = new THREE.Group();
    this.root.name = 'FPE_DOLL_v6_0_3_V5_HERO';
    this.config = { ...DEFAULT_CONFIG };
    this.proportions = { ...DEFAULT_PROPORTIONS };
    this.colors = {};
    this._ovMats = new Map();
    this._slotRoots = {};
    this.pose = 'stand';
    this.poseName = 'STAND';
    this.styleIndex = 0;
    this.paletteIndex = 0;
    this.tone = BODY_TONES[0];
    this.palette = PALETTES[0];
    this.style = SHADER_MODES[0];
    this.J = {};
    this.heroParts = { root: null, ears: [], mane: null, skirt: null, face: null };
    this.floating = [];
    this.hairTails = [];
    this._jointCur = {};
    this.lastBlink = false;
    this.blinkTimer = 0;
    this.nextBlink = 3.4;
    this.earTwitchL = 0;
    this.earTwitchR = 0;
    this.nextEarTwitch = 2.2;
    this.maneRotZ = 0;
    this.maneVelZ = 0;
    this.skirtRotZ = 0;
    this.skirtVelZ = 0;
    this.rootBaseY = 0;
    this.height = 2.65;
    this.elapsed = 0;

    this.faceCanvas = document.createElement('canvas');
    this.faceCanvas.width = 512;
    this.faceCanvas.height = 384;
    this.faceTex = new THREE.CanvasTexture(this.faceCanvas);
    this.faceTex.magFilter = THREE.NearestFilter;
    this.faceTex.minFilter = THREE.NearestFilter;
    this.faceTex.colorSpace = THREE.SRGBColorSpace;
    this.faceMat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: this.faceTex },
        uTime: SHARED.uTime,
        uStyle: SHARED.uStyle,
      },
      vertexShader: FACE_VERT,
      fragmentShader: FACE_FRAG,
      transparent: true,
      depthWrite: false,
    });

    this.rigLines = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: '#8ff7ff', depthTest: false, transparent: true, opacity: 0.95 })
    );
    this.rigLines.renderOrder = 999;
    this.rigLines.frustumCulled = false;
    this.rigDots = new THREE.Points(
      new THREE.BufferGeometry(),
      new THREE.PointsMaterial({ color: '#ff4860', size: 7, sizeAttenuation: false, depthTest: false, transparent: true })
    );
    this.rigDots.renderOrder = 1000;
    this.rigDots.frustumCulled = false;
    this.rigVisible = false;
    this.rigLines.visible = false;
    this.rigDots.visible = false;
    this.reactT = 0;
    this.reactAmp = 0;
    this.reactDir = 1;
    this.patternIndex = 0;

    this.links = [
      ['body', 'torso'],
      ['torso', 'head'],
      ['head', 'earL'],
      ['head', 'earR'],
      ['head', 'mane'],
      ['torso', 'armL'], ['armL', 'elbowL'], ['elbowL', 'wristL'],
      ['torso', 'armR'], ['armR', 'elbowR'], ['elbowR', 'wristR'],
      ['body', 'legL'], ['legL', 'kneeL'], ['kneeL', 'ankleL'],
      ['body', 'legR'], ['legR', 'kneeR'], ['kneeR', 'ankleR'],
      ['body', 'skirt'],
    ];
    this.dotKeys = [
      'body', 'torso', 'head', 'earL', 'earR', 'mane', 'skirt',
      'armL', 'elbowL', 'wristL', 'armR', 'elbowR', 'wristR',
      'legL', 'kneeL', 'ankleL', 'legR', 'kneeR', 'ankleR',
    ];

    this.applyLook(1, 0);
    this.rebuild();
  }

  applyLook(styleIndex, paletteIndex) {
    this.styleIndex = styleIndex;
    this.paletteIndex = paletteIndex;
    this.style = SHADER_MODES[styleIndex] || SHADER_MODES[0];
    this.palette = PALETTES[paletteIndex] || PALETTES[0];
    this.tone = BODY_TONES.find((t) => t.id === this.config.body) || BODY_TONES[0];
    applyLook({ styleIndex, paletteIndex, tone: this.tone });
    this._syncOverrideMats();
    this.refreshFace();
  }

  refreshFace(force = false) {
    const pal = { ...this.palette };
    const eyeC = this.colors.face?.eye || this.colors.overall?.eye;
    const shadowC = this.colors.face?.eyeshadow || this.colors.overall?.eyeshadow;
    if (eyeC) pal.g = eyeC;
    if (shadowC) pal.r = shadowC;
    drawFace(this.faceCanvas, {
      eyes: this.config.eyes,
      mouth: this.config.mouth,
      tone: this.tone,
      palette: pal,
      blink: this.lastBlink && !force,
    });
    this.faceTex.needsUpdate = true;
  }

  // ---------- per-slot colour overrides ----------
  setColorOverride(target, channel, hex) {
    if (!this.colors[target]) this.colors[target] = {};
    if (hex == null) delete this.colors[target][channel];
    else this.colors[target][channel] = hex;
    this._syncOverrideMats();
    if (channel === 'eye' || channel === 'eyeshadow' || target === 'overall') this.refreshFace(true);
  }

  clearColorOverrides() {
    this.colors = {};
    this._syncOverrideMats();
    this.refreshFace(true);
  }

  _chanColor(slotKey, channel) {
    return this.colors[slotKey]?.[channel] || this.colors.overall?.[channel] || null;
  }

  _overrideMat(base, slotKey) {
    const key = slotKey + '|' + base.uuid;
    let m = this._ovMats.get(key);
    if (!m) {
      m = base.clone();
      m.userData = { ...base.userData, baseMat: base, overrideSlot: slotKey };
      this._ovMats.set(key, m);
    }
    return m;
  }

  _syncOverrideMats() {
    for (const m of this._ovMats.values()) {
      const base = m.userData.baseMat;
      for (const k of Object.keys(base.uniforms)) {
        const bu = base.uniforms[k];
        const mu = m.uniforms[k];
        if (!mu) continue;
        if (bu.value && bu.value.isColor && mu.value && mu.value.isColor) mu.value.copy(bu.value);
        else if (typeof bu.value === 'number' && typeof mu.value === 'number') mu.value = bu.value;
      }
      const d = m.userData;
      const setFill = (hex) => {
        m.uniforms.uBase?.value.set(hex);
        if (m.uniforms.uShade) {
          const c = new THREE.Color(hex);
          const hsl = { h: 0, s: 0, l: 0 };
          c.getHSL(hsl);
          c.setHSL(hsl.h, Math.min(1, hsl.s * 0.9), Math.max(0.02, hsl.l * 0.55));
          m.uniforms.uShade.value.copy(c);
        }
      };
      if (d.fill) {
        const slot = d.slot;
        let ch = null;
        if (slot === 'ink' || slot === 'solidInk') ch = 'primary';
        else if (slot === 'paper' || slot === 'mid' || slot === 'solidAccent') ch = 'secondary';
        else if (slot === 'signal' || slot === 'solidSignal' || slot === 'solidRed') ch = 'accent';
        const hex = ch ? this._chanColor(d.overrideSlot, ch) : null;
        if (hex) setFill(hex);
        if (m.uniforms.uPatMask) {
          const lit = !(m.uniforms.uUnlit && m.uniforms.uUnlit.value > 0.5);
          m.uniforms.uPatMask.value = lit && (slot === 'ink' || (hex && ch === 'primary')) ? 1 : 0;
        }
      }
      if (m.uniforms.uSpatter) {
        const worn = ['top', 'bottom', 'hands', 'shoes', 'accessory'].includes(d.overrideSlot);
        m.uniforms.uSpatter.value = worn && d.fill ? 1 : 0;
      }
      const oc = this._chanColor(d.overrideSlot, 'outline');
      if (oc) {
        if (d.heroOutline) {
          m.uniforms.uUpper?.value.set(oc);
          m.uniforms.uLower?.value.set(oc);
        } else if (d.outline) {
          m.uniforms.uColor?.value.set(oc);
        }
      }
    }
  }

  _applyOverrides() {
    for (const [slotKey, roots] of Object.entries(this._slotRoots)) {
      for (const root of roots) {
        root.traverse((o) => {
          if (!o.isMesh || !o.material) return;
          const base = o.material;
          const ud = base.userData;
          if (!ud || !(ud.fill || ud.outline || ud.heroOutline)) return;
          if (ud.baseMat) return;
          o.material = this._overrideMat(base, slotKey);
        });
      }
    }
    this._syncOverrideMats();
  }

  setConfig(cfg) {
    this.config = { ...this.config, ...cfg };
    this.tone = BODY_TONES.find((t) => t.id === this.config.body) || BODY_TONES[0];
    applyLook({ styleIndex: this.styleIndex, paletteIndex: this.paletteIndex, tone: this.tone });
    this.rebuild();
    this.refreshFace(true);
  }

  setPart(group, id) {
    if (!(group in this.config) || this.config[group] === id) return;
    this.config[group] = id;
    if (group === 'eyes' || group === 'mouth') {
      this.refreshFace(true);
    } else if (group === 'body') {
      this.tone = BODY_TONES.find((t) => t.id === id) || BODY_TONES[0];
      applyLook({ styleIndex: this.styleIndex, paletteIndex: this.paletteIndex, tone: this.tone });
      this.rebuild();
      this.refreshFace(true);
    } else {
      this.rebuild();
    }
  }

  cyclePart(group, dir) {
    const def = PART_GROUPS.find((g) => g.id === group);
    if (!def) return;
    const idx = def.items.findIndex((it) => it.id === this.config[group]);
    const next = (idx + dir + def.items.length) % def.items.length;
    this.setPart(group, def.items[next].id);
  }

  setPose(id) {
    if (!POSES[id]) return;
    this.pose = id;
    this.poseName = (POSE_STYLES.find((p) => p.id === id) || { name: id }).name;
  }

  setRigVisible(v) {
    this.rigVisible = v;
    this.rigLines.visible = v;
    this.rigDots.visible = v;
  }

  setPattern(index) {
    setPattern(index);
    this.patternIndex = SHARED.uPattern.value;
    this._syncOverrideMats();
  }

  // Temporary reaction layer on top of the current pose (bone-arrow proportion feedback).
  react(dir = 1) {
    this.reactT = 0;
    this.reactAmp = 1.15;
    this.reactDir = dir < 0 ? -1 : 1;
  }

  setProportion(id, value) {
    const def = PROPORTIONS.find((p) => p.id === id);
    if (!def) return;
    const v = clampProportion(id, value);
    if (this.proportions[id] === v) return;
    this.proportions[id] = v;
    this.rebuild();
  }

  setProportions(values) {
    if (!values) return;
    for (const def of PROPORTIONS) {
      if (def.id in values) this.proportions[def.id] = clampProportion(def.id, values[def.id]);
    }
    this.rebuild();
  }

  cycleProportion(id, dir) {
    const def = PROPORTIONS.find((p) => p.id === id);
    if (!def) return;
    const cur = this.proportions[id] ?? def.def;
    this.setProportion(id, cur + dir * def.step);
  }

  resetProportions(skipRebuild = false) {
    this.proportions = { ...DEFAULT_PROPORTIONS };
    if (!skipRebuild) this.rebuild();
  }

  snapshot() {
    return {
      config: { ...this.config },
      colors: JSON.parse(JSON.stringify(this.colors)),
      proportions: { ...this.proportions },
      styleIndex: this.styleIndex,
      paletteIndex: this.paletteIndex,
      pose: this.pose,
    };
  }

  mats() {
    const tone = this.tone;
    return {
      ink: MAT.ink,
      white: MAT.solidAccent,
      red: MAT.solidRed,
      skinFill: tone.matrix ? MAT.body : tone.dark ? MAT.solidAccent : MAT.skin,
      paper: MAT.paper,
      outW: MAT.heroOutW,
      outS: MAT.heroOutS,
      outB: MAT.heroOutB,
      tone,
    };
  }

  rebuild() {
    for (const child of [...this.root.children]) {
      if (child !== this.rigLines && child !== this.rigDots) {
        child.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
        });
      }
      this.root.remove(child);
    }
    this.J = {};
    this.hairTails = [];
    this.floating = [];
    this._jointCur = {};
    this.heroParts = { root: null, ears: [], mane: null, skirt: null, face: null };
    this.maneRotZ = 0;
    this.maneVelZ = 0;
    this.skirtRotZ = 0;
    this.skirtVelZ = 0;
    this.earTwitchL = 0;
    this.earTwitchR = 0;
    this.nextEarTwitch = 2.2;

    const m = this.mats();
    const J = this.J;
    const slotRoots = { hair: [], top: [], bottom: [], hands: [], shoes: [], accessory: [], face: [] };
    this._slotRoots = slotRoots;

    // Proportions are applied while the parts are built.
    const P = { ...DEFAULT_PROPORTIONS };
    for (const def of PROPORTIONS) P[def.id] = clampProportion(def.id, this.proportions[def.id] ?? def.def);

    // v5Root matches rat-v3-world.js buildV5Mascot() scale and hierarchy.
    const v5Root = new THREE.Group();
    v5Root.name = 'v5HeroRoot';
    v5Root.scale.set(0.86 * P.width, 0.86 * P.height, 0.86);
    this.root.add(v5Root);
    this.heroParts.root = v5Root;
    this.baseRootY = 0;

    // Root anatomical pelvis pivot (local y = 0.96).
    const pelvisPivot = new THREE.Group();
    pelvisPivot.position.set(0, 1.04, 0);
    v5Root.add(pelvisPivot);
    J.body = pelvisPivot;

    // 1. Articulated legs: long pin-line silhouette — slim thigh -> knee -> 3-stripe leg-warmer.
    for (const s of [-1, 1]) {
      const side = s < 0 ? 'L' : 'R';
      const hip = new THREE.Group();
      hip.position.set(s * 0.195, -0.04, 0);
      const thigh = pPart(new THREE.CylinderGeometry(0.125, 0.148, 0.42, 10), m.skinFill, m.outB);
      thigh.position.y = -0.2 * P.legs;
      thigh.scale.y = P.legs;
      hip.add(thigh);

      const knee = new THREE.Group();
      knee.position.set(0, -0.4 * P.legs, 0);
      knee.scale.y = P.legs;
      const warmer = pPart(new THREE.CylinderGeometry(0.155, 0.235, 0.6, 10), m.ink, m.outW);
      warmer.position.y = -0.3;
      knee.add(warmer);
      [-0.45, -0.31, -0.17].forEach((sy, idx) => {
        const st = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.034, 0.04), m.white);
        st.position.set(0, sy, 0.185 + (2 - idx) * 0.018);
        knee.add(st);
      });

      const ankle = new THREE.Group();
      ankle.position.set(0, -0.6, 0);
      ankle.scale.y = 1 / P.legs;
      knee.add(ankle);
      if (this.config.shoes !== 'none') {
        const wrap = new THREE.Group();
        wrap.scale.setScalar(1.32);
        const shoeKnee = new THREE.Group();
        wrap.add(shoeKnee);
        ankle.add(wrap);
        buildShoe(this.config.shoes, s, wrap, shoeKnee);
        slotRoots.shoes.push(wrap);
      }
      hip.add(knee);
      pelvisPivot.add(hip);
      J['leg' + side] = hip;
      J['knee' + side] = knee;
      J['ankle' + side] = ankle;
    }

    // 2. Skirt pivot (wireframe mini-skirt + crimson belt).
    const skirtPivot = new THREE.Group();
    pelvisPivot.add(skirtPivot);
    J.skirt = skirtPivot;
    this.heroParts.skirt = skirtPivot;
    const beforeBottom = new Set([...pelvisPivot.children, ...skirtPivot.children]);
    this.buildBottom(pelvisPivot, skirtPivot, m);
    for (const c of [...pelvisPivot.children, ...skirtPivot.children]) if (!beforeBottom.has(c)) slotRoots.bottom.push(c);

    // 3. Spine pivot (local y = 1.10): V-neck vest / torso cutout.
    const spinePivot = new THREE.Group();
    spinePivot.position.set(0, 0.14, 0);
    pelvisPivot.add(spinePivot);
    J.torso = spinePivot;
    const beforeTop = new Set(spinePivot.children);
    this.buildTop(spinePivot, m);
    for (const c of spinePivot.children) if (!beforeTop.has(c)) slotRoots.top.push(c);

    // 4. Articulated arms: shoulder (cap + skin upper arm) -> elbow -> wrist.
    //    The forearm and glove are one flat cutout on the wrist joint.
    for (const s of [-1, 1]) {
      const side = s < 0 ? 'L' : 'R';
      const shoulder = new THREE.Group();
      shoulder.position.set(s * 0.28, 0.46, 0.02);
      shoulder.rotation.z = s * 0.32;
      const cap = pPart(new THREE.SphereGeometry(0.10, 10, 8), m.ink, m.outW);
      const upperArm = pPart(new THREE.CylinderGeometry(0.064, 0.07, 0.32, 8), m.skinFill, m.outB);
      upperArm.position.y = -0.18 * P.arms;
      upperArm.scale.y = P.arms;
      shoulder.add(cap, upperArm);

      const elbow = new THREE.Group();
      elbow.position.set(0, -0.34 * P.arms, 0);

      // Keep the glove cuff on the elbow and its full length in proportion
      // when height, body width or hand size changes.
      const wrist = new THREE.Group();
      wrist.position.set(0, GLOVE_OVERLAP * P.handSize - GLOVE_TOP * (P.handSize / P.height), 0);
      wrist.scale.set(P.handSize / P.width, P.handSize / P.height, P.handSize);
      const beforeHand = new Set(wrist.children);
      wrist.add(buildGlove(this.config.hands, s, m));
      for (const c of wrist.children) if (!beforeHand.has(c)) slotRoots.hands.push(c);
      elbow.add(wrist);
      shoulder.add(elbow);
      spinePivot.add(shoulder);
      J['arm' + side] = shoulder;
      J['elbow' + side] = elbow;
      J['wrist' + side] = wrist;
    }

    // 5. Neck / floating face pivot: mouthless face + ears + bangs + spiky mane.
    const neckPivot = new THREE.Group();
    neckPivot.position.set(0, 0.62, 0.02);
    // Undo root width/height so the head keeps its own size from headSize.
    neckPivot.scale.set(P.headSize / P.width, P.headSize / P.height, P.headSize);
    spinePivot.add(neckPivot);
    J.head = neckPivot;

    const floatingFace = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 0.82), this.faceMat);
    floatingFace.position.set(0, 0.28, 0.34);
    floatingFace.frustumCulled = false;
    neckPivot.add(floatingFace);
    this.facePlane = floatingFace;
    this.heroParts.face = floatingFace;

    const beforeHair = new Set(neckPivot.children);
    this.buildHair(neckPivot, m);
    for (const c of neckPivot.children) if (!beforeHair.has(c)) slotRoots.hair.push(c);
    const beforeAcc = new Set(neckPivot.children);
    this.buildAccessory(neckPivot, m);
    for (const c of neckPivot.children) if (!beforeAcc.has(c)) slotRoots.accessory.push(c);
    slotRoots.face.push(floatingFace);

    // Rest the hero on y = 0 and measure her for framing. Gloves are left
    // out of the measure so oversized hands never lift the feet off the floor.
    const box = measureBox(v5Root, slotRoots.hands);
    const minY = Number.isFinite(box.min.y) ? box.min.y : 0;
    v5Root.position.y = -minY;
    this.baseRootY = v5Root.position.y;
    this.height = Math.max(0.1, box.max.y - minY);

    if (!this.rigLines.parent) this.root.add(this.rigLines);
    if (!this.rigDots.parent) this.root.add(this.rigDots);
    this.rigLines.visible = this.rigVisible;
    this.rigDots.visible = this.rigVisible;

    this.applyPoseImmediately();
    this.root.updateMatrixWorld(true);
    this.updateRigOverlay();
    this._applyOverrides();
  }

  buildTop(spine, m) {
    const { ink, white, red, paper, outW, outB } = m;
    const topId = this.config.top;
    const torsoPts = V5_TORSO_PTS.map(([x, y]) => [x * 1.05, y * 1.02]);

    const addTorso = (fill = ink, out = outW, scale = 1) => {
      const pts = scale === 1 ? torsoPts : torsoPts.map(([x, y]) => [x * scale, y * scale]);
      const torso = ext2D(pts, 0.12, 0.10, fill, out);
      spine.add(torso);
      return torso;
    };
    const addVTrim = (mat = white, z = 0.16, y = 0.01, tubeR = 0.015) => {
      const pts = [
        new THREE.Vector3(-0.11, 0.52 + y, z),
        new THREE.Vector3(0.00, 0.33 + y, z + 0.01),
        new THREE.Vector3(0.11, 0.52 + y, z),
      ];
      addMesh(spine, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, tubeR, 5, false), mat);
    };
    const addChoker = (mat = red, y = 0.56, ringMat = white) => {
      const choker = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.026, 6, 14), mat);
      choker.rotation.x = Math.PI / 2;
      choker.position.set(0, y, 0.02);
      const oRing = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.011, 6, 12), ringMat);
      oRing.position.set(0, y - 0.04, 0.13);
      spine.add(choker, oRing);
    };
    // One flat paper bow: a knot and two wings, used as a single bold accent.
    const addBow = (x, y, z, s = 1, mat = red) => {
      addThick(spine, new THREE.SphereGeometry(0.062 * s, 9, 7), mat, outB, [x, y, z]);
      addThick(spine, new THREE.ConeGeometry(0.12 * s, 0.30 * s, 4), mat, outB, [x - 0.15 * s, y, z], [0, 0, Math.PI / 2]);
      addThick(spine, new THREE.ConeGeometry(0.12 * s, 0.30 * s, 4), mat, outB, [x + 0.15 * s, y, z], [0, 0, -Math.PI / 2]);
    };

    if (topId === 'tank') {
      // Exact v6.0.3 V5 torso: buttonless V-neck vest + white V-trim + crimson choker + O-ring.
      addTorso(ink, outW, 1);
      addVTrim(white, 0.16);
      addChoker(red, 0.56, white);
      return;
    }

    if (topId === 'blouse') {
      // White paper blouse: two puffed sleeves, a dark V neckline and one big red bow.
      addTorso(paper, outB, 1.06);
      addVTrim(ink, 0.165, 0.0, 0.012);
      [-1, 1].forEach((s) => {
        addThick(spine, new THREE.SphereGeometry(0.115, 10, 8), paper, outB, [s * 0.255, 0.43, 0.03], null, [1.06, 0.88, 0.96]);
      });
      addBow(0, 0.38, 0.2, 0.9);
      return;
    }

    if (topId === 'hoodie') {
      // Oversized hoodie: dark body, big hood with light lining, pocket and two strings.
      addTorso(ink, outW, 1.12);
      addThick(spine, new THREE.SphereGeometry(0.27, 12, 9), ink, outW, [0, 0.50, -0.19], null, [1.25, 0.62, 0.86]);
      addThick(spine, new THREE.SphereGeometry(0.2, 10, 8), paper, outB, [0, 0.505, -0.12], null, [1.25, 0.52, 0.6]);
      const pocket = ext2D([[-0.17, 0.0], [0.17, 0.0], [0.22, 0.19], [-0.22, 0.19]], 0.03, 0.01, ink, outW);
      pocket.position.set(0, 0.0, 0.135);
      spine.add(pocket);
      [-1, 1].forEach((s) => {
        tubeMesh(spine, [
          [s * 0.07, 0.50, 0.17],
          [s * 0.085, 0.40, 0.185],
          [s * 0.075, 0.30, 0.19],
        ], 0.018, white);
      });
      return;
    }

    if (topId === 'cardigan') {
      // Long cardigan: dark body, one light shirt panel and two hanging fronts.
      addTorso(ink, outW, 1.08);
      const shirt = ext2D([[-0.10, 0.02], [0.10, 0.02], [0.085, 0.52], [-0.085, 0.52]], 0.03, 0.008, paper, outB);
      shirt.position.set(0, 0, 0.135);
      spine.add(shirt);
      addVTrim(white, 0.22, 0.0, 0.016);
      [-1, 1].forEach((s) => {
        const pts = [[0.015, 0.10], [0.24, 0.10], [0.26, -0.06], [0.20, -0.22], [0.07, -0.19], [0.015, -0.04]];
        const flap = ext2D(pts.map(([x, y]) => [x * s, y]), 0.03, 0.008, ink, outW);
        flap.position.set(0, 0, 0.115);
        spine.add(flap);
      });
      return;
    }

    if (topId === 'vest') {
      // Knit vest: light body, one dark V cut, red trim and a roll neck.
      addTorso(paper, outB, 1.08);
      const vCut = ext2D([[-0.105, 0.51], [0.105, 0.51], [0.00, 0.30]], 0.03, 0.008, ink, outW);
      vCut.position.set(0, 0, 0.145);
      spine.add(vCut);
      addVTrim(red, 0.222, 0.01, 0.016);
      addThick(spine, new THREE.CylinderGeometry(0.112, 0.13, 0.12, 12), paper, outB, [0, 0.54, 0.02]);
      return;
    }

    // Blazer: dark body, one light shirt V, a red tie and two dark lapels.
    addTorso(ink, outW, 1.08);
    const shirtV = ext2D([[-0.115, 0.52], [0.115, 0.52], [0.00, 0.25]], 0.03, 0.008, paper, outB);
    shirtV.position.set(0, 0, 0.145);
    spine.add(shirtV);
    addThick(spine, new THREE.BoxGeometry(0.075, 0.27, 0.04), red, outB, [0, 0.345, 0.21]);
    addThick(spine, new THREE.BoxGeometry(0.105, 0.075, 0.055), red, outB, [0, 0.505, 0.21]);
    [-1, 1].forEach((s) => {
      const lapel = pPart(new THREE.BoxGeometry(0.09, 0.31, 0.045), ink, outW);
      lapel.position.set(s * 0.105, 0.365, 0.2);
      lapel.rotation.z = s * 0.30;
      spine.add(lapel);
    });
    addMesh(spine, new THREE.BoxGeometry(0.33, 0.05, 0.045), red, [0, 0.085, 0.175]);
  }

  buildBottom(pelvis, pivot, m) {
    const { ink, white, red, paper, outW, outB } = m;
    const bottomId = this.config.bottom;
    const addSkirt = (topR, botR, h, y, wire = true) => {
      const mesh = pPart(new THREE.CylinderGeometry(topR, botR, h, 12), ink, outW, wire);
      mesh.position.y = y;
      pivot.add(mesh);
      return mesh;
    };
    const addBelt = (r = 0.18, y = 0.16) => {
      const belt = new THREE.Mesh(new THREE.TorusGeometry(r, 0.028, 6, 16), red);
      belt.rotation.x = Math.PI / 2;
      belt.position.set(0, y, 0);
      pivot.add(belt);
    };

    if (bottomId === 'skirt') {
      // Exact v6.0.3 V5 mini-skirt: black fill + crisp white wireframe + crimson belt.
      addSkirt(0.16, 0.38, 0.32, 0);
      addBelt(0.18, 0.16);
      return;
    }

    if (bottomId === 'shorts') {
      // Two wide leg blocks, white cuffs and one red belt.
      for (const s of [-1, 1]) {
        const leg = pPart(new THREE.CylinderGeometry(0.19, 0.21, 0.34, 10), ink, outW);
        leg.position.set(s * 0.20, -0.17, 0);
        pivot.add(leg);
        const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.208, 0.02, 5, 16), white);
        cuff.rotation.x = Math.PI / 2;
        cuff.position.set(s * 0.20, -0.325, 0);
        pivot.add(cuff);
      }
      addBelt(0.24, 0.04);
      return;
    }

    if (bottomId === 'trousers') {
      // Long wide legs: wireframe cut and a red belt.
      for (const s of [-1, 1]) {
        const leg = pPart(new THREE.CylinderGeometry(0.20, 0.235, 0.95, 10), ink, outW, true);
        leg.position.set(s * 0.20, -0.52, 0);
        pivot.add(leg);
      }
      addBelt(0.25, 0.04);
      return;
    }

    if (bottomId === 'long-skirt') {
      // Long wireframe skirt with one white sash and a red side knot.
      addSkirt(0.17, 0.50, 0.82, -0.25, true);
      addMesh(pivot, new THREE.BoxGeometry(0.40, 0.06, 0.05), white, [0, 0.10, 0.165]);
      addMesh(pivot, new THREE.SphereGeometry(0.05, 9, 7), red, [-0.17, 0.10, 0.19]);
      return;
    }

    if (bottomId === 'pinafore') {
      // Skirt with one paper bib and two wide straps.
      addSkirt(0.16, 0.38, 0.32, 0);
      addBelt(0.18, 0.16);
      const bib = ext2D([[-0.15, 0.08], [0.15, 0.08], [0.18, 0.34], [0.0, 0.47], [-0.18, 0.34]], 0.035, 0.01, paper, outB);
      bib.position.set(0, 0.0, 0.15);
      pivot.add(bib);
      [-1, 1].forEach((s) => {
        addMesh(pivot, new THREE.BoxGeometry(0.07, 0.30, 0.05), paper, [s * 0.14, 0.36, 0.15], [0, 0, s * 0.10]);
      });
      return;
    }

    // Culottes: two flared wireframe legs and a red belt.
    for (const s of [-1, 1]) {
      const leg = pPart(new THREE.CylinderGeometry(0.15, 0.25, 0.50, 10), ink, outW, true);
      leg.position.set(s * 0.17, -0.14, 0);
      pivot.add(leg);
    }
    addBelt(0.21, 0.16);
  }

  buildHair(neck, m) {
    const { ink, white, outW } = m;
    const J = this.J;
    const id = this.config.hair;
    const skipEars = this.config.accessory === 'cat-ears' || this.config.accessory === 'horns';

    const wantEars = !skipEars && ['rat-bob', 'mop', 'pony', 'long', 'spiky'].includes(id);
    if (wantEars) {
      const v5Ears = [];
      [-1, 1].forEach((s) => {
        const earPivot = new THREE.Group();
        earPivot.position.set(s * 0.34, 0.57, 0.02);
        earPivot.rotation.z = s * -0.12;
        const earMesh = pPart(new THREE.ConeGeometry(0.24, 0.74, 4), ink, outW);
        earMesh.position.y = 0.37;
        earPivot.add(earMesh);
        if (s < 0) {
          // Left ear carries the two white piercing bars.
          const ep1 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.025, 0.04), white);
          ep1.position.set(-0.14, 0.19, 0.14);
          const ep2 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.025, 0.04), white);
          ep2.position.set(-0.16, 0.13, 0.14);
          earPivot.add(ep1, ep2);
        }
        neck.add(earPivot);
        v5Ears.push(earPivot);
      });
      this.heroParts.ears = v5Ears;
      J.earL = v5Ears[0];
      J.earR = v5Ears[1];
    }

    let frontPts = V5_FRONT_HAIR;
    let backPts = V5_BACK_MANE;
    let frontDf = 0.05;
    let frontDb = 0.08;
    let extra = null;

    if (id === 'bob') {
      frontPts = BOB_FRONT;
      backPts = BOB_BACK;
    } else if (id === 'hime') {
      frontPts = HIME_FRONT;
      backPts = HIME_BACK;
      frontDf = 0.06;
      frontDb = 0.10;
    } else if (id === 'mop') {
      frontPts = MOP_FRONT;
      backPts = scalePts(V5_BACK_MANE, 1.02, 1.08);
    } else if (id === 'pony') {
      frontPts = BOB_FRONT;
      backPts = scalePts(V5_BACK_MANE, 0.80, 0.78);
      extra = () => {
        const tail = ext2D(PONYTAIL_PTS, 0.06, 0.18, ink, outW);
        tail.position.set(0.0, 0.28, -0.32);
        tail.rotation.z = -0.16;
        neck.add(tail);
        this.hairTails.push(tail);
      };
    } else if (id === 'buns') {
      frontPts = V5_FRONT_HAIR;
      backPts = scalePts(V5_BACK_MANE, 0.80, 0.80);
      extra = () => {
        [-1, 1].forEach((s) => {
          const bun = pPart(new THREE.SphereGeometry(0.23, 12, 9), ink, outW);
          bun.position.set(s * 0.55, 0.80, 0.02);
          neck.add(bun);
        });
      };
    } else if (id === 'long') {
      frontPts = V5_FRONT_HAIR;
      backPts = scalePts(V5_BACK_MANE, 0.98, 1.0).map(([x, y]) => [x, y < 0 ? y * 1.55 : y * 0.94]);
    } else if (id === 'spiky') {
      frontPts = V5_FRONT_HAIR;
      backPts = scalePts(V5_BACK_MANE, 1.12, 1.12);
    }

    const frontHair = ext2D(frontPts, frontDf, frontDb, ink, outW);
    frontHair.position.z = 0.22;
    neck.add(frontHair);
    this.heroParts.frontHair = frontHair;

    const backManePivot = new THREE.Group();
    backManePivot.position.set(0, 0.20, -0.14);
    const backMane = ext2D(backPts, 0.06, 0.24, ink, outW);
    backMane.position.y = -0.20;
    backManePivot.add(backMane);
    neck.add(backManePivot);
    this.heroParts.mane = backManePivot;
    J.mane = backManePivot;

    if (extra) extra();
  }

  buildAccessory(neck, m) {
    const id = this.config.accessory;
    if (id === 'none') return;
    const ink = MAT.ink;
    const paper = MAT.paper;
    const oL = MAT.outlineLight;
    const oD = MAT.outlineDark;

    if (id === 'bunny') {
      // Plush bunny: one round body, two tall ears and a red nose.
      const bunny = new THREE.Group();
      bunny.position.set(0, 1.02, 0.05);
      bunny.scale.setScalar(1.18);
      neck.add(bunny);
      addThick(bunny, new THREE.SphereGeometry(0.18, 14, 10), paper, oD, null, null, [1.15, 0.9, 1.0]);
      for (const s of [-1, 1]) {
        addThick(bunny, new THREE.SphereGeometry(0.062, 9, 8), paper, oD, [s * 0.08, 0.24, 0], [0, 0, -s * 0.22], [0.8, 2.3, 0.8]);
      }
      addMesh(bunny, new THREE.SphereGeometry(0.03, 8, 6), MAT.solidSignal, [0, -0.01, 0.175], null, [1.2, 0.85, 0.6]);
      return;
    }

    if (id === 'bow') {
      // Hair bow: knot and two wings, nothing else.
      const bow = new THREE.Group();
      bow.position.set(0.30, 0.93, 0.12);
      bow.rotation.set(0.05, 0.25, -0.32);
      neck.add(bow);
      addThick(bow, new THREE.SphereGeometry(0.072, 9, 7), MAT.signal, MAT.outlineSignal);
      addThick(bow, new THREE.ConeGeometry(0.14, 0.30, 4), MAT.signal, MAT.outlineSignal, [-0.16, 0.0, 0], [0, 0, Math.PI / 2]);
      addThick(bow, new THREE.ConeGeometry(0.14, 0.30, 4), MAT.signal, MAT.outlineSignal, [0.16, 0.0, 0], [0, 0, -Math.PI / 2]);
      return;
    }

    if (id === 'star-clip') {
      // One bold star clip.
      addThick(neck, starShapeGeo(0.20, 0.09, 0.06), MAT.signal, MAT.outlineSignal, [-0.58, 0.60, 0.36], [0.12, -0.18, 0.25]);
      return;
    }

    if (id === 'horns') {
      // One clean cone per horn.
      for (const s of [-1, 1]) {
        addThick(neck, new THREE.ConeGeometry(0.12, 0.58, 6), ink, oL, [s * 0.25, 1.06, 0.04], [0, 0, s * -0.24], null, true);
      }
      return;
    }

    if (id === 'halo') {
      const halo = addThick(neck, new THREE.TorusGeometry(0.33, 0.036, 8, 28), MAT.signal, MAT.outlineSignal, [0, 1.42, 0.0], [Math.PI / 2, 0, 0]);
      this.floating.push({ obj: halo, baseY: 1.42, amp: 0.045, speed: 2.2, spin: 0.35 });
      return;
    }

    if (id === 'cat-ears') {
      for (const s of [-1, 1]) {
        addThick(neck, new THREE.ConeGeometry(0.16, 0.34, 4), ink, oL, [s * 0.30, 0.90, 0.02], [0, 0, s * -0.28]);
        const inner = addMesh(neck, new THREE.ConeGeometry(0.085, 0.21, 4), MAT.signal, [s * 0.295, 0.905, 0.095], [0, 0, s * -0.28]);
        inner.scale.set(1, 1, 0.55);
      }
    }
  }

  applyPoseImmediately() {
    const pose = POSES[this.pose] || POSES.stand;
    for (const key of Object.keys(pose)) {
      const j = this.J[key];
      if (!j) continue;
      j.rotation.set(pose[key][0], pose[key][1], pose[key][2]);
      this._jointCur[key] = [...pose[key]];
    }
  }

  updateRigOverlay() {
    this.root.updateMatrixWorld(true);
    const v = new THREE.Vector3();

    const lp = [];
    for (const [a, b] of this.links) {
      const ja = this.J[a];
      const jb = this.J[b];
      if (!ja || !jb) continue;
      ja.getWorldPosition(v);
      this.root.worldToLocal(v);
      lp.push(v.x, v.y, v.z);
      jb.getWorldPosition(v);
      this.root.worldToLocal(v);
      lp.push(v.x, v.y, v.z);
    }
    this.rigLines.geometry.dispose();
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    this.rigLines.geometry = lg;

    const dp = [];
    for (const key of this.dotKeys) {
      const j = this.J[key];
      if (!j) continue;
      j.getWorldPosition(v);
      this.root.worldToLocal(v);
      dp.push(v.x, v.y, v.z);
    }
    this.rigDots.geometry.dispose();
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3));
    this.rigDots.geometry = dg;
  }

  update(time, dt) {
    this.elapsed = time;
    updateShaderTime(time);
    const pose = POSES[this.pose] || POSES.stand;
    const idle = {
      torso: [Math.sin(time * 1.6) * 0.012, Math.sin(time * 0.55) * 0.03, 0],
      head: [Math.sin(time * 0.8) * 0.016, Math.sin(time * 0.45 + 0.6) * 0.075, Math.sin(time * 0.62) * 0.025],
      body: [0, Math.sin(time * 0.5) * 0.018, Math.sin(time * 0.7) * 0.006],
      armL: [Math.sin(time * 1.1) * 0.02, 0, Math.sin(time * 1.25) * 0.03],
      armR: [Math.sin(time * 1.1 + 0.7) * 0.02, 0, Math.sin(time * 1.25 + 0.7) * 0.03],
      elbowL: [0, 0, Math.sin(time * 1.1 + 0.3) * 0.03],
      elbowR: [0, 0, Math.sin(time * 1.1 + 1.0) * 0.03],
      wristL: [0, 0, 0],
      wristR: [0, 0, 0],
      legL: [0, 0, 0],
      legR: [0, 0, 0],
      kneeL: [0, 0, 0],
      kneeR: [0, 0, 0],
      ankleL: [0, 0, 0],
      ankleR: [0, 0, 0],
    };
    if (this.pose === 'wave') {
      idle.elbowR[2] += Math.sin(time * 6.5) * 0.3;
      idle.wristR[2] += Math.sin(time * 6.5 + 0.6) * 0.12;
    }
    if (this.reactAmp > 0.001) {
      this.reactT += dt;
      const rt = this.reactT;
      const decay = Math.max(0, 1 - rt / 0.95);
      const spring = Math.sin(rt * 15.0) * decay * this.reactAmp;
      const wobble = Math.sin(rt * 9.0 + 0.4) * decay * this.reactDir;
      idle.armL[2] -= spring * 0.46;
      idle.armR[2] += spring * 0.46;
      idle.elbowL[2] += Math.abs(spring) * 0.26;
      idle.elbowR[2] += Math.abs(spring) * 0.26;
      idle.head[2] += wobble * 0.11;
      idle.head[1] += wobble * 0.13;
      idle.torso[2] -= spring * 0.035;
      idle.body[1] -= wobble * 0.05;
      if (rt > 0.95) this.reactAmp = 0;
    }
    if (this.pose === 'sass') idle.head[2] += Math.sin(time * 0.9) * 0.03;
    if (this.pose === 'stand') {
      idle.legL[2] += Math.sin(time * 0.9) * 0.012;
      idle.legR[2] -= Math.sin(time * 0.9) * 0.012;
    }

    const k = 1 - Math.exp(-dt * 8.5);
    for (const key of Object.keys(pose)) {
      const j = this.J[key];
      if (!j) continue;
      const cur = this._jointCur[key] || (this._jointCur[key] = [0, 0, 0]);
      const tgt = pose[key];
      const idl = idle[key] || [0, 0, 0];
      cur[0] += (tgt[0] + idl[0] - cur[0]) * k;
      cur[1] += (tgt[1] + idl[1] - cur[1]) * k;
      cur[2] += (tgt[2] + idl[2] - cur[2]) * k;
      j.rotation.set(cur[0], cur[1], cur[2]);
    }

    // Breathing bob on the whole hero root.
    if (this.heroParts.root) {
      this.heroParts.root.position.y = this.baseRootY + Math.sin(time * 1.6) * 0.012;
    }

    // Procedural micro-life from rat-v3-world.js: ear twitches + independent ear sway.
    this.nextEarTwitch -= dt;
    if (this.nextEarTwitch <= 0) {
      this.nextEarTwitch = 2.4 + Math.random() * 3.4;
      if (Math.random() < 0.5) this.earTwitchL = 1.0;
      else this.earTwitchR = 1.0;
    }
    this.earTwitchL = Math.max(0, this.earTwitchL - dt * 5.2);
    this.earTwitchR = Math.max(0, this.earTwitchR - dt * 5.2);
    const ears = this.heroParts.ears;
    if (ears.length === 2) {
      const twL = Math.sin(this.earTwitchL * Math.PI) * 0.24;
      const twR = Math.sin(this.earTwitchR * Math.PI) * 0.24;
      const ek = Math.min(1, dt * 14.0);
      ears[0].rotation.z = lerpAngle(ears[0].rotation.z, 0.12 + twL, ek);
      ears[1].rotation.z = lerpAngle(ears[1].rotation.z, -0.12 - twR, ek);
    }

    // Spring-damped back mane & wireframe skirt follow-through.
    const dtC = Math.min(0.05, dt);
    const manePivot = this.heroParts.mane;
    if (manePivot) {
      const targetManeZ = -this.J.head.rotation.z * 0.85 + Math.sin(time * 2.1 + 0.4) * 0.035;
      this.maneVelZ += ((targetManeZ - this.maneRotZ) * 48 - this.maneVelZ * 7.5) * dtC;
      this.maneRotZ += this.maneVelZ * dtC;
      manePivot.rotation.z = this.maneRotZ;
      manePivot.rotation.x = lerpAngle(manePivot.rotation.x, -this.J.torso.rotation.x * 0.5, dt * 8.0);
    }
    const skirtPivot = this.heroParts.skirt;
    if (skirtPivot) {
      const targetSkirtZ = -this.J.body.rotation.z * 0.9 + Math.sin(time * 2.2) * 0.02;
      this.skirtVelZ += ((targetSkirtZ - this.skirtRotZ) * 52 - this.skirtVelZ * 8.0) * dtC;
      this.skirtRotZ += this.skirtVelZ * dtC;
      skirtPivot.rotation.z = this.skirtRotZ;
      skirtPivot.rotation.x = lerpAngle(skirtPivot.rotation.x, 0, dt * 8.0);
    }

    // Ponytail / extra hair follows the same loose sway.
    for (const t of this.hairTails) {
      t.rotation.x = Math.sin(time * 1.7) * 0.045;
    }

    for (const f of this.floating) {
      f.obj.position.y = f.baseY + Math.sin(time * f.speed) * f.amp;
      f.obj.rotation.z = Math.sin(time * f.spin) * 0.12;
    }
    if (this.facePlane) {
      this.facePlane.position.y = 0.28 + Math.sin(time * 2.4) * 0.004;
    }

    // Natural random blink, matching the V5 hero's 0.13s blink timer.
    this.nextBlink -= dt;
    if (this.nextBlink <= 0 && this.blinkTimer <= 0) {
      this.blinkTimer = 0.13;
      this.nextBlink = 3.1 + Math.random() * 2.5;
      this.lastBlink = true;
      this.refreshFace();
    }
    if (this.blinkTimer > 0) {
      this.blinkTimer -= dt;
      if (this.blinkTimer <= 0) {
        this.lastBlink = false;
        this.refreshFace();
      }
    }


    if (this.rigVisible) this.updateRigOverlay();
  }

  getFocusHeight() {
    return this.height * 0.5;
  }
}
