import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { TUNNEL, PLATFORM, ZONES } from './config.js';
import { loadBest, saveBest } from './storage.js';
import { SoundEngine } from './audio.js';
import { createColorGradingPass } from './postfx.js';
import { createAsciiPlane } from './ascii.js';
import { createTunnelSystem } from './tunnel.js';
import { createStagingPlatform } from './platform.js';
import { createCatgirlPlayer } from './catgirl.js';
import { createObstacleSystem } from './obstacles.js';
import { create3DMuteButton } from './mute3d.js';

const sfx = new SoundEngine();
let bestStats = loadBest();
if (window.RatUnlocks) window.RatUnlocks.report('f4ll', { score: bestStats.score, speed: bestStats.speed }, { silent: true });

// Renderer + Restrained GI (Zero Bloom)
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance'
});
const initDpr = Math.min(window.devicePixelRatio || 1, 2);
renderer.setPixelRatio(initDpr);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(ZONES[0].bgInt);

try {
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.36;
  pmrem.dispose();
} catch (_) {}

const camera = new THREE.PerspectiveCamera(66, window.innerWidth / window.innerHeight, 0.1, 340);
scene.add(camera);
const muteBtn3D = create3DMuteButton(camera, sfx);
const postfx = createColorGradingPass(renderer);

window.addEventListener('resize', () => {
  const p = Math.min(window.devicePixelRatio || 1, 2);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(p);
  renderer.setSize(window.innerWidth, window.innerHeight);
  postfx.resize(window.innerWidth, window.innerHeight, p);
});

// Lighting
scene.add(new THREE.HemisphereLight(0xffffff, 0x3a3d4c, 0.72));
const dirLight = new THREE.DirectionalLight(0xfffaf0, 1.15);
dirLight.position.set(10, 16, 12);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(1024, 1024);
dirLight.shadow.camera.near = 1;
dirLight.shadow.camera.far = 65;
dirLight.shadow.camera.left = -16;
dirLight.shadow.camera.right = 16;
dirLight.shadow.camera.top = 16;
dirLight.shadow.camera.bottom = -16;
scene.add(dirLight);

const zonePointLight = new THREE.PointLight(ZONES[0].inkInt, 2.2, 65, 1.4);
zonePointLight.position.set(0, 2, -16);
scene.add(zonePointLight);

// Subsystems
const tunnel = createTunnelSystem(scene);
const platform = createStagingPlatform(scene, bestStats);
const catgirl = createCatgirlPlayer(scene);
const obstacleSys = createObstacleSystem(scene, tunnel);

let scoreBannerMesh = null;
let scoreBannerS = -999;
const _p0 = new THREE.Vector3();
const _tVec = new THREE.Vector3();
const _nVec = new THREE.Vector3();
const _bVec = new THREE.Vector3();

function spawnScoreBanner(scoreVal, zoneIdx) {
  if (scoreBannerMesh) {
    scene.remove(scoreBannerMesh);
    scoreBannerMesh.geometry.dispose();
    scoreBannerMesh.material.map.dispose();
    scoreBannerMesh.material.dispose();
  }
  const z = ZONES[zoneIdx % 4];
  scoreBannerMesh = createAsciiPlane([
    `${z.name}`,
    `SCORE ${String(Math.floor(scoreVal)).padStart(6, '0')}`
  ], 3.8, { color: z.textHex, stroke: z.strokeHex, fontSize: 72 });
  scoreBannerS = 145.0;
  scene.add(scoreBannerMesh);
}

// Game State
let gameState = 'PLATFORM'; // 'PLATFORM' | 'FALLING' | 'SPLAT'
let playerU = 0.0, playerV = 0.0, playerZ = 1.2, playerYaw = Math.PI;
let platX = 0.0, platZ = 1.2;
let velU = 0.0, velV = 0.0, rollAngle = 0.0;
let scrollDist = 0.0, speedKmh = 210.0, score = 0.0, nextMilestone = 1000;
let currentZone = 0, zoneMixVisual = 0.0;
let glitchTimer = 0.0, splatTimer = 0.0;

const keys = {};
let mouseActive = false, mouseNormX = 0.0, mouseNormY = 0.0;

window.addEventListener('keydown', (e) => {
  sfx.init();
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (k === 'r') resetToPlatform();
  else if (k === 'm') muteBtn3D.toggle();
  else if (k === ' ' && gameState === 'PLATFORM') startFall();
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
    mouseActive = false;
  }
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
window.addEventListener('pointermove', (e) => {
  mouseNormX = (e.clientX / window.innerWidth) * 2.0 - 1.0;
  mouseNormY = -((e.clientY / window.innerHeight) * 2.0 - 1.0);
  if (gameState === 'FALLING') mouseActive = true;
});
window.addEventListener('pointerdown', (e) => {
  if (muteBtn3D.handlePointerDown(e.clientX, e.clientY)) return;
  sfx.init();
  if (gameState === 'PLATFORM') startFall();
});

function applyZoneTheme(zoneIdx) {
  const z = ZONES[zoneIdx % 4];
  scene.background.setHex(z.bgInt);
  zonePointLight.color.setHex(z.inkInt);
  tunnel.applyZoneColors(z);
  catgirl.applyZoneContrast(zoneIdx % 4);
  postfx.uniforms.uShadowTint.value.setRGB(z.shadowTint[0], z.shadowTint[1], z.shadowTint[2]);
  postfx.uniforms.uHighTint.value.setRGB(z.highTint[0], z.highTint[1], z.highTint[2]);
}

function startFall() {
  gameState = 'FALLING';
  playerU = THREE.MathUtils.clamp(platX, -4.0, 4.0);
  playerV = PLATFORM.Y + 1.05;
  playerZ = platZ;
  playerYaw = Math.PI;
  velU = 0.0;
  velV = 0.0;
  speedKmh = 230.0;
  score = 0.0;
  nextMilestone = 1000;
  catgirl.coreDot.visible = true;
  catgirl.coreRing.visible = true;
  sfx.playJump();
}

function resetToPlatform() {
  if (score > 0) {
    bestStats = saveBest(score, speedKmh);
    platform.refreshBest(bestStats);
    if (window.RatUnlocks) window.RatUnlocks.report('f4ll', { score: bestStats.score, speed: bestStats.speed });
  }
  gameState = 'PLATFORM';
  platX = 0.0;
  platZ = 1.2;
  playerU = 0.0;
  playerV = PLATFORM.Y + 1.05;
  playerZ = platZ;
  playerYaw = Math.PI;
  velU = 0.0;
  velV = 0.0;
  rollAngle = 0.0;
  speedKmh = 210.0;
  score = 0.0;
  nextMilestone = 1000;
  currentZone = 0;
  zoneMixVisual = 0.0;
  glitchTimer = 0.0;
  splatTimer = 0.0;

  postfx.uniforms.uChroma.value = 0.0;
  platform.group.visible = true;
  platform.group.position.set(0, 0, 0);

  catgirl.playerRoot.position.set(platX, PLATFORM.Y + 1.05, platZ);
  catgirl.playerRoot.rotation.set(0, Math.PI, 0);
  catgirl.resetPose();

  if (scoreBannerMesh) {
    scene.remove(scoreBannerMesh);
    scoreBannerMesh = null;
  }
  applyZoneTheme(0);
  obstacleSys.reset(0);
  obstacleSys.setVisible(true);
}

resetToPlatform();

// Main Loop
let lastTime = performance.now();
let elapsed = 0.0;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000.0);
  lastTime = now;
  elapsed += dt;
  catgirl.glitchUniforms.uTime.value = elapsed;
  if (gameState !== 'SPLAT') catgirl.update(elapsed, dt);

  const worldSpeed = gameState === 'FALLING' ? (speedKmh / 3.6) : (gameState === 'PLATFORM' ? 14.0 : 0.0);
  if (gameState !== 'SPLAT') {
    scrollDist += worldSpeed * dt;
    tunnel.advancePhase(dt * (gameState === 'FALLING' ? 0.34 : 0.12));
  }

  tunnel.uniforms.uScroll.value = scrollDist;
  zoneMixVisual = THREE.MathUtils.lerp(zoneMixVisual, currentZone, dt * 1.8);
  tunnel.uniforms.uZoneMix.value = zoneMixVisual;
  tunnel.updateFluid(gameState === 'SPLAT' ? 0.0 : worldSpeed, dt);

  if (scoreBannerMesh) {
    scoreBannerS -= (gameState === 'SPLAT' ? 0.0 : worldSpeed) * dt;
    if (scoreBannerS < -12.0) {
      scene.remove(scoreBannerMesh);
      scoreBannerMesh = null;
    } else {
      tunnel.getBishopFrame(scoreBannerS, _p0, _tVec, _nVec, _bVec);
      scoreBannerMesh.position.copy(_p0).addScaledVector(_bVec, 4.2);
      scoreBannerMesh.lookAt(camera.position);
    }
  }

  if (gameState === 'PLATFORM') {
    obstacleSys.syncPositions();
    const moveSpeed = 5.5;
    let mx = 0, mz = 0;
    if (keys['a'] || keys['arrowleft'])  mx -= 1;
    if (keys['d'] || keys['arrowright']) mx += 1;
    if (keys['w'] || keys['arrowup'])    mz -= 1;
    if (keys['s'] || keys['arrowdown'])  mz += 1;

    platX = THREE.MathUtils.clamp(platX + mx * moveSpeed * dt, -PLATFORM.HALF_X + 0.5, PLATFORM.HALF_X - 0.5);
    platZ += mz * moveSpeed * dt;
    if (platZ > PLATFORM.HALF_Z - 0.5) platZ = PLATFORM.HALF_Z - 0.5;
    if (platZ < -PLATFORM.HALF_Z + 0.15) startFall();

    catgirl.playerRoot.position.set(platX, PLATFORM.Y + 1.05, platZ);
    catgirl.playerRoot.rotation.set(0, Math.PI, 0);

    catgirl.root.position.y = Math.sin(elapsed * 2.8) * 0.05;
    catgirl.headPivot.rotation.y = Math.sin(elapsed * 0.9) * 0.24;
    catgirl.headPivot.rotation.x = Math.sin(elapsed * 1.4) * 0.06;
    catgirl.headPivot.rotation.z = Math.sin(elapsed * 1.2) * 0.07;

    const twitch = ((elapsed % 4.3) > 4.12) ? Math.sin(elapsed * 48.0) * 0.16 : 0.0;
    catgirl.earL.rotation.z = 0.28 + Math.sin(elapsed * 2.6) * 0.04 + twitch;
    catgirl.earR.rotation.z = -0.28 - Math.sin(elapsed * 2.6) * 0.04;
    catgirl.tailPivot.rotation.y = Math.sin(elapsed * 3.4) * 0.24;
    catgirl.tailPivot.rotation.x = Math.sin(elapsed * 1.7) * 0.06;

    const walkAmp = (mx !== 0 || mz !== 0) ? 0.45 : 0.04;
    catgirl.legs.forEach((l) => {
      l.hip.rotation.x = Math.sin(elapsed * 10.0) * walkAmp * l.side;
      l.knee.rotation.x = Math.max(0, -Math.sin(elapsed * 10.0) * walkAmp * l.side);
    });
    catgirl.arms.forEach((a) => {
      a.shoulder.rotation.z = a.side * (0.16 + Math.sin(elapsed * 2.8) * 0.04);
      a.shoulder.rotation.x = -Math.sin(elapsed * 10.0) * walkAmp * a.side * 0.6;
    });

    camera.position.lerp(new THREE.Vector3(platX * 0.45, 2.2, 7.6), dt * 6.0);
    camera.lookAt(platX * 0.3, 0.4, -14.0);
    camera.fov = THREE.MathUtils.lerp(camera.fov, 64, dt * 5.0);
    camera.updateProjectionMatrix();
  } else if (gameState === 'FALLING') {
    speedKmh = Math.min(920.0, speedKmh + dt * 11.5);
    score += (speedKmh * 0.36) * dt;

    // Seamless platform slide-away behind camera
    if (platform.group.visible) {
      platform.group.position.z += worldSpeed * dt;
      if (platform.group.position.z > 28.0) platform.group.visible = false;
    }

    if (score >= nextMilestone) {
      currentZone = (currentZone + 1) % 4;
      applyZoneTheme(currentZone);
      spawnScoreBanner(score, currentZone);
      nextMilestone += 1000;
    }

    const maxSteerR = TUNNEL.RADIUS + 0.5;
    if (mouseActive) {
      const targetU = mouseNormX * maxSteerR;
      const targetV = mouseNormY * maxSteerR;
      velU = (targetU - playerU) * 10.5;
      velV = (targetV - playerV) * 10.5;
      playerU += velU * dt;
      playerV += velV * dt;
    } else {
      let ix = 0, iy = 0;
      if (keys['a'] || keys['arrowleft'])  ix -= 1;
      if (keys['d'] || keys['arrowright']) ix += 1;
      if (keys['w'] || keys['arrowup'])    iy += 1;
      if (keys['s'] || keys['arrowdown'])  iy -= 1;
      velU = THREE.MathUtils.lerp(velU, ix * 17.5, dt * 10.0);
      velV = THREE.MathUtils.lerp(velV, iy * 17.5, dt * 10.0);
      playerU += velU * dt;
      playerV += velV * dt;
    }

    const rDist = Math.hypot(playerU, playerV);
    const wallKillR = TUNNEL.RADIUS - 0.55;
    if (rDist >= wallKillR) {
      playerU = (playerU / rDist) * wallKillR;
      playerV = (playerV / rDist) * wallKillR;
      gameState = 'SPLAT';
      splatTimer = 0.78;
      sfx.playSplat();
      catgirl.setSplatPose();
      postfx.uniforms.uChroma.value = 0.0;
    }

    if (keys['q']) rollAngle += dt * 3.2;
    if (keys['e']) rollAngle -= dt * 3.2;

    playerZ = THREE.MathUtils.lerp(playerZ, 0.0, dt * 7.5);
    playerYaw = THREE.MathUtils.lerp(playerYaw, 0.0, dt * 7.5);
    catgirl.playerRoot.position.set(playerU, playerV, playerZ);
    catgirl.playerRoot.rotation.set(0, playerYaw, 0);

    catgirl.root.rotation.x = THREE.MathUtils.lerp(catgirl.root.rotation.x, -0.48 + THREE.MathUtils.clamp(velV * 0.02, -0.30, 0.30), dt * 8.0);
    catgirl.root.rotation.z = THREE.MathUtils.lerp(catgirl.root.rotation.z, THREE.MathUtils.clamp(-velU * 0.032, -0.65, 0.65) + rollAngle, dt * 8.0);
    catgirl.root.rotation.y = Math.sin(elapsed * 2.4) * 0.14;

    const recoilPitch = glitchTimer > 0.0 ? -0.35 * (glitchTimer / 0.22) : 0.0;
    catgirl.headPivot.rotation.y = THREE.MathUtils.lerp(catgirl.headPivot.rotation.y, THREE.MathUtils.clamp(velU * 0.025, -0.42, 0.42), dt * 10.0);
    catgirl.headPivot.rotation.x = THREE.MathUtils.lerp(catgirl.headPivot.rotation.x, THREE.MathUtils.clamp(-velV * 0.02, -0.32, 0.32) + recoilPitch, dt * 10.0);
    catgirl.headPivot.rotation.z = THREE.MathUtils.lerp(catgirl.headPivot.rotation.z, THREE.MathUtils.clamp(-velU * 0.018, -0.28, 0.28), dt * 10.0);

    catgirl.arms.forEach((a) => {
      a.shoulder.rotation.z = a.side * (0.78 + Math.sin(elapsed * 12.0 + a.side) * 0.14);
      a.elbow.rotation.x = -0.35 + Math.cos(elapsed * 14.0) * 0.12;
    });
    catgirl.legs.forEach((l) => {
      l.hip.rotation.x = 0.22 + Math.sin(elapsed * 11.0 + l.side) * 0.18;
      l.knee.rotation.x = 0.32 + Math.cos(elapsed * 11.0) * 0.14;
    });

    const maneTarget = 0.52 + Math.sin(elapsed * 14.0) * 0.12;
    catgirl.maneSpring.vel += (maneTarget - catgirl.maneSpring.angle) * 65.0 * dt;
    catgirl.maneSpring.vel *= Math.exp(-7.5 * dt);
    catgirl.maneSpring.angle += catgirl.maneSpring.vel * dt;
    catgirl.backManePivot.rotation.x = catgirl.maneSpring.angle;
    catgirl.tailPivot.rotation.y = Math.sin(elapsed * 6.4) * 0.28;
    catgirl.tailPivot.rotation.x = 0.08 + Math.sin(elapsed * 4.2) * 0.1;

    if (glitchTimer > 0.0) {
      glitchTimer = Math.max(0.0, glitchTimer - dt);
      const gNorm = glitchTimer / 0.22;
      catgirl.glitchUniforms.uGlitch.value = gNorm;
      postfx.uniforms.uChroma.value = gNorm * 0.008;

    } else {
      catgirl.glitchUniforms.uGlitch.value = 0.0;
      postfx.uniforms.uChroma.value = 0.0;

    }

    obstacleSys.update(
      worldSpeed, dt, currentZone, playerU, playerV,
      () => {
        gameState = 'SPLAT';
        splatTimer = 0.78;
        sfx.playSplat();
        catgirl.setSplatPose();
        postfx.uniforms.uChroma.value = 0.0;
      },
      () => {
        glitchTimer = 0.22;
        speedKmh = Math.min(960.0, speedKmh + 45.0);
        score += 150.0;
        sfx.playGraze();
      }
    );

    const targetFov = THREE.MathUtils.clamp(68 + (speedKmh - 210) * 0.045, 68, 98);
    camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, dt * 4.5);
    camera.updateProjectionMatrix();
    camera.position.lerp(new THREE.Vector3(playerU * 0.68, playerV * 0.68 + 1.0, 5.5), dt * 9.0);
    camera.lookAt(playerU * 0.35, playerV * 0.35, -24.0);
  } else if (gameState === 'SPLAT') {
    splatTimer -= dt;
    for (let i = 0; i < catgirl.splatStars.length; i++) {
      const ang = elapsed * 7.5 + (i / catgirl.splatStars.length) * Math.PI * 2.0;
      catgirl.splatStars[i].position.set(Math.cos(ang) * 1.15, 1.05 + Math.sin(ang * 2.0) * 0.14, Math.sin(ang) * 0.55);
      catgirl.splatStars[i].rotation.y += dt * 4.0;
    }
    const shake = Math.max(0.0, splatTimer / 0.78) * 0.24;
    camera.position.set(
      playerU * 0.68 + (Math.random() - 0.5) * shake,
      playerV * 0.68 + 1.15 + (Math.random() - 0.5) * shake,
      7.2
    );
    camera.lookAt(playerU * 0.5, playerV * 0.5, -6.0);
    if (splatTimer <= 0.0) resetToPlatform();
  }

  if (platform.group.visible) platform.updateTitle(elapsed);
  muteBtn3D.updateLayout();
  muteBtn3D.animate(elapsed);
  postfx.render(scene, camera);
}

requestAnimationFrame(animate);
