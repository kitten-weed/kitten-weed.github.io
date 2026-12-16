import * as THREE from 'three';
import { PLATFORM } from './config.js';
import { createAsciiPlane, createDrippyTitlePlane } from './ascii.js';

export function createStagingPlatform(scene, bestStats) {
  const group = new THREE.Group();
  scene.add(group);

  const { Y, HALF_X, HALF_Z } = PLATFORM;
  const deckMatA = new THREE.MeshStandardMaterial({ color: 0xe6e2d8, roughness: 0.72, metalness: 0.08, flatShading: true });
  const deckMatB = new THREE.MeshStandardMaterial({ color: 0x22242c, roughness: 0.72, metalness: 0.08, flatShading: true });
  const trimMat  = new THREE.MeshStandardMaterial({ color: 0xd92b3a, roughness: 0.48, flatShading: true });

  const tilesX = 6, tilesZ = 5;
  const sx = (HALF_X * 2) / tilesX;
  const sz = (HALF_Z * 2) / tilesZ;
  const tileGeo = new THREE.BoxGeometry(sx - 0.04, 0.34, sz - 0.04);

  for (let ix = 0; ix < tilesX; ix++) {
    for (let iz = 0; iz < tilesZ; iz++) {
      const m = new THREE.Mesh(tileGeo, (ix + iz) % 2 === 0 ? deckMatA : deckMatB);
      m.position.set(-HALF_X + sx * (ix + 0.5), Y - 0.17, -HALF_Z + sz * (iz + 0.5));
      m.receiveShadow = true;
      group.add(m);
    }
  }

  const frontEdge = new THREE.Mesh(new THREE.BoxGeometry(HALF_X * 2 + 0.16, 0.14, 0.16), trimMat);
  frontEdge.position.set(0, Y - 0.02, -HALF_Z);
  group.add(frontEdge);

  const drippyTitle = createDrippyTitlePlane(5.1);
  drippyTitle.mesh.position.set(0, 3.85, -6.2);
  group.add(drippyTitle.mesh);

  const cuePlane = createAsciiPlane([
    '▲ JUMP / WALK OFF ▲'
  ], 0.76, { color: '#d92b3a', stroke: '#f2eee6', fontSize: 50 });
  cuePlane.position.set(0, Y + 0.04, -HALF_Z + 0.7);
  cuePlane.rotation.x = -Math.PI / 2;
  group.add(cuePlane);

  let bestMonolith = null;

  function refreshBest(stats) {
    if (bestMonolith) {
      group.remove(bestMonolith);
      bestMonolith.geometry.dispose();
      bestMonolith.material.map.dispose();
      bestMonolith.material.dispose();
    }
    bestMonolith = createAsciiPlane([
      `BEST ${String(stats.score).padStart(6, '0')}`,
      `MAX  ${String(stats.speed).padStart(4, '0')} KM/H`
    ], 2.15, { color: '#191a1f', stroke: '#f2eee6', fontSize: 68 });
    bestMonolith.position.set(0, 0.85, -5.6);
    group.add(bestMonolith);
  }

  refreshBest(bestStats);

  return { group, refreshBest, updateTitle: drippyTitle.update };
}
