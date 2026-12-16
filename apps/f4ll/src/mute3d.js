import * as THREE from 'three';

export function create3DMuteButton(camera, sfx) {
  const group = new THREE.Group();
  camera.add(group);

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x191a1f, roughness: 0.45, flatShading: true });
  const accentMat = new THREE.MeshBasicMaterial({ color: 0xd92b3a });
  const outMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide });

  function addPart(geo, mat, parent = group) {
    const m = new THREE.Mesh(geo, mat);
    const o = new THREE.Mesh(geo, outMat);
    o.scale.setScalar(1.16);
    m.add(o);
    parent.add(m);
    return m;
  }

  // Low-poly speaker cabinet + cone
  const box = addPart(new THREE.BoxGeometry(0.14, 0.16, 0.12), bodyMat);
  box.position.set(-0.08, 0, 0);

  const coneGeo = new THREE.ConeGeometry(0.13, 0.16, 4);
  coneGeo.rotateZ(Math.PI / 2);
  const cone = addPart(coneGeo, bodyMat);
  cone.position.set(0.05, 0, 0);

  // Sound wave bars (visible when unmuted)
  const waveGroup = new THREE.Group();
  const w1 = addPart(new THREE.BoxGeometry(0.035, 0.14, 0.035), accentMat, waveGroup);
  w1.position.set(0.18, 0, 0);
  const w2 = addPart(new THREE.BoxGeometry(0.035, 0.24, 0.035), accentMat, waveGroup);
  w2.position.set(0.26, 0, 0);
  group.add(waveGroup);

  // Diagonal red slash (visible when muted)
  const slash = addPart(new THREE.BoxGeometry(0.46, 0.045, 0.05), accentMat);
  slash.rotation.z = -Math.PI / 4;
  slash.position.set(0.04, 0, 0.09);
  slash.visible = false;

  // Invisible hit sphere for easy clicking
  const hitSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 6, 6),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  group.add(hitSphere);

  function syncState(muted) {
    waveGroup.visible = !muted;
    slash.visible = muted;
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  function updateLayout() {
    const dist = 3.2;
    const vH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * dist;
    const vW = vH * camera.aspect;
    group.position.set(vW * 0.5 - 0.42, vH * 0.5 - 0.34, -dist);
  }

  function handlePointerDown(clientX, clientY) {
    pointer.x = (clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObject(hitSphere, false);
    if (hits.length > 0) {
      sfx.init();
      syncState(sfx.toggleMute());
      return true;
    }
    return false;
  }

  return {
    group,
    updateLayout,
    handlePointerDown,
    toggle() {
      sfx.init();
      syncState(sfx.toggleMute());
    },
    animate(elapsed) {
      group.rotation.y = Math.sin(elapsed * 1.8) * 0.22;
      group.rotation.x = Math.cos(elapsed * 1.3) * 0.08;
    }
  };
}
