export const STORAGE_KEY = 'fall_glitch_v9_best';

export const POLYFORK_BASE = 'https://polyfork.dev/c/e36b1e4b94c5fe56f811e4892b2604b901d9bcf3/';

export const TUNNEL = {
  S_MIN: -18.0,
  S_MAX: 230.0,
  LENGTH_SEGS: 110,
  RADIAL_SEGS: 32,
  RADIUS: 11.5
};

export const PLATFORM = {
  Y: -1.6,
  HALF_X: 4.6,
  HALF_Z: 3.8
};

export const OBSTACLES = {
  COUNT: 12,
  SPACING: 24.0,
  OUTER_RADIUS: 1.25
};

export const ZONES = [
  {
    name: '01 // ATRIUM',
    bgInt: 0xf2eee6,
    inkInt: 0x191a1f,
    textHex: '#191a1f',
    strokeHex: '#f2eee6',
    shadowTint: [0.88, 0.91, 0.98],
    highTint:   [1.04, 1.01, 0.94],
    props: [
      'broken-cathedral-column-edcc8c',
      'giant-eye-sculpture-c73bcd',
      'gilded-column-casing-72e846',
      'crystal-chandelier-55d279',
      'plaza-water-basin-8c8185'
    ]
  },
  {
    name: '02 // SHRINE',
    bgInt: 0x141218,
    inkInt: 0xd92b3a,
    textHex: '#f8f4f5',
    strokeHex: '#d92b3a',
    shadowTint: [0.85, 0.86, 0.96],
    highTint:   [1.06, 0.98, 0.92],
    props: [
      'wizard-hat-84bb49',
      'bubbling-tripod-cauldron-124e15',
      'witch-s-broom-ec84c6',
      'paper-lantern-3387e9',
      'tam-tam-gong-dd318c'
    ]
  },
  {
    name: '03 // TERMINAL',
    bgInt: 0x101526,
    inkInt: 0x2ce6ff,
    textHex: '#eafcff',
    strokeHex: '#2ce6ff',
    shadowTint: [0.84, 0.92, 1.02],
    highTint:   [1.02, 1.03, 0.96],
    props: [
      'computer-bench-run-lit-87d9cf',
      'vending-machine-471c29',
      'flat-screen-television-97b1f3',
      'field-console-a92adc',
      'departures-board-7b85c8'
    ]
  },
  {
    name: '04 // CRYSTAL',
    bgInt: 0xeef2f8,
    inkInt: 0x2554d9,
    textHex: '#121a4a',
    strokeHex: '#eef2f8',
    shadowTint: [0.86, 0.90, 1.02],
    highTint:   [1.04, 1.02, 0.95],
    props: [
      'prismatic-crystal-cluster-c56853',
      'lair-crystal-column-877d1a',
      'dodecahedron-ce4dc1',
      'eye-in-the-sky-23fe89',
      'obsidian-fang-rock-67e326'
    ]
  }
];

export function applyLowPolyPass(obj) {
  obj.traverse((c) => {
    if (c.isMesh && c.material) {
      const mats = Array.isArray(c.material) ? c.material : [c.material];
      mats.forEach((m) => {
        if (m.isMeshStandardMaterial || m.isMeshPhongMaterial || m.isMeshLambertMaterial) {
          m.flatShading = true;
          m.needsUpdate = true;
        }
      });
    }
  });
  return obj;
}
