import * as THREE from 'three';
import { envTint, styleRoom, SHARED, stylizeProp } from './materials.js';

const P = (slug, x, z, h, rot = 0, y = 0, extra = {}) => ({ slug, x, z, h, rot, y, ...extra });

export const ROOMS = [
  {
    id: 'homeroom', name: 'HOMEROOM 1-B', tag: 'AFTER THE BELL / PAPER DOLLS',
    accent: '#ffcf4a', bg: '#0b1110', bg2: '#192621', floor: '#26362f', grid: '#4e6a57', ink: '#f1f4df', muted: '#9fae9a',
    props: [
      P('public-school-19ade5', 4.4, -5.8, 4.4, -0.35),
      P('teaching-board-7ba611', -0.9, -3.6, 1.95, 0.12),
      P('teacher-s-desk-381eeb', 2.5, -2.4, 1.35, -0.55),
      P('pupil-table-1eebd1', -2.6, -2.3, 0.95, 0.5),
      P('dorm-desk-chair-9b4076', -1.75, -1.55, 0.95, 0.85),
      P('locker-bank-1784b8', -4.0, -3.5, 2.3, 1.15),
      P('class-tv-trolley-2f9fa2', 4.4, -2.5, 1.6, -0.8),
      P('classroom-sink-unit-26fe09', -3.3, -4.6, 1.4, 0.9),
      P('classroom-globe-16a96e', 1.5, -1.45, 0.78, -0.35),
      P('pupil-backpack-d9b5fb', -1.5, 0.45, 0.72, 0.5),
      P('campus-bench-0d6036', 2.3, 1.25, 0.65, -1.2),
    ],
  },
  {
    id: 'bedroom', name: 'BEDROOM / NEET ROOM', tag: 'AFTER HOURS / DO NOT DISTURB',
    accent: '#ff7ac8', bg: '#140e19', bg2: '#2a1d31', floor: '#392a43', grid: '#684b77', ink: '#f6eaff', muted: '#b09bbd',
    props: [
      P('dorm-loft-bed-with-a094e7', 3.4, -4.1, 2.35, -0.75),
      P('bed-6e10e8', -2.3, -2.8, 1.15, 0.5),
      P('wardrobe-f3b2f2', -3.7, -3.9, 2.2, 0.9),
      P('dressing-mirror-7c0871', 2.5, -1.85, 1.65, -0.5),
      P('bedside-table-3f2b80', -3.1, -1.8, 0.65, 0.4),
      P('table-lamp-e25998', -3.1, -1.8, 0.36, 0.4, 0.64),
      P('armchair-980c7c', 2.3, 0.9, 0.95, -1.2),
      P('area-rug-5c56e2', -0.5, -1.1, 0.03, 0.2, 0, { w: 3.0, shadowOff: true }),
      P('curtain-panel-ee2ed9', -4.6, -4.9, 2.8, 0.5),
      P('cushion-121479', 2.25, 0.55, 0.34, -0.8, 0.28),
      P('low-media-unit-645e61', 4.2, -2.9, 0.8, -0.9),
      P('cat-tree-3278e2', 3.6, -1.0, 1.4, -0.7),
    ],
  },
  {
    id: 'kitchen', name: 'CAFE 5D / DINER', tag: 'LAST ORDER / OPEN ALL NIGHT',
    accent: '#ffb24a', bg: '#16120d', bg2: '#2d2317', floor: '#443628', grid: '#7b6244', ink: '#fff3dd', muted: '#bfa98b',
    props: [
      P('cafe-storefront-unit-443728', 4.0, -4.7, 3.2, -0.6),
      P('cafe-counter-d8b226', 2.4, -2.2, 1.15, -0.7),
      P('diner-booth-d804ce', -2.2, -2.2, 1.25, 0.5),
      P('cafe-table-set-1868d1', -2.6, 0.95, 0.85, -0.4),
      P('bistro-chair-7c354d', 1.9, 0.75, 0.95, -1.9),
      P('chalkboard-menu-board-a24d9d', -1.35, -3.55, 1.6, 0.12),
      P('cafe-parasol-61a313', 3.6, -0.75, 2.2, -0.3),
      P('kitchen-island-47f4c8', -4.0, -3.3, 1.0, 0.8),
      P('cake-stand-ee7396', -2.6, 0.95, 0.40, 0, 0.86),
      P('coffee-cup-90be67', -2.5, 0.95, 0.13, 0, 0.9),
      P('diner-sign-ab5f0a', 0.8, -4.6, 1.05, -0.1, 2.15),
      P('cafe-wall-sconce-1ee40b', -2.2, -3.35, 0.55, 0.2, 1.7),
    ],
  },
  {
    id: 'woods', name: 'PAPER PINES', tag: 'OUT OF BOUNDS / FOLLOW THE FIREFLIES',
    accent: '#8ef58c', bg: '#0a130f', bg2: '#15251b', floor: '#213529', grid: '#3e6147', ink: '#e9ffe7', muted: '#98b39c',
    props: [
      P('broadleaf-oak-997c22', -3.4, -3.8, 4.2, 0.4),
      P('campground-pine-stand-0bf4f2', 4.0, -4.3, 4.6, -0.5),
      P('birch-tree-181b33', -4.8, -2.1, 3.6, 0.8),
      P('pine-tree-3ea075', 4.7, -1.8, 3.0, -0.2),
      P('cherry-blossom-tree-3f7ab7', 2.5, -1.9, 2.4, -0.8),
      P('apple-tree-ef0ba0', -2.4, -1.3, 2.2, 0.6),
      P('flower-bed-708e73', -1.8, 0.75, 0.48, 0.4),
      P('garden-birdbath-9671de', 1.55, 1.0, 1.3, -0.6),
      P('basalt-boulder-a1929c', -2.5, 1.15, 0.6, 0.3),
      P('alpine-bench-32fa62', 2.65, 1.1, 0.6, -1.3),
      P('azalea-bush-7bb14d', -4.0, -0.2, 0.9, 0.5),
    ],
  },
  {
    id: 'street', name: '5TH AVENUE', tag: 'NO SIGNAL / WALK DON\'T RUN',
    accent: '#ff3d55', bg: '#0c0f17', bg2: '#19202f', floor: '#252c3b', grid: '#46506a', ink: '#eef1ff', muted: '#98a4bf',
    props: [
      P('compact-hatchback-386417', 2.8, -2.2, 1.15, -0.85),
      P('city-taxi-eefa91', -2.6, -2.8, 1.2, 0.55),
      P('bus-stop-shelter-3355c2', -4.1, -3.5, 2.3, 0.9),
      P('arc-street-lamp-bd9eab', 3.9, -1.0, 3.6, -0.6),
      P('cobra-head-street-light-3e25b8', -3.1, 0.5, 3.0, 0.5),
      P('fire-hydrant-b68b17', 1.7, 1.05, 0.62, 0.3),
      P('acoustic-phone-booth-11b8bc', 4.5, -3.7, 2.2, -0.9),
      P('lot-signpost-310eca', -1.45, -3.4, 1.8, 0.2),
      P('hatchback-80s-e95554', -5.0, -0.9, 1.15, 1.0),
    ],
  },
  {
    id: 'arcade', name: 'ARCADE 5D', tag: 'INSERT COIN / HIGH SCORE',
    accent: '#ff4fd8', bg: '#0f0a1c', bg2: '#211238', floor: '#291943', grid: '#65409f', ink: '#f6efff', muted: '#ae9acb',
    props: [
      P('amusement-arcade-front-e1caee', 4.0, -4.8, 3.5, -0.42),
      P('fairground-prize-game-stall-83ad1f', -4.2, -4.2, 2.4, 0.55),
      P('arcade-console-ec27c2', 2.3, -2.25, 1.5, -0.7),
      P('arcade-console-ec27c2', -1.7, -3.0, 1.45, 0.5),
      P('jukebox-1e2ea6', 3.45, -1.2, 1.2, -0.85),
      P('bubbler-jukebox-ff71f2', -3.35, -2.1, 1.05, 0.8),
      P('cinema-ticket-booth-b2da4b', 4.9, -1.9, 2.1, -0.9),
      P('discotheque-dance-floor-8c1b5b', 0.25, -0.3, 0.05, 0.1, 0, { w: 4.4, shadowOff: true }),
      P('stage-riser-deck-6f7c04', -2.3, 1.45, 0.24, 0.15),
      P('stage-lighting-truss-run-34a824', 1.4, -3.5, 0.7, 0, 2.9, { shadowOff: true, w: 4.0 }),
    ],
  },
  {
    id: 'library', name: 'RESTRICTED STACKS', tag: 'QUIET PLEASE / ALL EYES ON YOU',
    accent: '#e3b76f', bg: '#13100b', bg2: '#261f15', floor: '#342b1d', grid: '#645239', ink: '#fbf2df', muted: '#baa98a',
    props: [
      P('library-shelf-run-570904', -3.8, -3.8, 2.6, 0.6),
      P('library-shelf-run-570904', 4.1, -4.1, 2.6, -0.6),
      P('reading-table-lit-lamps-efeb3e', -2.3, -1.75, 0.95, 0.45),
      P('chained-book-lectern-381597', 2.25, -1.4, 1.25, -0.7),
      P('giant-eye-sculpture-c73bcd', 3.3, -0.1, 1.5, -0.9),
      P('globe-lamp-346cb6', -2.3, -1.75, 0.42, 0.45, 0.94),
      P('scroll-rack-f465dd', -2.75, 0.7, 1.2, -0.4),
      P('lecturer-s-podium-e77fe6', 2.65, 1.05, 1.15, -1.1),
      P('column-run-018da3', -4.8, -5.0, 3.2, 0.4),
      P('bookshelf-5e881a', 4.6, -2.0, 2.0, -1.1),
    ],
  },
  {
    id: 'clinic', name: 'WARD 0 / CLINIC', tag: 'VITALS STABLE / NEXT PATIENT',
    accent: '#5ff0e0', bg: '#091417', bg2: '#12262c', floor: '#1d393f', grid: '#386069', ink: '#ebffff', muted: '#90b5b8',
    props: [
      P('hospital-bed-31132d', 2.5, -2.2, 1.1, -0.75),
      P('casualty-stretcher-965771', -2.3, -1.8, 0.9, 0.5),
      P('lab-bench-740e7b', -3.5, -3.2, 1.05, 0.8),
      P('centrifuge-benchtop-b76ef2', -3.45, -3.2, 0.4, 0.8, 1.04),
      P('research-microscope-77ce04', -3.0, -2.9, 0.36, 0.3, 1.05),
      P('medicine-cabinet-a9f13d', 3.7, -3.4, 1.4, -0.7),
      P('surgical-light-7628dd', 1.9, -0.9, 1.7, -0.5),
      P('touchline-stretcher-f08e97', 3.5, 1.15, 0.72, -1.0),
      P('alchemy-flask-b1b4fb', 2.5, -2.2, 0.34, 0, 0.72),
      P('clinical-vinyl-floor-tile-d5e53e', 0, -0.4, 0.03, 0, 0, { w: 4.2, shadowOff: true }),
    ],
  },
  {
    id: 'shrine', name: 'OLD SHRINE', tag: 'OLD GODS / DO NOT LOOK BACK',
    accent: '#ff5a3c', bg: '#140c0b', bg2: '#291715', floor: '#38241f', grid: '#6e453b', ink: '#fff0e6', muted: '#c3a093',
    props: [
      P('buddhist-temple-hall-f0aa09', 4.1, -5.2, 4.4, -0.5),
      P('ancestral-shrine-de7ed2', -3.7, -3.8, 2.6, 0.65),
      P('chinese-octagonal-pagoda-e8d7aa', -4.8, -5.9, 5.0, 0.5),
      P('crystal-dragon-683de4', 2.55, -1.8, 2.2, -1.0),
      P('cathedral-statue-36eaad', -2.55, -2.1, 1.9, 0.4),
      P('bronze-brazier-45d694', 1.9, 0.7, 1.1, -0.4),
      P('flame-brazier-bbf74a', -2.2, 1.0, 1.0, 0.2),
      P('cemetery-lantern-post-fed352', 3.55, 0.65, 1.9, -0.8),
      P('crystal-chandelier-55d279', 0, -2.8, 0.95, 0, 2.7, { shadowOff: true }),
    ],
  },
  {
    id: 'garage', name: 'GARAGE BAY 04', tag: 'PARTS & LABOR / NO REFUNDS',
    accent: '#ffd23e', bg: '#10110e', bg2: '#21231c', floor: '#32342a', grid: '#5c5f4d', ink: '#f5f4e8', muted: '#a8a58f',
    props: [
      P('cargo-forklift-91f591', 3.2, -3.0, 2.0, -0.8),
      P('electric-pallet-stacker-5d9e8a', -3.2, -2.8, 1.8, 0.7),
      P('upgradeable-assembly-workbench-a18ff3', 2.3, -1.7, 1.0, -0.6),
      P('tool-rack-f77b81', -2.0, -3.5, 1.8, 0.35),
      P('cargo-crate-696892', 3.9, -0.9, 1.0, -0.4),
      P('cargo-crate-9afc44', -4.1, -0.8, 0.75, 0.3),
      P('barrel-8d63c4', 1.75, 0.85, 0.9, 0.2),
      P('oil-drum-386c30', 2.45, 1.1, 0.95, -0.5),
      P('tyre-stack-ad4692', -1.75, 0.9, 0.8, 0.4),
      P('barrel-aadc94', 4.4, -2.2, 0.95, -0.2),
      P('alchemy-workbench-117b73', -4.2, -2.6, 0.95, 0.85),
    ],
  },
  {
    id: 'office', name: 'OFFICE / 9TH FLOOR', tag: 'OVERTIME / PLEASE HOLD',
    accent: '#7fd4ff', bg: '#0c1115', bg2: '#162028', floor: '#24303a', grid: '#405566', ink: '#edf6ff', muted: '#94a8b8',
    props: [
      P('faculty-office-desk-a6575a', 2.45, -2.2, 1.1, -0.65),
      P('office-desk-021eb3', -2.45, -2.0, 0.95, 0.55),
      P('office-chair-7c9874', 1.6, -1.1, 1.05, -1.2),
      P('meeting-chair-731ce0', -1.6, -1.2, 0.92, 0.8),
      P('multifunction-printer-3aa70b', 3.55, -3.4, 1.2, -0.7),
      P('filing-cabinet-f8a251', -3.55, -3.0, 1.3, 0.7),
      P('fabric-desk-screen-36a274', -3.45, -1.7, 1.7, 0.9),
      P('acoustic-planter-divider-3e9130', 3.65, -1.0, 1.3, -0.7),
      P('desk-monitor-32cfce', 2.45, -2.15, 0.42, -0.65, 1.07),
      P('desk-keyboard-6cd4d9', 2.45, -1.95, 0.055, -0.65, 1.07),
      P('computer-bench-run-lit-87d9cf', -4.3, -4.2, 1.4, 0.7),
    ],
  },
  {
    id: 'market', name: 'NIGHT MARKET', tag: 'CASH ONLY / BEST OFFER',
    accent: '#ffcf5a', bg: '#15100a', bg2: '#2b2013', floor: '#3d2f20', grid: '#775f43', ink: '#fff4e0', muted: '#c4ad8a',
    props: [
      P('glazed-shopfront-screen-ecd5d3', 4.0, -4.6, 3.2, -0.55),
      P('market-stall-7423ce', -3.05, -3.2, 2.4, 0.65),
      P('fruit-stand-4cc7d7', 2.5, -2.35, 1.8, -0.8),
      P('ramen-yatai-stall-53974b', -2.55, -1.05, 1.9, 0.8),
      P('shop-awning-f47171', -4.2, -4.3, 1.2, 0.9),
      P('hanging-shop-sign-18d2b0', 2.2, -2.6, 1.1, -0.6, 2.25, { shadowOff: true }),
      P('hanging-plant-basket-66a002', 2.05, -2.0, 0.8, 0, 2.65, { shadowOff: true }),
      P('ceramic-pot-stall-7e9181', 3.55, -1.1, 1.3, -0.9),
      P('back-bar-shelf-unit-11ab89', -4.3, -1.9, 2.0, 0.9),
      P('basket-of-produce-7420cf', -1.65, 0.9, 0.5, 0.2),
      P('fruit-stand-4cc7d7', 4.6, -0.1, 1.5, -1.15),
    ],
  },
  {
    id: 'coast', name: 'LOW TIDE COAST', tag: 'SALT & SIRENS / LAST FERRY',
    accent: '#ffd166', bg: '#07151a', bg2: '#0f2930', floor: '#3a4945', grid: '#667d78', ink: '#ecfcff', muted: '#90b4ba',
    props: [
      P('old-lighthouse-48ca6c', -4.4, -5.5, 5.2, 0.45),
      P('beach-hut-fc7649', 3.5, -3.7, 2.2, -0.7),
      P('beach-cafe-kiosk-9e8f6d', 4.1, -1.4, 2.3, -0.9),
      P('bay-fishing-boat-16e9df', -2.8, -2.0, 1.3, 0.7),
      P('beach-parasol-fd4530', 2.25, 0.7, 2.0, -0.5),
      P('beach-towel-adb6c0', -1.9, 0.75, 0.05, 0.35, 0, { w: 1.8, shadowOff: true }),
      P('sandcastle-ddc562', 1.55, 1.25, 0.5, -0.3),
      P('beach-ball-4b2a9b', -1.5, 1.35, 0.32, 0.4),
      P('boat-shed-74c94f', -4.9, -2.9, 2.8, 0.9),
      P('beach-bucket-dc52dd', 2.7, 1.45, 0.3, -0.5),
    ],
  },
  {
    id: 'farm', name: 'SUNRISE FARM', tag: 'CHORES FIRST / FRESH AIR',
    accent: '#f5c84b', bg: '#0f130a', bg2: '#1d2513', floor: '#323921', grid: '#5b673f', ink: '#f6f8e4', muted: '#a5ad8a',
    props: [
      P('alpine-hay-barn-3965e5', 3.9, -4.8, 3.8, -0.6),
      P('gabled-field-barn-cc6dd2', -5.4, -5.7, 4.6, 0.55),
      P('grain-silo-58ca67', -4.2, -3.3, 3.4, 0.4),
      P('farm-tractor-45750f', 2.65, -2.2, 1.5, -0.9),
      P('chicken-coop-371f97', -2.65, -1.6, 1.4, 0.7),
      P('hay-bale-079e8c', -1.65, 0.85, 0.6, 0.3),
      P('buckboard-wagon-59ec16', 3.65, -0.6, 1.3, -1.1),
      P('compact-tractor-35b84b', -4.3, -0.8, 1.3, 0.9),
      P('frozen-water-trough-61c835', 1.9, 1.25, 0.85, -0.4),
    ],
  },
  {
    id: 'space', name: 'ORBIT / DEEP SPACE', tag: 'NO ATMOSPHERE / ALL EYES UP',
    accent: '#6ea8ff', bg: '#060913', bg2: '#0f172e', floor: '#192136', grid: '#33436c', ink: '#eef4ff', muted: '#8ea1c7',
    props: [
      P('habitat-dome-8d3499', 4.1, -4.9, 3.4, -0.5),
      P('airlock-end-cap-acee1d', -3.8, -4.0, 2.8, 0.7),
      P('comms-dish-7b129a', -3.9, -2.1, 2.2, 0.6),
      P('comm-satellite-fdc2cd', -2.4, -2.6, 1.05, 0.4, 2.35, { shadowOff: true }),
      P('exploration-rover-7afd91', 2.55, -2.0, 1.3, -0.8),
      P('rover-charge-station-03535b', 3.75, -1.1, 1.4, -0.9),
      P('docking-ring-7b4286', 0.0, -3.6, 2.2, 0, 2.55, { shadowOff: true }),
      P('landing-pad-781932', 0.0, -0.5, 0.05, 0, 0, { w: 4.0, shadowOff: true }),
      P('crystal-cluster-624138', -2.25, 0.8, 0.8, 0.4),
      P('hemisphere-446fb6', -4.1, -0.8, 1.5, 0.6),
      P('cube-1565ea', -2.95, -1.0, 0.48, 0.5, 2.35, { shadowOff: true }),
      P('faceted-sphere-66c227', 2.2, 1.15, 0.55, 0.2),
    ],
  },
  {
    id: 'studio', name: 'STUDIO B / VOID FM', tag: 'ONE MORE TAKE / ON AIR',
    accent: '#ffcc66', bg: '#120d13', bg2: '#271925', floor: '#352934', grid: '#65505e', ink: '#fff1f5', muted: '#bba5b0',
    props: [
      P('concert-grand-piano-85c5b1', 2.85, -3.0, 1.5, -0.7),
      P('upright-piano-c0b0ef', -3.55, -3.6, 1.6, 0.7),
      P('guitar-b013ee', -2.0, -1.15, 1.3, 0.4),
      P('piano-bench-93e2b4', 1.7, -1.95, 0.55, -0.7),
      P('vintage-microphone-stand-c5ba82', -1.4, 0.8, 1.7, 0.2),
      P('orchestral-music-stand-5c1eee', -2.25, 0.4, 1.25, 0.4),
      P('large-studio-fresnel-bb3072', 3.45, 0.5, 1.85, -0.8),
      P('painted-cyclorama-backdrop-a50fc3', -4.4, -5.0, 3.6, 0.35),
      P('camera-dolly-6ba206', 3.9, -1.3, 0.95, -0.9),
      P('clapperboard-slate-ac5898', 1.6, 1.2, 0.36, -0.4),
    ],
  },
  {
    id: 'sports', name: 'SPORTS FIELD', tag: 'FIELD DAY / NO WHISTLE',
    accent: '#b9f94f', bg: '#0a120f', bg2: '#15261c', floor: '#233628', grid: '#436248', ink: '#f2ffe7', muted: '#9bb59d',
    props: [
      P('basketball-backboard-2624e9', 2.9, -2.4, 2.5, -0.7),
      P('football-goal-78fee1', -3.5, -3.4, 2.2, 0.6),
      P('high-jump-apparatus-84ac1d', 3.45, -0.4, 1.8, -0.9),
      P('vaulting-horse-c60494', -2.45, -1.65, 1.15, 0.5),
      P('wall-bars-2ab841', -4.1, -4.1, 2.6, 0.8),
      P('archery-target-762034', 1.6, 1.15, 1.4, -0.4),
      P('training-goal-50f1ca', 4.5, -2.9, 1.5, -0.8),
      P('training-bench-34f148', -2.2, 0.85, 0.5, 0.2),
      P('corner-flag-0b43b0', 3.6, 1.25, 1.1, -0.3),
    ],
  },
  {
    id: 'festival', name: 'HOLIDAY MIX', tag: 'ALL SEASONS / ONE NIGHT ONLY',
    accent: '#ffcc4d', bg: '#150d0f', bg2: '#2d191c', floor: '#392324', grid: '#704749', ink: '#fff3ea', muted: '#c6a09a',
    props: [
      P('village-christmas-tree-54277a', 3.65, -4.2, 4.4, -0.4),
      P('santa-s-sleigh-f1a047', -2.8, -2.8, 1.6, 0.6),
      P('reindeer-20ef93', -3.75, -2.0, 1.5, 1.0),
      P('christmas-market-stall-e0ebe9', -4.5, -4.8, 3.0, 0.7),
      P('jack-o-lantern-0b1ddb', 1.65, 1.05, 0.5, 0.3),
      P('porch-pumpkin-display-bbc997', 2.45, 0.95, 0.8, -0.6),
      P('la-catrina-b427ca', 2.65, -1.8, 1.8, -0.7),
      P('candy-cane-arch-c17ce3', -1.2, -2.8, 2.4, 0.15),
      P('string-light-run-01ba14', 0.0, -4.0, 0.85, 0, 2.85, { shadowOff: true, w: 5.0 }),
      P('evergreen-door-wreath-b126aa', -1.8, -3.1, 0.7, 0.1, 1.85, { shadowOff: true }),
    ],
  },
  {
    id: 'signal', name: 'SIGNAL ROOM', tag: 'CONSTRUCT ROOM / DO NOT FEED',
    accent: '#32f0ff', bg: '#060810', bg2: '#0d1422', floor: '#0f1a2a', grid: '#2a4964', ink: '#e9fdff', muted: '#7fa6b0',
    props: [
      P('holo-billboard-frame-96e583', 3.2, -3.6, 2.6, -0.45),
      P('floor-target-ring-d55035', 0.25, -0.2, 0.04, 0, 0.012, { w: 5.0, shadowOff: true }),
      P('ground-disc-signal-3d52e9', -2.35, -1.5, 0.8, 0.3, 0, { shadowOff: false }),
      P('construct-cube-1ea9dd', -2.9, -1.0, 0.62, 0.5, 2.45, { shadowOff: true }),
      P('cube-1565ea', 2.45, -0.7, 0.42, 0.2, 2.95, { shadowOff: true }),
      P('faceted-sphere-66c227', -2.05, 0.85, 0.55, 0.4),
      P('hemisphere-446fb6', 3.3, 0.65, 0.9, -0.4),
      P('beam-prism-8a841c', 1.75, 1.15, 0.5, 0.3),
      P('crystal-cluster-624138', -3.7, -2.2, 1.0, 0.5),
      P('holo-pad-ead662', 2.4, 1.15, 0.07, -0.3, 0, { w: 1.5, shadowOff: true }),
    ],
  },
  {
    id: 'terrain', name: 'MAP TABLE', tag: 'EVERY TILE / EVERY ROOM',
    accent: '#ffbe55', bg: '#0d1012', bg2: '#1b2225', floor: '#293135', grid: '#4a5a61', ink: '#f2f7f8', muted: '#9aabb0',
    props: [
      P('composite-plaza-tile-618067', 0.0, -0.4, 0.08, 0, 0, { w: 5.4, shadowOff: true }),
      P('cobblestone-street-tile-c1dca2', -2.9, 0.5, 0.08, 0.3, 0.01, { w: 3.6, shadowOff: true }),
      P('cleared-stone-path-tile-7e92bc', 2.7, -1.2, 0.08, -0.2, 0, { w: 3.6, shadowOff: true }),
      P('cafe-encaustic-floor-tile-7b0bc4', -2.0, -2.2, 0.08, 0.2, 0.01, { w: 2.8, shadowOff: true }),
      P('timber-deck-tile-39324d', 3.0, 1.25, 0.08, 0.4, 0, { w: 2.4, shadowOff: true }),
      P('composite-ramp-floor-tile-4a9e73', 3.2, -0.2, 0.35, 0.5, 0, { w: 2.0 }),
      P('dirt-terrain-blob-7227e6', -3.8, -3.4, 1.1, 0.4, 0),
      P('crater-terrain-blob-bd6af6', 4.1, -3.6, 0.9, -0.5, 0),
      P('battle-map-tile-69e0b1', 1.6, 1.35, 0.04, 0.25, 0, { w: 1.4, shadowOff: true }),
    ],
  },
];

function shade(hex, alpha) {
  const c = new THREE.Color(hex);
  const r = Math.round(c.r * 255), g = Math.round(c.g * 255), b = Math.round(c.b * 255);
  return `rgba(${r},${g},${b},${alpha})`;
}

function makeShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(0,0,0,0.68)');
  g.addColorStop(0.5, 'rgba(0,0,0,0.34)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

// Deterministic hash fallback for staging variants.
function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/* =====================================================================
   MODEL-RELATIVE PROP SCALE + STAGE SHADERS
   ===================================================================== */
const REF_H = 2.65;

/** Decide a prop's real-world footprint relative to the character height. */
function autoSize(entry, H) {
  const text = `${entry.title || ''} ${entry.slug || ''}`.toLowerCase();
  const role = entry.role || 'prop';
  const has = (re) => re.test(text);
  if (has(/cat tree|scratching post/)) return { axis: 'h', mult: 0.6 };
  if (has(/floor lamp|floor light/)) return { axis: 'h', mult: 0.82 };
  if (has(/\b(rug|doormat|mat|carpet|towel|tarp|blanket|dance floor|battle map|landing pad|holo pad|floor target|floor tile|vinyl floor|composite plaza|tile|street tile|path tile|timber deck|deck tile|terrain blob|crater|ground disc|manhole)\b/)) {
    if (has(/plaza|cobblestone|street|road|runway|tile/)) return { axis: 'w', mult: has(/composite plaza/) ? 1.15 : 0.82 };
    return { axis: 'w', mult: 0.78 };
  }
  if (has(/\b(tree|oak|pine|birch|blossom|willow|maple|palm|cypress|redwood|spruce|fir|christmas tree)\b/)) return { axis: 'h', mult: 1.16 };
  if (has(/\b(school|university|temple|pagoda|cathedral|church|castle|palace|tower|lighthouse|barn|silo|warehouse|hangar|greenhouse|conservatory|facade|storefront|shopfront|station|dome|habitat|airlock|mall|hotel|theatre|theater|museum|hospital|airport|observatory|office building|apartment|skyscraper|townhouse|manor|villa)\b/)) return { axis: 'h', mult: 1.9 };
  if (has(/\b(hut|shed|cabin|kiosk|stall|shop|booth|shelter|arch|gazebo|pavilion|awning|parasol|umbrella|canopy|tent)\b/)) {
    return { axis: 'h', mult: has(/arch|parasol|umbrella/) ? 0.8 : has(/shelter|booth|stall|kiosk/) ? 0.88 : 0.82 };
  }
  if (has(/\b(sofa|couch|armchair|chair|stool|bench|seat|booth|throne|rocking)\b/)) return { axis: 'h', mult: has(/armchair|sofa|couch/) ? 0.42 : 0.36 };
  if (has(/\b(bed|bunk|loft bed|stretcher|gurney|cot)\b/)) return { axis: 'h', mult: has(/loft|bunk/) ? 0.62 : 0.32 };
  if (has(/\b(desk|table|counter|island|workbench|altar|podium|lectern|dining|picnic)\b/)) return { axis: 'h', mult: 0.42 };
  if (has(/\b(wardrobe|armoire|bookcase|bookshelf|shelf|shelving|cabinet|locker|dresser|fridge|refrigerator|freezer|oven|stove|vending|arcade|console|jukebox|pinball)\b/)) {
    return { axis: 'h', mult: has(/arcade|vending|pinball/) ? 0.62 : 0.56 };
  }
  if (has(/\b(vehicle|car|taxi|hatchback|sedan|suv|coupe|truck|van|lorry|bus|coach|tractor|forklift|stacker|wagon|sleigh|boat|ship|ferry|yacht|canoe|kayak|bike|bicycle|motorcycle|scooter|train|locomotive|cart|buggy|kart)\b/)) {
    if (has(/bus|coach/)) return { axis: 'h', mult: 0.7 };
    if (has(/truck|van|lorry|tractor|forklift|stacker|train|locomotive/)) return { axis: 'h', mult: 0.58 };
    if (has(/boat|ship|ferry|yacht|canoe|kayak/)) return { axis: 'h', mult: 0.36 };
    if (has(/bike|bicycle|motorcycle|scooter/)) return { axis: 'h', mult: 0.35 };
    return { axis: 'h', mult: 0.48 };
  }
  if (has(/\b(street lamp|street light|streetlight|lamppost|lamp post|light post|signal post|telegraph|power pole|utility pole|flagpole|traffic light)\b/)) return { axis: 'h', mult: 1.05 };
  if (has(/\b(chandelier|ceiling|pendant|hanging|string light|wreath|shop sign|banner|mural|billboard|holo billboard)\b/)) {
    if (has(/billboard|mural|banner/)) return { axis: 'w', mult: 0.9 };
    return { axis: 'h', mult: 0.4 };
  }
  if (has(/\b(lamp|lantern|sconce|brazier|fireplace|candle|torch)\b/)) return { axis: 'h', mult: 0.34 };
  if (has(/\b(curtain|drape|blind)\b/)) return { axis: 'h', mult: 0.85 };
  if (has(/\b(mirror|screen|monitor|tv|television|display|aquarium|terrarium)\b/)) return { axis: 'h', mult: has(/aquarium|terrarium/) ? 0.42 : 0.4 };
  if (has(/\b(backpack|bag|satchel|suitcase|luggage|helmet|hat|shoe|boot|ball|cake|cup|mug|glass|plate|bowl|bottle|jar|can|book|toy|doll|plush|figure|tool|wrench|hammer|phone|camera|laptop|keyboard|globe|clock|radio|microscope|flask)\b/)) {
    return { axis: 'h', mult: has(/cake|globe|microscope|flask|laptop|radio|clock/)? 0.22 : 0.13 };
  }
  if (has(/\b(crate|barrel|drum|bin|trash|bucket|pot|planter|vase|urn|basket|box|chest|trunk)\b/)) return { axis: 'h', mult: has(/drum|barrel/) ? 0.34 : 0.24 };
  if (has(/\b(statue|sculpture|bust|trophy|figure)\b/)) return { axis: 'h', mult: 0.46 };
  if (has(/\b(bush|shrub|hedge|flower|fern|grass|reed|lily|azalea|topiary|vine|moss|succulent|cactus|branch|log|stump)\b/)) return { axis: 'h', mult: has(/cactus|topiary|hedge|azalea/) ? 0.4 : 0.2 };
  if (has(/\b(boulder|rock|stone|pebble|cliff|outcrop|crystal cluster|cluster)\b/)) return { axis: 'h', mult: 0.3 };
  if (has(/\b(truss|scaffold|goal|hoop|wall bars|net|fence|railing|gate)\b/)) return { axis: 'h', mult: 0.62 };
  if (has(/\b(sign|signpost|poster|frame|board|chalkboard|whiteboard|menu board|notice)\b/)) return { axis: 'h', mult: 0.48 };
  if (role === 'architecture' || role === 'backdrop') return { axis: 'h', mult: 1.8 };
  if (role === 'nature') return { axis: 'h', mult: 0.9 };
  if (role === 'furniture') return { axis: 'h', mult: 0.4 };
  if (role === 'fixture') return { axis: 'h', mult: 0.3 };
  if (role === 'creature') return { axis: 'h', mult: 0.26 };
  if (role === 'character') return { axis: 'h', mult: 0.58 };
  return { axis: 'h', mult: 0.17 };
}

let particleTexture = null;
function getParticleTexture() {
  if (particleTexture) return particleTexture;
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 1, 32, 32, 31);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.75)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  particleTexture = new THREE.CanvasTexture(c);
  return particleTexture;
}

const FLOOR_VERT = /* glsl */ `
varying vec3 vW;
varying float vDepth;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xyz;
  vDepth = -(viewMatrix * wp).z;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const FLOOR_FRAG = /* glsl */ `
uniform vec3 uFloor;
uniform vec3 uGrid;
uniform vec3 uAccent;
uniform float uStyle;
uniform float uTime;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;
varying vec3 vW;
varying float vDepth;
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
void main() {
  vec2 p = vW.xz;
  float r = length(p);
  vec3 col = uFloor;
  float grain = hash21(floor(p * 55.0)) - 0.5;
  if (uStyle < 0.5) {
    // PLUSHIE: felt field with a soft toy-rug glow.
    col = mix(uFloor, vec3(1.0, 0.82, 0.9), 0.16);
    float felt = hash21(floor(p * 38.0) + floor(vW.x * 6.0)) - 0.5;
    col += felt * 0.055 + grain * 0.03;
    col = mix(col, mix(uFloor, uAccent, 0.28), smoothstep(3.6, 0.5, r) * 0.4);
    col += vec3(0.04, 0.02, 0.03) * (sin(r * 6.5 - uTime * 0.6) * 0.5 + 0.5) * 0.35;
  } else if (uStyle < 1.5) {
    // V5 HERO CLAY: crisp seam floor with a hero spotlight and ring pulse.
    vec2 gf = abs(fract(p) - 0.5);
    float seam = smoothstep(0.47, 0.5, max(gf.x, gf.y));
    col = mix(uFloor * 0.7, uFloor * 1.14, smoothstep(5.6, 0.4, r));
    col = mix(col, uGrid, seam * 0.13);
    col += grain * 0.02;
  } else if (uStyle < 2.5) {
    // PSX: chunky checker tiles and hard grid lines.
    vec2 cell = floor(p / 1.6);
    float chk = mod(cell.x + cell.y, 2.0);
    col = mix(uFloor * 0.7, uFloor * 1.08, chk);
    vec2 gf = abs(fract(p / 0.8) - 0.5);
    float line = smoothstep(0.44, 0.5, max(gf.x, gf.y));
    col = mix(col, uGrid, line * 0.32);
  } else if (uStyle < 3.5) {
    // COZY: warm timber wash and an amber pool of light.
    float plank = sin(p.x * 3.0 + sin(p.y * 1.2) * 0.6) * 0.5 + 0.5;
    col = mix(uFloor * 0.74, mix(uFloor, vec3(0.95, 0.62, 0.3), 0.32), plank * 0.4);
    col += vec3(0.13, 0.065, 0.015) * smoothstep(5.2, 0.3, r);
    col += grain * 0.028;
  } else if (uStyle < 4.5) {
    // PAPER CUT: matte paper mat with cut seams and fibre.
    col = mix(uFloor * 0.8, uFloor * 1.08, smoothstep(5.0, 0.4, r));
    col += grain * 0.06;
    vec2 gf = abs(fract(p * 0.5) - 0.5);
    float seam = smoothstep(0.485, 0.5, max(gf.x, gf.y));
    col = mix(col, uGrid, seam * 0.18);
  } else if (uStyle < 5.5) {
    // HALFTONE: giant Ben-Day floor dots.
    float tone = smoothstep(5.2, 0.5, r);
    vec2 g = p * 3.6;
    float d = length(fract(g) - 0.5);
    float rad = mix(0.1, 0.44, tone);
    float dotm = 1.0 - smoothstep(rad - 0.05, rad + 0.05, d);
    col = mix(uFloor * 0.42, uFloor * 1.06, dotm);
    col = mix(col, uAccent, smoothstep(2.95, 2.7, r) * smoothstep(2.35, 2.6, r) * 0.3);
  } else if (uStyle < 6.5) {
    // GRAPHITE: sketch paper with crosshatch and pencil seams.
    col = mix(uFloor * 0.94, uFloor * 1.05, smoothstep(4.5, 0.3, r));
    float hatch = step(0.5, fract((p.x + p.y) * 2.6));
    float hatch2 = step(0.5, fract((p.x - p.y) * 3.4));
    col *= 0.92 + 0.06 * hatch + 0.04 * hatch2;
    col += (hash21(floor(p * 45.0)) - 0.5) * 0.09;
    vec2 gf = abs(fract(p * 0.5) - 0.5);
    float seam = smoothstep(0.49, 0.5, max(gf.x, gf.y));
    col = mix(col, uGrid, seam * 0.2);
  } else if (uStyle < 7.5) {
    // BLUEPRINT: 1m grid, 4m major grid, radial scan ring.
    vec2 gf = abs(fract(p) - 0.5);
    float line = smoothstep(0.465, 0.5, max(gf.x, gf.y));
    vec2 gm = abs(fract(p / 4.0) - 0.5);
    float major = smoothstep(0.48, 0.5, max(gm.x, gm.y));
    col = mix(uFloor * 0.7, uFloor, smoothstep(6.2, 0.5, r));
    col = mix(col, uGrid, line * 0.48 + major * 0.85);
    col = mix(col, uAccent, smoothstep(2.5, 2.28, r) * smoothstep(2.0, 2.22, r) * 0.62);
    col += vec3(0.03, 0.08, 0.1) * smoothstep(0.06, 0.0, abs(fract(r * 0.16 - uTime * 0.05) - 0.5));
  } else {
    // CRT.CSS: dark phosphor grid with scan bands.
    vec2 gf = abs(fract(p) - 0.5);
    float line = smoothstep(0.455, 0.5, max(gf.x, gf.y));
    col = mix(uFloor * 0.4, uFloor * 1.22, smoothstep(5.0, 0.5, r));
    col = mix(col, uGrid, line * 0.7);
    float scan = 0.8 + 0.2 * sin(gl_FragCoord.y * 2.2 + uTime * 5.0);
    col *= scan;
    col = mix(col, uAccent, smoothstep(2.45, 2.2, r) * smoothstep(1.95, 2.18, r) * 0.55);
    col += vec3(0.01, 0.04, 0.02) * hash21(floor(p * 22.0) + floor(uTime * 10.0));
  }
  float fog = smoothstep(uFogNear, uFogFar, vDepth);
  col = mix(col, uFogColor, fog);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;

export class RoomManager {
  constructor({ scene, ambient, key, rim, index, onProgress, onInfo, curatedOnly = true }) {
    this.scene = scene;
    this.ambient = ambient;
    this.key = key;
    this.rim = rim;
    this.index = index;
    this.onProgress = onProgress || (() => {});
    this.onInfo = onInfo || (() => {});
    this.roomIndex = 0;
    this.mode = 'curated';
    // The stand-alone lab passes curatedOnly=false to opt into the ALL-props
    // experiment; the fork keeps curated-only loading and featured guards.
    this.curatedOnly = curatedOnly !== false;
    this.token = 0;
    this.envRoot = new THREE.Group();
    this.envRoot.name = 'polyfork_environment';
    scene.add(this.envRoot);
    this.featured = null;
    this.featuredSlug = null;
    this.currentRoom = ROOMS[0];
    this.particles = null;
    this.modelHeight = REF_H;
    this.styled = null;
    this.floorMat = null;
    this.byRoom = new Map();
    this.bySlug = new Map();
    this.curatedSlugs = new Set();
    for (const r of ROOMS) {
      for (const prop of r.props || []) if (prop?.slug) this.curatedSlugs.add(prop.slug);
    }
    for (const p of index.props) {
      this.bySlug.set(p.slug, p);
      if (!this.byRoom.has(p.room)) this.byRoom.set(p.room, []);
      this.byRoom.get(p.room).push(p);
    }
    this.shadowTex = makeShadowTexture();
    this.shadowMat = new THREE.MeshBasicMaterial({
      map: this.shadowTex, transparent: true, opacity: 0.55, depthWrite: false, color: '#000000',
    });
    this.ringMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false });
    this.ringMatDim = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false });
    this.fog = new THREE.Fog('#000000', 8.5, 28);
    scene.fog = this.fog;
  }

  async initFonts() {
    try {
      await Promise.all([
        document.fonts.load('400 96px "VT323"'),
        document.fonts.load('700 40px "Pixelify Sans"'),
      ]);
    } catch (e) {
      // Canvas will fall back to monospace; no hard failure.
    }
  }

  setModelHeight(h) {
    if (Number.isFinite(h) && h > 0.4) this.modelHeight = h;
  }

  clearStage() {
    const remove = (obj) => {
      if (obj && obj.parent) obj.parent.remove(obj);
    };
    [this.floor, this.grid, this.ringA, this.ringB, this.ringC, this.blobShadow, this.rings, this.particles].forEach(remove);
    this.floor = this.grid = this.ringA = this.ringB = this.ringC = this.blobShadow = this.rings = this.particles = null;
    this.floorMat = null;
    this.featured = null;
    this.featuredSlug = null;
    // Remove all Polyfork wrappers from the environment root.
    while (this.envRoot.children.length) this.envRoot.remove(this.envRoot.children[0]);
  }

  buildStage(room) {
    const scene = this.scene;

    // Style-aware floor disc (shader covers plush felt, PSX checker, blueprint grid, CRT, ...).
    const floorGeo = new THREE.CircleGeometry(48, 64);
    this.floorMat = new THREE.ShaderMaterial({
      uniforms: {
        uFloor: { value: new THREE.Color(room.floor) },
        uGrid: { value: new THREE.Color(room.grid) },
        uAccent: { value: new THREE.Color(room.accent) },
        uStyle: SHARED.uStyle,
        uTime: SHARED.uTime,
        uFogColor: SHARED.uFogColor,
        uFogNear: SHARED.uFogNear,
        uFogFar: SHARED.uFogFar,
      },
      vertexShader: FLOOR_VERT,
      fragmentShader: FLOOR_FRAG,
    });
    this.floor = new THREE.Mesh(floorGeo, this.floorMat);
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.position.y = 0;
    scene.add(this.floor);

    // 1m floor grid (white geometry, tinted by the active style).
    this.grid = new THREE.GridHelper(80, 80, '#ffffff', '#ffffff');
    this.grid.position.y = 0.004;
    this.grid.material.transparent = true;
    this.grid.material.opacity = 0.2;
    this.grid.material.depthWrite = false;
    scene.add(this.grid);

    // Paper-doll pedestal rings.
    this.rings = new THREE.Group();
    this.ringMat.color.set(room.accent);
    this.ringMatDim.color.set(room.accent);
    const ringGeoA = new THREE.RingGeometry(2.02, 2.08, 72);
    const ringGeoB = new THREE.RingGeometry(2.82, 2.85, 72);
    const ringGeoC = new THREE.RingGeometry(0.95, 0.975, 56);
    this.ringA = new THREE.Mesh(ringGeoA, this.ringMat);
    this.ringB = new THREE.Mesh(ringGeoB, this.ringMatDim);
    this.ringC = new THREE.Mesh(ringGeoC, this.ringMatDim);
    for (const r of [this.ringA, this.ringB, this.ringC]) {
      r.rotation.x = -Math.PI / 2;
      r.position.y = 0.014;
      this.rings.add(r);
    }
    // Cardinal ticks.
    const tickMat = new THREE.MeshBasicMaterial({ color: room.accent, toneMapped: false });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.008, 0.26), tickMat);
      tick.position.set(Math.sin(a) * 2.45, 0.016, Math.cos(a) * 2.45);
      tick.rotation.y = a;
      this.rings.add(tick);
    }
    scene.add(this.rings);

    // Character contact shadow.
    const blobMat = new THREE.MeshBasicMaterial({
      map: this.shadowTex, transparent: true, opacity: 0.72, depthWrite: false, color: '#000000',
    });
    this.blobShadow = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.55), blobMat);
    this.blobShadow.rotation.x = -Math.PI / 2;
    this.blobShadow.position.set(0.05, 0.022, 0.02);
    scene.add(this.blobShadow);

    // Floating paper dust.
    const count = 80;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const seed = hash(room.id + ':' + i);
      positions[i * 3] = ((seed % 1000) / 1000 - 0.5) * 15;
      positions[i * 3 + 1] = 0.4 + ((seed >> 7) % 1000) / 1000 * 4.2;
      positions[i * 3 + 2] = -5.5 + ((seed >> 13) % 1000) / 1000 * 7.5;
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.particles = new THREE.Points(pg, new THREE.PointsMaterial({
      color: room.accent, size: 0.05, map: getParticleTexture(), transparent: true, opacity: 0.55,
      depthWrite: false, sizeAttenuation: true, alphaTest: 0.02,
    }));
    scene.add(this.particles);

    // Atmosphere.
    this.fog.color.set(room.bg2);
    this.fog.near = 8.2;
    this.fog.far = 29;
    this.ambient.color.set('#ffffff');
    this.ambient.intensity = 0.95;
    this.key.color.set('#fff1dc');
    this.key.intensity = 1.2;
    this.rim.color.set(room.accent);
    this.rim.intensity = 0.55;

    this.currentRoom = room;
    this.setStyleTint(this.lastStyleId || 'clay');
  }

  setStyleTint(styleId) {
    this.lastStyleId = styleId;
    const tint = envTint(styleId);
    const styled = styleRoom(this.currentRoom, styleId);
    this.styled = styled;
    this.ambient.intensity = tint.ambient;
    this.key.intensity = tint.key;
    this.key.color.set(tint.tint);
    this.rim.color.set(styled.accent);
    this.rim.intensity = styleId === 'blueprint' ? 0.72 : styleId === 'crt' ? 0.68 : styleId === 'plushie' ? 0.78 : styleId === 'cozy' ? 0.72 : 0.55;

    // Atmosphere + shared prop shader uniforms.
    this.fog.color.set(styled.fog);
    this.fog.near = tint.fogNear;
    this.fog.far = tint.fogFar;
    SHARED.uRoomAccent.value.set(styled.accent);
    SHARED.uRoomBg.value.set(styled.bg2);
    SHARED.uFogColor.value.set(styled.fog);
    SHARED.uFogNear.value = tint.fogNear;
    SHARED.uFogFar.value = tint.fogFar;

    if (this.floorMat) {
      this.floorMat.uniforms.uFloor.value.set(styled.floor);
      this.floorMat.uniforms.uGrid.value.set(styled.grid);
      this.floorMat.uniforms.uAccent.value.set(styled.accent);
    }
    if (this.grid) {
      this.grid.material.color.set(styled.grid);
      this.grid.material.opacity = styleId === 'blueprint' || styleId === 'crt' ? 0.08 : styleId === 'graphite' ? 0.38 : 0.2;
    }
    if (this.ringMat) this.ringMat.color.set(styled.accent);
    if (this.ringMatDim) this.ringMatDim.color.set(styled.accent);
    if (this.shadowMat) this.shadowMat.color.set(styleId === 'blueprint' ? '#052b40' : styleId === 'crt' ? '#010a05' : '#000000');
    if (this.blobShadow && this.blobShadow.material) {
      this.blobShadow.material.opacity = styleId === 'plushie' ? 0.55 : 0.72;
      this.blobShadow.material.color.set(styleId === 'blueprint' ? '#052b40' : styleId === 'crt' ? '#010a05' : '#000000');
    }
    if (this.particles) {
      const pm = this.particles.material;
      const pc = {
        plushie: '#fff0f6', psx: styled.accent, cozy: '#ffd27a', blueprint: '#bff6ff', crt: '#7dffb5',
        graphite: '#4a443b', halftone: styled.accent, paper: '#fff3df', clay: styled.accent,
      }[styleId] || styled.accent;
      pm.color.set(pc);
      pm.size = styleId === 'cozy' ? 0.085 : styleId === 'plushie' ? 0.072 : styleId === 'psx' ? 0.055 : styleId === 'blueprint' ? 0.038 : 0.05;
      pm.opacity = styleId === 'cozy' ? 0.85 : styleId === 'plushie' ? 0.62 : styleId === 'crt' ? 0.48 : 0.52;
      pm.blending = (styleId === 'cozy' || styleId === 'plushie') ? THREE.AdditiveBlending : THREE.NormalBlending;
      pm.needsUpdate = true;
    }
  }

  /** Curated props keep their hand-set heights, locked to the current model height. */
  makeCuratedSpecs(room) {
    const fit = (this.modelHeight || REF_H) / REF_H;
    return room.props.map((p) => {
      const out = { ...p };
      if (out.h) out.h *= fit;
      if (out.w) out.w *= fit;
      if (out.y && out.y > 0.06) out.y *= fit;
      return out;
    });
  }

  /** Pack a whole room library around the doll with true-to-model scale and no overlaps. */
  layoutAll(entries, H) {
    const fit = H / REF_H;
    const gap = 0.34 * H;
    const rowMax = 8.6 * H;
    const aisle = 2.25 * fit * 2;
    const zFront = -3.4 * fit;
    const compact = entries.length > 130;

    // Build scaled specs. `fs` is a uniform gallery factor (1 = true model scale);
    // large libraries get a compact collector-plaza scale so every prop fits
    // inside the fog and stays readable behind the character.
    const buildItems = (fs) => entries.map((e, i) => {
      const rule = autoSize(e, H);
      const dims = e.dims || [1, 1, 1];
      const dx = Math.max(dims[0] || 1, 0.05);
      const dy = Math.max(dims[1] || 1, 0.05);
      const dz = Math.max(dims[2] || 1, 0.05);
      const seed = hash(e.slug + ':' + i);
      let rot = ((seed % 360) / 360 - 0.5) * 0.34 + (rule.axis === 'w' && ((seed >> 5) % 2) ? Math.PI / 2 : 0);
      // Very flat / very long props (rugs, fields, ground slabs, long beams) are
      // scaled by their footprint so a single piece cannot swallow the gallery.
      const flat = Math.max(dx, dz) / dy > 2.6;
      if (flat && rule.axis !== 'w') {
        const target = 0.92 * H * fs;
        const depthLong = dz > dx;
        if (depthLong) rot += Math.PI / 2;
        const s = target / Math.max(dx, dz);
        return {
          spec: { slug: e.slug, w: s * dx, rot, y: 0 },
          estW: target, estH: s * dy, estD: s * Math.min(dx, dz),
        };
      }
      if (rule.axis === 'w') {
        const target = Math.max(0.4 * H, Math.min(rule.mult * H, 2.2 * H)) * fs;
        return {
          spec: { slug: e.slug, w: target, rot, y: 0 },
          estW: target, estH: target * (dy / dx), estD: Math.min(target * (dz / dx), 1.6 * H * fs),
        };
      }
      const target = Math.max(0.07 * H, Math.min(rule.mult * H, 2.4 * H)) * fs;
      return {
        spec: { slug: e.slug, h: target, rot, y: 0 },
        estW: Math.min(target * (dx / dy), 3.6 * H * fs), estH: target, estD: Math.min(target * (dz / dy), 1.6 * H * fs),
      };
    });

    // ---- Small / medium libraries: big props flank the doll near the stage. ----
    if (!compact) {
      const items = buildItems(1);
      items.sort((a, b) => b.estH - a.estH || b.estW - a.estW);
      const sideMax = rowMax * 0.5;
      const capD = 1.45 * H;
      const rows = [];
      const newRow = () => ({ left: [], right: [], leftW: 0, rightW: 0, depth: 0 });
      let cur = newRow();
      const pushRow = () => { if (cur.left.length || cur.right.length) rows.push(cur); };
      for (const it of items) {
        const w = Math.min(it.estW, sideMax);
        const fitsL = cur.leftW + (cur.left.length ? gap : 0) + w <= sideMax;
        const fitsR = cur.rightW + (cur.right.length ? gap : 0) + w <= sideMax;
        if ((!fitsL && !fitsR) && (cur.left.length || cur.right.length)) {
          pushRow();
          cur = newRow();
        }
        const useLeft = w > sideMax ? true : (fitsL && (!fitsR || cur.leftW <= cur.rightW));
        if (useLeft) {
          cur.left.push({ ...it, w });
          cur.leftW += w + (cur.left.length > 1 ? gap : 0);
        } else {
          cur.right.push({ ...it, w });
          cur.rightW += w + (cur.right.length > 1 ? gap : 0);
        }
        cur.depth = Math.max(cur.depth, Math.min(it.estD, capD));
      }
      pushRow();
      const gapZ = 0.3 * H;
      let zf = zFront;
      rows.forEach((row, ri) => {
        const zc = zf - row.depth / 2;
        const place = (list, dir) => {
          let edge = aisle / 2;
          list.forEach((it, k) => {
            it.spec.x = dir * (edge + it.w / 2);
            it.spec.z = zc + ((hash(it.spec.slug + ':' + ri + ':' + k) % 100) / 100 - 0.5) * 0.08 * H;
            edge += it.w + gap;
          });
        };
        place(row.left, -1);
        place(row.right, 1);
        zf -= row.depth + gapZ;
      });
      return items.map((it) => it.spec);
    }

    // ---- Large libraries: compact collector plaza. Small items line the aisle
    // near the doll; rows get wider and taller with distance and large items
    // form a back skyline. Everything fits inside the camera frustum + fog. ----
    const camDist = 7.4;
    const maxDepth = 23.0 * fit;
    const sideLimit = 6.0 * fit;
    let fs = Math.max(0.3, Math.min(1, Math.sqrt(130 / entries.length)));
    let rows = [];
    let totalD = 0;
    let finalItems = [];
    let gapX = 0.2;
    let gapZ = 0.15;
    for (let iter = 0; iter < 20; iter++) {
      gapX = Math.max(0.06, 0.26 * H * fs);
      gapZ = Math.max(0.05, 0.16 * H * fs);
      const items = buildItems(fs);
      const cap = 1.45 * H * fs;
      for (const it of items) {
        if (it.estW > sideLimit * 0.9) {
          const k = (sideLimit * 0.9) / it.estW;
          if (it.spec.h != null) it.spec.h *= k;
          else if (it.spec.w != null) it.spec.w *= k;
          it.estW *= k; it.estH *= k; it.estD *= k;
        }
        it.estD = Math.min(it.estD, cap);
      }
      items.sort((a, b) => a.estH - b.estH || a.estW - b.estW);
      rows = [];
      let idx = 0;
      let zNear = zFront;
      while (idx < items.length) {
        // Widest horizontal slice that still projects inside the stage at this depth.
        const zEst = zNear - 0.45 * H * fs;
        const halfW = Math.min(7.6, Math.max(2.9, 0.34 * (camDist - zEst)));
        const sideCap = Math.max(0.85, Math.min(sideLimit, halfW - aisle / 2));
        const row = { left: [], right: [], leftW: 0, rightW: 0, depth: 0, cap: sideCap };
        while (idx < items.length) {
          const it = items[idx];
          const w = it.estW;
          // A wide item in a narrow front slice widens just this row to fit it.
          const capNow = Math.max(row.cap, w);
          const fitsL = row.leftW + (row.left.length ? gapX : 0) + w <= capNow;
          const fitsR = row.rightW + (row.right.length ? gapX : 0) + w <= capNow;
          if (!fitsL && !fitsR) break;
          const useLeft = fitsL && (!fitsR || row.leftW <= row.rightW);
          if (useLeft) {
            row.left.push({ ...it, w });
            row.leftW += w + (row.left.length > 1 ? gapX : 0);
          } else {
            row.right.push({ ...it, w });
            row.rightW += w + (row.right.length > 1 ? gapX : 0);
          }
          row.cap = capNow;
          row.depth = Math.max(row.depth, it.estD);
          idx++;
        }
        if (!row.left.length && !row.right.length) break;
        rows.push(row);
        zNear -= row.depth + gapZ;
      }
      totalD = rows.reduce((a, r) => a + r.depth + gapZ, 0);
      finalItems = items;
      if (totalD <= maxDepth || fs <= 0.2) break;
      fs = Math.max(0.2, fs * Math.max(0.8, Math.min(0.96, Math.sqrt(maxDepth / totalD))));
    }

    let zc = zFront;
    rows.forEach((row, ri) => {
      const mid = zc - row.depth / 2;
      const place = (list, dir) => {
        let edge = aisle / 2;
        list.forEach((it, k) => {
          it.spec.x = dir * (edge + it.w / 2);
          it.spec.z = mid + ((hash(it.spec.slug + ':' + ri + ':' + k) % 100) / 100 - 0.5) * 0.05 * H * fs;
          edge += it.w + gapX;
        });
      };
      place(row.left, -1);
      place(row.right, 1);
      zc -= row.depth + gapZ;
    });
    this.galleryStats = { count: entries.length, fs: Number(fs.toFixed(3)), rows: rows.length, depth: Number(totalD.toFixed(2)) };
    return finalItems.map((it) => it.spec);
  }

  makeSpecs(room, mode = this.mode) {
    if (!this.curatedOnly && mode === 'all') {
      const entries = this.byRoom.get(room.id) || [];
      return this.layoutAll(entries, this.modelHeight || REF_H);
    }
    return this.makeCuratedSpecs(room);
  }

  async load(roomIndex, mode = this.mode) {
    const token = ++this.token;
    this.roomIndex = roomIndex;
    this.mode = this.curatedOnly ? 'curated' : (mode || 'curated');
    const room = ROOMS[roomIndex];
    const loadingInfo = { room, loading: true, count: 0, total: 0 };
    if (!this.curatedOnly) loadingInfo.mode = this.mode;
    this.onInfo(loadingInfo);
    this.clearStage();
    this.buildStage(room);
    const specs = this.makeSpecs(room, this.mode);
    const total = specs.length;
    this.onProgress({ done: 0, total, failed: 0, loading: true });

    let done = 0;
    let failed = 0;
    let cursor = 0;
    const workers = Math.min(8, total);
    const run = async () => {
      while (cursor < specs.length) {
        if (token !== this.token) return;
        const spec = specs[cursor++];
        if (this.curatedOnly && !this.curatedSlugs.has(spec.slug)) { failed++; done++; continue; }
        try {
          const mod = await import(`../assets/polyfork/${spec.slug}.mjs`);
          if (token !== this.token) return;
          const make = mod.createAsset || mod.default;
          const asset = make ? make({}) : null;
          if (asset && asset.isObject3D) {
            this.placeProp(spec);
            await this.attachProp(asset, spec);
          } else {
            failed++;
          }
        } catch (err) {
          failed++;
          if (failed <= 3) console.warn('Polyfork asset failed:', spec.slug, err);
        }
        done++;
        if (token !== this.token) return;
        if (!this.curatedOnly && this.mode === 'all') {
          this.onProgress({ done, total, failed, loading: true });
        }
      }
    };
    await Promise.all(Array.from({ length: workers }, run));
    if (token !== this.token) return;
    this.onProgress({ done, total, failed, loading: false });
    const doneInfo = { room, loading: false, count: total - failed, total, failed };
    if (!this.curatedOnly) doneInfo.mode = this.mode;
    this.onInfo(doneInfo);
  }

  placeProp(spec) {
    // Kept only as a lightweight placeholder hook; real placement happens once the asset is built.
    return spec;
  }

  async attachProp(asset, spec) {
    // Normalise in the wrapper's identity space, then place the wrapper.
    const wrap = new THREE.Group();
    wrap.add(asset);
    wrap.updateMatrixWorld(true);
    asset.updateMatrixWorld(true);
    let box = new THREE.Box3().setFromObject(asset);
    const size = box.getSize(new THREE.Vector3());
    if (!isFinite(size.x) || !isFinite(size.y) || !isFinite(size.z) || size.y <= 1e-5) {
      throw new Error('invalid bounds');
    }
    let scaleS;
    if (spec.h) scaleS = spec.h / size.y;
    else if (spec.w) scaleS = spec.w / Math.max(size.x, size.z, 1e-4);
    else scaleS = ((this.modelHeight || REF_H) * 0.22) / Math.max(size.x, size.y, size.z);
    if (!isFinite(scaleS) || scaleS <= 0) scaleS = 1;
    asset.scale.multiplyScalar(scaleS);
    wrap.updateMatrixWorld(true);
    asset.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(asset);
    const center = box.getCenter(new THREE.Vector3());
    asset.position.x -= center.x;
    asset.position.z -= center.z;
    asset.position.y -= box.min.y;
    wrap.position.set(spec.x || 0, spec.y || 0, spec.z || 0);
    wrap.rotation.y = spec.rot || 0;
    wrap.updateMatrixWorld(true);

    // Animated Polyfork assets keep their built-in tick (flyers, doors, hatches).
    if (asset.userData && typeof asset.userData.tick === 'function') wrap.userData.tick = asset.userData.tick;
    wrap.userData.slug = spec.slug;

    // Replace every mesh material with the shared, style-aware prop shader.
    stylizeProp(wrap, ((hash(spec.slug || 'prop') % 1000) / 1000) * 0.9 + 0.05);

    this.envRoot.add(wrap);

    // Grounded contact shadow unless the prop is flat, hung, or explicitly off.
    const finalBox = new THREE.Box3().setFromObject(wrap);
    const fsize = finalBox.getSize(new THREE.Vector3());
    const isFlat = fsize.y < 0.16;
    if (!spec.shadowOff && (spec.y || 0) < 0.06 && !isFlat) {
      const foot = Math.max(fsize.x, fsize.z, 0.7);
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(foot * 1.25, foot * 1.05), this.shadowMat);
      sh.rotation.x = -Math.PI / 2;
      sh.position.set(spec.x || 0, 0.013, spec.z || 0);
      sh.renderOrder = 1;
      sh.userData.isShadow = true;
      this.envRoot.add(sh);
    }
    return wrap;
  }

  async stageFeatured(slug) {
    if (!slug) return;
    if (this.curatedOnly && !this.curatedSlugs.has(slug)) {
      this.onInfo({ featured: slug, featuredFailed: true });
      return;
    }
    const old = this.envRoot.children.find((c) => c.userData.featured);
    if (old) this.envRoot.remove(old);
    try {
      const mod = await import(`../assets/polyfork/${slug}.mjs`);
      const make = mod.createAsset || mod.default;
      const asset = make ? make({}) : null;
      if (!asset || !asset.isObject3D) throw new Error('no asset');
      // Featured props scale to the model too, so a tiny cup or a huge temple both read right.
      const H = this.modelHeight || REF_H;
      const entry = this.bySlug.get(slug);
      const rule = entry ? autoSize(entry, H) : { axis: 'h', mult: 0.4 };
      let spec;
      if (rule.axis === 'w') {
        const w = Math.max(0.45 * H, Math.min(rule.mult * H, 1.5 * H));
        spec = { slug, x: 2.5, z: 0.55, w, rot: -0.45, y: 0 };
      } else {
        const h = Math.max(0.24 * H, Math.min(rule.mult * H, 1.18 * H));
        const dims = entry?.dims || [1, 1, 1];
        const wide = (dims[0] || 1) / Math.max(dims[1] || 1, 0.05) > 1.05;
        const x = wide ? 2.55 : 2.4;
        const z = wide ? -1.1 : 0.62;
        spec = { slug, x, z, h, rot: -0.45, y: 0 };
      }
      const wrap = await this.attachProp(asset, spec);
      wrap.userData.featured = true;
      this.featured = wrap;
      this.featuredSlug = slug;
      this.onInfo({ featured: slug });
    } catch (err) {
      console.warn('Featured prop failed:', slug, err);
      this.onInfo({ featured: slug, featuredFailed: true });
    }
  }

  update(time) {
    if (this.particles) {
      this.particles.rotation.y = Math.sin(time * 0.04) * 0.28;
      this.particles.position.y = Math.sin(time * 0.3) * 0.08;
    }
    // Drive built-in Polyfork prop animations (flyers, doors, hatches, flags) when the set is small enough.
    const kids = this.envRoot.children;
    if (kids.length <= 130) {
      for (let i = 0; i < kids.length; i++) {
        const tick = kids[i].userData && kids[i].userData.tick;
        if (tick) {
          try { tick(time); } catch (e) { /* asset tick is best-effort */ }
        }
      }
    }
  }
}
