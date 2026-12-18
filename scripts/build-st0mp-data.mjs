#!/usr/bin/env node
/*
 * Builds apps/st0mp/data/atlas.json from data/polyfork-index.json.
 * Every slug in the 4,458-model index is kept in the atlas file list.
 * Curated city tables pick real models per Polyfork room for blocks, civilians and set pieces.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const INDEX = resolve(ROOT, 'data/polyfork-index.json');
const OUT = resolve(ROOT, 'apps/st0mp/data/atlas.json');

const CITY_ORDER = [
  'street', 'garage', 'market', 'office', 'homeroom', 'arcade', 'kitchen', 'library', 'clinic', 'studio',
  'sports', 'festival', 'farm', 'woods', 'coast', 'signal', 'space', 'terrain', 'shrine', 'bedroom',
];

const BLOCKS = {
  street: ['apartment-tower-ceadb5', 'contemporary-glass-tower-with-be5ebc', 'art-deco-tower-with-6e77d8', 'broadcast-tower-60f38d', 'business-hotel-64a420', 'slab-apartment-block-1b02a2', 'beaux-arts-rail-terminal-c901c5', 'multi-storey-car-park-021465'],
  garage: ['cargo-shed-bcb2a8', 'light-industrial-shed-4e2349', 'engine-shed-eff627', 'maintenance-hangar-6fab99', 'vehicle-depot-hangar-6adb80', 'cast-iron-loft-b04b5a', 'brake-coach-f83456', 'cargo-freighter-d89fdc'],
  market: ['covered-market-hall-171a0a', 'glass-flagship-boutique-08dcbd', 'supermarket-95c320', 'single-storey-shop-row-53d3b9', 'one-storey-shop-row-83c958', 'corner-shop-5aec8c', 'skate-shop-bce146', 'convenience-store-c30e1d'],
  office: ['glass-office-tower-dfc1d6', 'glass-office-tower-948312', 'monolith-office-tower-422420', 'office-tower-1538cc', 'department-store-c5bdd3', 'office-block-4e168f', 'airport-hotel-1a1e0a', 'narrow-walk-up-41f10c'],
  homeroom: ['school-teaching-block-db1772', 'pencil-building-e311d6', 'public-school-19ade5', 'toy-town-school-fa7bb1', 'one-room-schoolhouse-107ec9', 'yellow-school-bus-0fd3b6', 'pencil-cypress-73f3f4', 'undertaker-s-3e1285'],
  arcade: ['theatre-stage-building-07714c', 'clubhouse-8570d2', 'three-storey-shophouse-2f6378', 'roadshow-cinema-c5b3fe', 'sound-stage-3a655b', 'movie-theater-40eeef', 'dodgem-rink-59f641', 'studio-commissary-a5a785'],
  kitchen: ['goods-shed-206be9', 'rolled-plate-silo-42304a', 'cafe-storefront-unit-443728', 'coffee-lab-97e9a4', 'streamline-diner-car-de9777', 'village-tavern-4e94e3', 'fonda-6e7b81', 'cove-tavern-5861a6'],
  library: ['classical-bank-04954e', 'ruined-gable-end-834895', 'open-front-teahouse-c7dd18', 'telegraph-pole-line-95e382', 'matchstick-b3147f', 'medialuna-gallery-run-2dfbdd', 'towering-cloud-2e00f1', 'fossil-ribcage-b243c5'],
  clinic: ['corner-shophouse-ad15c2', 'two-storey-shophouse-183790', 'clinic-annexe-0f56d1', 'field-hospital-marquee-8cf79b', 'sideline-medical-tent-ce1649', 'chain-crew-set-f2efdc', 'first-aid-room-module-56b78b', 'lab-wall-solid-8bd631'],
  studio: ['round-tholos-c5c20e', 'tripod-three-sphere-broadcast-d1193b', 'turntable-6415d2', 'hot-cocoa-stand-884f36', 'cashier-cage-module-c211d3', 'discus-cage-2e0e7b', 'microphone-boom-perambulator-e2997b', 'painted-cyclorama-backdrop-a50fc3'],
  sports: ['kidney-pool-605197', 'match-goal-a98b60', 'long-jump-pit-9d28e4', 'tracked-crawler-a7c5ff', 'football-goal-78fee1', 'match-scoreboard-58f51e', 'above-ground-pool-95b23e', 'sandbag-wall-section-7075ee'],
  festival: ['santa-s-workshop-58f43b', 'reindeer-stable-ea3fc0', 'elf-workyard-shelter-3f589e', 'candy-cane-arch-c17ce3', 'halloween-yard-scarecrow-cb0ffb', 'd-a-de-muertos-a1cedd', 'medialuna-wall-run-ba2071', 'carrera-a-la-chilena-fd9544'],
  farm: ['vertical-farm-tower-77d887', 'adobe-colonial-farmhouse-cf13d8', 'gabled-field-barn-cc6dd2', 'farmhouse-0c3d8a', 'stone-farmhouse-billet-2dbbf2', 'wind-turbine-0f2526', 'raised-granary-287b40', 'smithy-c5a4be'],
  woods: ['dovecote-tower-db7d30', 'greenhouse-module-0c233d', 'greenhouse-53ab6d', 'circular-tent-roofed-modern-9ff0c8', 'brachiosaurus-f795d5', 'suspension-footbridge-cd21b1', 'windblown-larch-abb99c', 'dawn-redwood-001c29'],
  coast: ['old-lighthouse-48ca6c', 'hare-paenga-boat-house-8cd4c9', 'ski-lift-base-station-924491', 'royal-barge-32ba7d', 'trireme-warship-f15a0e', 'river-paddle-steamer-9984d3', 'fisherman-shack-ea9b2b', 'cave-overhang-arch-b3ef4e'],
  signal: ['bare-steel-lattice-tower-f844a8', 'lattice-tower-steel-suspension-973645', 'capsule-residential-tower-80300b', 'arched-portal-steel-double-7aac1c', 'triangular-to-round-lattice-6d0dcc', 'orb-web-133aba', 'gantry-loft-8da389', 'checkpoint-barrier-pole-59c197'],
  space: ['space-base-terrain-9fab7d', 'shuttle-hangar-8ff9a3', 'transit-station-module-ffb6c1', 'docking-ring-7b4286', 'habitat-module-b8ecc4', 'underwater-research-habitat-5d9100', 'elevated-landing-pad-7279fb', 'habitat-dome-8d3499'],
  terrain: ['mud-brick-house-module-970250', 'timber-glasshouse-2b700a', 'arched-stone-bridge-9474cf', 'timber-trestle-bridge-c3cd88', 'red-brick-twin-domed-8e786e', 'triangular-concrete-and-glass-932d0a', 'yellow-basalt-indo-saracenic-b282d3', 'ground-power-unit-326361'],
  shrine: ['peripteral-temple-5f6c81', 'twin-shrine-plastered-stepped-d80085', 'parish-church-543cf8', 'brick-church-322885', 'castle-round-tower-cde2e6', 'true-pyramid-9e2c5a', 'chinese-octagonal-pagoda-e8d7aa', 'tenshu-keep-2ff636'],
  bedroom: ['mid-century-curtain-wall-87a37c', 'prewar-apartment-house-1081a6', 'brownstone-row-house-1b84fd', 'brick-tenement-7d2014', 'corner-tenement-92fb62', 'mid-rise-apartment-slab-4b252b', 'village-hall-c6d3c8', 'toy-town-hospital-81dd0c'],
};

const CIVS = {
  street: ['woman-with-shopping-bag-5f022c', 'shopkeeper-be5547', 'arriving-hotel-guest-b03353', 'beginner-kid-skater-1ad8ab', 'tourist-with-a-backpack-53b5f3', 'cat-8b6599'],
  garage: ['construction-worker-c1ad8c', 'groundworker-083f5c', 'camera-operator-7fa9e9', 'astronaut-engineer-20b738', 'office-worker-d084ca', 'farm-worker-with-spade-129edf'],
  market: ['woman-with-shopping-bag-5f022c', 'shopkeeper-be5547', 'older-woman-with-a-basket-base', 'village-woman-with-water-22ccfa', 'cat-8b6599', 'child-at-the-fun-603feb'],
  office: ['office-worker-base', 'office-worker-in-a-0d8bf5', 'office-worker-d084ca', 'front-desk-clerk-99f0c2', 'tourist-with-a-backpack-53b5f3', 'woman-with-shopping-bag-5f022c'],
  homeroom: ['student-with-backpack-65d2b4', 'student-in-a-hoodie-7c8223', 'child-at-the-fun-603feb', 'beginner-kid-skater-1ad8ab', 'shopkeeper-be5547', 'cat-8b6599'],
  arcade: ['studio-guard-base', 'wild-horse-047e93', 'leading-man-base', 'la-catrina-b427ca', 'child-at-the-fun-603feb', 'woman-with-shopping-bag-5f022c'],
  kitchen: ['child-with-a-painted-b8a19f', 'hotdog-4e86d3', 'cat-8b6599', 'shopkeeper-be5547', 'tourist-with-a-backpack-53b5f3', 'older-woman-with-a-basket-base'],
  library: ['leading-man-base', 'office-worker-d084ca', 'student-with-backpack-65d2b4', 'elderly-woman-with-an-umbrella-base', 'woman-with-shopping-bag-5f022c', 'cat-8b6599'],
  clinic: ['hospital-nurse-base', 'astronaut-scientist-47d733', 'lounging-cat-a35803', 'child-452aea', 'woman-with-shopping-bag-5f022c', 'office-worker-d084ca'],
  studio: ['man-walking-998a07', 'ember-dog-50b92d', 'western-picture-horse-2cb44d', 'leading-man-base', 'woman-with-shopping-bag-5f022c', 'tourist-with-a-backpack-53b5f3'],
  sports: ['net-mending-fisherman-61e18f', 'skeleton-mariachi-c1b4d5', 'child-at-the-fun-603feb', 'beginner-kid-skater-1ad8ab', 'woman-with-shopping-bag-5f022c', 'reindeer-20ef93'],
  festival: ['child-at-the-fun-fair-base', 'la-catrina-b427ca', 'older-person-with-stick-5efd34', 'reindeer-20ef93', 'woman-with-shopping-bag-5f022c', 'tourist-with-a-backpack-53b5f3'],
  farm: ['farm-worker-with-spade-129edf', 'chicken-e70282', 'cow-c61a66', 'corralero-horse-313f1a', 'chicken-base', 'woman-with-shopping-bag-5f022c'],
  woods: ['black-bear-adbdc7', 'bat-65af1a', 'crow-194434', 'pigeon-5c52d0', 'child-at-the-fun-603feb', 'tourist-with-a-backpack-53b5f3'],
  coast: ['fisherman-in-waders-6dc25e', 'hanga-roa-fisherman-e56812', 'blue-leg-hermit-crab-ce7b41', 'blue-linckia-starfish-e07dd3', 'desert-scorpion-8ff5a8', 'elderly-woman-with-an-umbrella-base'],
  signal: ['elderly-woman-with-an-d98b91', 'location-pin-7b709c', 'notification-badge-001f0e', 'woman-with-shopping-bag-5f022c', 'office-worker-d084ca', 'tourist-with-a-backpack-53b5f3'],
  space: ['astronaut-explorer-323482', 'astronaut-scientist-47d733', 'exploration-rover-7afd91', 'student-with-backpack-65d2b4', 'tourist-with-a-backpack-53b5f3', 'cat-8b6599'],
  terrain: ['child-base', 'woman-with-shopping-bag-5f022c', 'tourist-with-a-backpack-53b5f3', 'farm-worker-with-spade-129edf', 'older-woman-with-a-basket-base', 'cat-8b6599'],
  shrine: ['base-commander-0ec028', 'armoured-knight-hero-07121f', 'barded-war-horse-6e921e', 'la-catrina-b427ca', 'woman-with-shopping-bag-5f022c', 'older-person-with-stick-5efd34'],
  bedroom: ['strategist-base', 'tourist-with-a-backpack-53b5f3', 'woman-with-shopping-bag-5f022c', 'student-with-backpack-65d2b4', 'child-at-the-fun-603feb', 'man-walking-998a07'],
};

const THREATS = [
  { id: 'patrol', name: 'PATROL CRUISER', slug: 'patrol-cruiser-bed309', kind: 'ground', height: 0.6 },
  { id: 'turret', name: 'DEFENSE TURRET', slug: 'defense-turret-12ba8d', kind: 'ground', height: 0.72 },
  { id: 'halftrack', name: 'ARMOURED HALF TRACK', slug: 'armoured-half-track-3deded', kind: 'ground', height: 0.78 },
  { id: 'tank', name: 'MEDIUM TANK', slug: 'medium-tank-65da6b', kind: 'ground', height: 0.95 },
  { id: 'helicopter', name: 'AIR AMBULANCE HELICOPTER', slug: 'air-ambulance-helicopter-ed9acc', kind: 'air', height: 1.05 },
  { id: 'fighter', name: 'SINGLE ENGINE FIGHTER', slug: 'single-engine-fighter-a6addf', kind: 'air', height: 1.05 },
  { id: 'bomber', name: 'HEAVY BOMBER', slug: 'heavy-bomber-62be39', kind: 'air', height: 1.45 },
  { id: 'boss', name: 'THE GENERAL', slug: 'infantry-landing-craft-3a45c5', kind: 'boss', height: 2.1 },
];

const SET_WORDS = /lamp|tree|planter|bench|bin|sign|hydrant|statue|rock|bush|plant|barrel|crate|bollard|fence|flag|post|faucet|fountain|scooter|bicycle|cart|pot|flower|palm|sapling|boulder|stool|chair|street|tile|basket/i;
const GLOBAL_SET = ['street-bin-770173', 'arc-street-lamp-bd9eab', 'bus-stop-shelter-3355c2', 'plane-tree-01be2e', 'hanging-plant-basket-66a002', 'staked-street-sapling-51ffb4'];

function blockHeight(title) {
  const t = title.toLowerCase();
  if (/tower|skyscraper|pagoda|keep|pyramid|temple|church|cathedral|dome/.test(t)) return 4.1;
  if (/school|hotel|office|department|market|hall|cinema|theatre|theater|hanger|hangar|shed|factory|barn|farmhouse|lighthouse/.test(t)) return 3.1;
  if (/shop|store|tavern|diner|cafe|bank|gallery|club|parking|garage|station|module|house/.test(t)) return 2.4;
  return 2.2;
}


// Dense-city pools: real Polyfork architecture and street clutter from the same room.
const BUILD_WORDS = /(tower|hotel|apartment|terminal|station|hall|house|home|market|mall|shop|store|office|bank|church|cathedral|temple|museum|library|school|theatre|theater|cinema|factory|warehouse|garage|depot|stadium|arena|palace|castle|pavilion|pavillion|clinic|hospital|parking|car park|multi-storey|residential|commercial|building|skyscraper|bunker|hangar|chapel|abbey|manor|cottage|barn|silo|observatory|lighthouse|windmill|motel|inn|restaurant|cafe|diner|bakery|arcade|gym|embassy|court|prison|fire station|police|post office|power station|foundry|refinery|shrine|pagoda|monastery|fort|cabin|lodge|block|complex|centre|center|plaza|atrium|barracks|reservoir|shophouse|tenement|brownstone|schoolhouse)/i;
const BAD_BUILD = /(wall|rail|fence|bench|planter|ramp|track|road|runway|taxiway|tarmac|apron|floor|snowbank|sandbag|mine|console|shelf|stack|trolley|boat|ship|plant|tree|kiosk|booth|sign|shuttle|target|divider|speedgate|cabinet|locker|cage|shower|kennel|doghouse|pen|stall|cart|pump|rock|arch|bridge|gate|shed|shelter|canopy|umbrella|mast|antenna|pole|banner|flag|cloud|topiary|hedge|hoarding|wreath|scarecrow|plan|map|screen|display|light|lights|string|module|pipe|duct|cable|unit|tile|set|roll|rack|vent|grill|window|door|roof|stairs|stair|balcony|terrace|deck|platform)/i;
const BAD_SMALL = /(road tile|runway|taxiway|tarmac|apron|ground|floor|helipad|landing pad|snowbank|wall run|wall section|railing run|fence run|hoarding run|set|module|backdrop|screen|display)/i;
const SMALL_WORDS = /(car|van|truck|bus|taxi|bench|bin|trash|dumpster|stool|chair|table|crate|barrel|box|planter|pot|flower|tree|bush|hedge|lamp|light|sign|post|hydrant|bollard|stand|cart|stall|kiosk|phone booth|mailbox|bicycle|bike|scooter|motorcycle|cone|barrier|fence|railing|statue|fountain|clock|vending|shelter|canopy|umbrella|tent|drum|pallet|trolley|suitcase|backpack|radio|speaker|antenna|dish|satellite|vent|pipe|meter|board|banner|flag|skate|tricycle|wheelbarrow|handcart|planter|sapling|palm|shrub)/i;
const GLOBAL_BUILD = [
  'apartment-tower-ceadb5', 'contemporary-glass-tower-with-be5ebc', 'art-deco-tower-with-6e77d8',
  'broadcast-tower-60f38d', 'business-hotel-64a420', 'slab-apartment-block-1b02a2',
  'beaux-arts-rail-terminal-c901c5', 'multi-storey-car-park-021465', 'glass-office-tower-dfc1d6',
  'glass-office-tower-948312', 'monolith-office-tower-422420', 'office-tower-1538cc',
  'department-store-c5bdd3', 'office-block-4e168f', 'airport-hotel-1a1e0a', 'narrow-walk-up-41f10c',
  'brick-church-322885', 'castle-round-tower-cde2e6', 'parish-church-543cf8', 'peripteral-temple-5f6c81',
  'brownstone-row-house-1b84fd', 'prewar-apartment-house-1081a6', 'brick-tenement-7d2014',
  'mid-rise-apartment-slab-4b252b', 'twin-shrine-plastered-stepped-d80085', 'chinese-octagonal-pagoda-e8d7aa',
];

const index = JSON.parse(await readFile(INDEX, 'utf8'));
const bySlug = new Map(index.props.map((p) => [p.slug, p]));
const fail = [];
function check(slug) {
  const p = bySlug.get(slug);
  if (!p) { fail.push(slug); return null; }
  return p;
}

const cities = CITY_ORDER.map((id, i) => {
  const room = index.rooms.find((r) => r.id === id);
  if (!room) throw new Error(`Missing room ${id}`);
  const blocks = BLOCKS[id].map((slug, k) => {
    const p = check(slug);
    if (!p) return null;
    return { slug, title: p.title, height: Number((blockHeight(p.title) + ((i * 7 + k * 3) % 5) * 0.14).toFixed(2)) };
  }).filter(Boolean);
  const civs = CIVS[id].map((slug) => {
    const p = check(slug);
    return p ? { slug, title: p.title } : null;
  }).filter(Boolean);

  const roomSet = index.props
    .filter((p) => p.room === id && p.role !== 'architecture' && p.role !== 'character' && SET_WORDS.test(p.title))
    .sort((a, b) => a.slug.localeCompare(b.slug));
  const setSlugs = [];
  for (const p of roomSet) {
    if (setSlugs.length >= 5) break;
    if (BLOCKS[id].includes(p.slug) || CIVS[id].includes(p.slug)) continue;
    setSlugs.push(p.slug);
  }
  for (const s of GLOBAL_SET) {
    if (setSlugs.length >= 5) break;
    if (!setSlugs.includes(s) && bySlug.has(s)) setSlugs.push(s);
  }
  const set = setSlugs.map((slug) => {
    const p = bySlug.get(slug);
    return { slug, title: p.title, height: /tree|palm|lamp|post/i.test(p.title) ? 0.95 : 0.55 };
  });

  // ---- procedural pool: buildings and street clutter from this room ----
  const roomProps = index.props.filter((p) => p.room === id && p.role !== 'character' && p.role !== 'creature');
  const roomBuildings = roomProps
    .filter((p) => {
      if (!p.dims || p.dims[1] < 1.0) return false;
      if (BAD_BUILD.test(p.title)) return false;
      const span = Math.max(p.dims[0], p.dims[2], 0.1);
      const ratio = p.dims[1] / span;
      if (p.role === 'architecture') return ratio >= 0.3;
      return BUILD_WORDS.test(p.title) && ratio >= 0.55;
    })
    .sort((a, b) => a.slug.localeCompare(b.slug));

  const buildingSlugs = [];
  for (const b of blocks) if (!buildingSlugs.includes(b.slug)) buildingSlugs.push(b.slug);
  for (const p of roomBuildings) {
    if (buildingSlugs.length >= 34) break;
    if (buildingSlugs.includes(p.slug) || CIVS[id].includes(p.slug)) continue;
    buildingSlugs.push(p.slug);
  }
  for (const slug of GLOBAL_BUILD) {
    if (buildingSlugs.length >= 20) break;
    if (!buildingSlugs.includes(slug) && bySlug.has(slug)) buildingSlugs.push(slug);
  }
  const buildingPool = buildingSlugs.slice(0, 38).map((slug) => {
    const b = blocks.find((x) => x.slug === slug);
    if (b) return { slug: b.slug, title: b.title, height: b.height };
    const p = bySlug.get(slug);
    return { slug, title: p.title, height: Number(blockHeight(p.title).toFixed(2)) };
  }).filter((b) => b && b.slug);

  const roomSmall = roomProps
    .filter((p) => p.role !== 'architecture' && SMALL_WORDS.test(p.title) && !BAD_SMALL.test(p.title))
    .sort((a, b) => a.slug.localeCompare(b.slug));
  const smallSlugs = [];
  for (const x of set) if (!smallSlugs.includes(x.slug)) smallSlugs.push(x.slug);
  for (const p of roomSmall) {
    if (smallSlugs.length >= 44) break;
    if (smallSlugs.includes(p.slug) || buildingSlugs.includes(p.slug) || CIVS[id].includes(p.slug)) continue;
    smallSlugs.push(p.slug);
  }
  for (const s of GLOBAL_SET) {
    if (smallSlugs.length >= 46) break;
    if (!smallSlugs.includes(s) && bySlug.has(s)) smallSlugs.push(s);
  }
  const smallPool = smallSlugs.slice(0, 46).map((slug) => {
    const existing = set.find((x) => x.slug === slug);
    if (existing) return existing;
    const p = bySlug.get(slug);
    const h = /lamp|light|post|tree|palm|sapling|shrub|sign|antenna|flag|banner|tent|umbrella|shelter/i.test(p.title) ? 0.9
      : /car|van|truck|bus|taxi|scooter|motorcycle|trolley|cart|wheelbarrow|handcart/i.test(p.title) ? 0.62 : 0.46;
    return { slug, title: p.title, height: h };
  }).filter((x) => x && x.slug);

  return {
    id, number: i + 1, name: id.toUpperCase(), title: room.title, tag: room.tag, accent: room.accent,
    roomCount: room.count, blocks, civs, set, buildingPool, smallPool,
  };
});

const threats = THREATS.map((t) => {
  const p = check(t.slug);
  return p ? { ...t, title: p.title } : null;
}).filter(Boolean);

const curated = new Set([...cities.flatMap((c) => [...c.blocks, ...c.civs, ...c.set, ...c.buildingPool, ...c.smallPool].map((x) => x.slug)), ...threats.map((t) => t.slug)]);
for (const c of cities) {
  if (c.blocks.length < 8) console.warn('Few blocks', c.id, c.blocks.length);
  if (c.civs.length < 6) console.warn('Few civs', c.id, c.civs.length);
  if (c.set.length < 5) console.warn('Few set', c.id, c.set.length);
}
if (fail.length) {
  console.error('Missing curated slugs:', [...new Set(fail)].join(', '));
  process.exit(1);
}

const out = {
  generated: new Date().toISOString().slice(0, 10),
  source: 'data/polyfork-index.json',
  total: index.total,
  rooms: index.rooms.map((r) => ({ id: r.id, title: r.title, tag: r.tag, accent: r.accent, count: r.count })),
  cities,
  threats,
  files: index.props.map((p) => [p.slug, p.title, p.room, p.role]),
};

await mkdir(dirname(OUT), { recursive: true });
await writeFile(OUT, JSON.stringify(out));
console.log(`ST0MP atlas: ${cities.length} cities, ${threats.length} threats, ${curated.size} curated models, ${out.files.length} files, ${(JSON.stringify(out).length / 1024).toFixed(0)} KB`);
for (const c of cities) console.log(`${String(c.number).padStart(2, '0')} ${c.name.padEnd(10)} blocks ${c.blocks.length} pool ${c.buildingPool.length}/${c.smallPool.length} civs ${c.civs.length} set ${c.set.length}`);
