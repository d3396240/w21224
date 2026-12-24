import * as THREE from 'three';

function createSoftMistTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
  grad.addColorStop(0.5, 'rgba(235, 242, 234, 0.28)');
  grad.addColorStop(1, 'rgba(235, 242, 234, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

export function initHeroScene() {
  const container = document.getElementById('hero-3d-stage');
  if (!container) return;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    38,
    container.clientWidth / Math.max(container.clientHeight, 1),
    0.1,
    50
  );
  camera.position.set(0, 2.25, 6.2);
  camera.lookAt(0, 0.25, 0);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  // Warm Japanese morning daylight
  const hemiLight = new THREE.HemisphereLight(0xfffdf8, 0xc3d1c2, 1.35);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.45);
  keyLight.position.set(4.5, 6.5, 4.5);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xd4e2d3, 0.75);
  rimLight.position.set(-4.5, 3.0, -3.5);
  scene.add(rimLight);

  // Main tea set group for gentle idle motion & parallax
  const teaSetGroup = new THREE.Group();
  teaSetGroup.position.y = -0.35;
  scene.add(teaSetGroup);

  // 1. Hinoki wooden tray
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xd9c3a5,
    roughness: 0.76,
    metalness: 0.02,
  });
  const trayBase = new THREE.Mesh(
    new THREE.CylinderGeometry(2.15, 2.02, 0.14, 48),
    woodMat
  );
  trayBase.position.y = -0.07;
  teaSetGroup.add(trayBase);

  const trayRim = new THREE.Mesh(
    new THREE.TorusGeometry(2.08, 0.06, 14, 56),
    new THREE.MeshStandardMaterial({ color: 0xcab08d, roughness: 0.78 })
  );
  trayRim.rotation.x = Math.PI / 2;
  trayRim.position.y = 0.02;
  teaSetGroup.add(trayRim);

  // 2. Handmade off-white ceramic teapot
  const ceramicMat = new THREE.MeshStandardMaterial({
    color: 0xf4efe6,
    roughness: 0.56,
    metalness: 0.04,
  });
  const ceramicAccentMat = new THREE.MeshStandardMaterial({
    color: 0x4a6b53,
    roughness: 0.45,
    metalness: 0.06,
  });

  const teapotGroup = new THREE.Group();
  teapotGroup.position.set(-0.55, 0, -0.1);
  teapotGroup.rotation.y = 0.35;
  teaSetGroup.add(teapotGroup);

  const potProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.55, 0.0),
    new THREE.Vector2(0.84, 0.25),
    new THREE.Vector2(0.92, 0.62),
    new THREE.Vector2(0.76, 1.02),
    new THREE.Vector2(0.48, 1.24),
    new THREE.Vector2(0.52, 1.3),
    new THREE.Vector2(0.44, 1.3),
  ];
  const potBody = new THREE.Mesh(new THREE.LatheGeometry(potProfile, 40), ceramicMat);
  teapotGroup.add(potBody);

  // Teapot lid & knob
  const lid = new THREE.Mesh(
    new THREE.SphereGeometry(0.47, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.48),
    ceramicMat
  );
  lid.position.y = 1.18;
  lid.scale.set(1, 0.48, 1);
  teapotGroup.add(lid);

  const lidKnob = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 16), ceramicAccentMat);
  lidKnob.position.y = 1.44;
  teapotGroup.add(lidKnob);

  // Curved spout
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.76, 0.52, 0),
    new THREE.Vector3(1.12, 0.72, 0),
    new THREE.Vector3(1.34, 1.08, 0),
    new THREE.Vector3(1.44, 1.18, 0),
  ]);
  const spout = new THREE.Mesh(
    new THREE.TubeGeometry(spoutCurve, 24, 0.095, 14, false),
    ceramicMat
  );
  teapotGroup.add(spout);

  // Curved handle
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.74, 0.98, 0),
    new THREE.Vector3(-1.26, 0.98, 0),
    new THREE.Vector3(-1.32, 0.52, 0),
    new THREE.Vector3(-0.78, 0.34, 0),
  ]);
  const handle = new THREE.Mesh(
    new THREE.TubeGeometry(handleCurve, 24, 0.075, 12, false),
    ceramicMat
  );
  teapotGroup.add(handle);

  // 3. Celadon teacup with golden-green oolong tea
  const cupGroup = new THREE.Group();
  cupGroup.position.set(1.02, 0, 0.45);
  teaSetGroup.add(cupGroup);

  const cupMat = new THREE.MeshStandardMaterial({
    color: 0xe4ece2,
    roughness: 0.38,
    metalness: 0.05,
  });

  const cupProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.42, 0.16),
    new THREE.Vector2(0.47, 0.56),
    new THREE.Vector2(0.44, 0.62),
    new THREE.Vector2(0.4, 0.56),
  ];
  const cupMesh = new THREE.Mesh(new THREE.LatheGeometry(cupProfile, 36), cupMat);
  cupGroup.add(cupMesh);

  // Golden-green tea liquid surface
  const teaLiquid = new THREE.Mesh(
    new THREE.CircleGeometry(0.41, 32),
    new THREE.MeshStandardMaterial({
      color: 0xb7c45e,
      roughness: 0.12,
      metalness: 0.08,
    })
  );
  teaLiquid.rotation.x = -Math.PI / 2;
  teaLiquid.position.y = 0.52;
  cupGroup.add(teaLiquid);

  // 4. Rising mountain mist & tea steam particles
  const particleCount = 34;
  const positions = new Float32Array(particleCount * 3);
  const speeds = new Float32Array(particleCount);
  const offsets = new Float32Array(particleCount);

  for (let i = 0; i < particleCount; i++) {
    const isSteam = i < 14;
    if (isSteam) {
      positions[i * 3] = 1.02 + (Math.random() - 0.5) * 0.45;
      positions[i * 3 + 1] = 0.6 + Math.random() * 1.4;
      positions[i * 3 + 2] = 0.45 + (Math.random() - 0.5) * 0.45;
      speeds[i] = 0.25 + Math.random() * 0.2;
    } else {
      positions[i * 3] = (Math.random() - 0.5) * 4.4;
      positions[i * 3 + 1] = 0.2 + Math.random() * 2.2;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 2.8;
      speeds[i] = 0.12 + Math.random() * 0.14;
    }
    offsets[i] = Math.random() * Math.PI * 2;
  }

  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const mistMat = new THREE.PointsMaterial({
    size: 0.52,
    map: createSoftMistTexture(),
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });

  const mistPoints = new THREE.Points(mistGeo, mistMat);
  teaSetGroup.add(mistPoints);

  // Subtle pointer/touch parallax state
  let targetRotY = 0;
  let targetRotX = 0;

  function onPointerMove(e) {
    const rect = container.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
    targetRotY = THREE.MathUtils.clamp(nx, -1, 1) * 0.28;
    targetRotX = THREE.MathUtils.clamp(ny, -1, 1) * 0.14;
  }

  function onPointerLeave() {
    targetRotY = 0;
    targetRotX = 0;
  }

  container.addEventListener('pointermove', onPointerMove);
  container.addEventListener('pointerleave', onPointerLeave);

  // Responsive resize
  const resizeObserver = new ResizeObserver(() => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w === 0 || h === 0) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  resizeObserver.observe(container);

  // Animation loop
  let lastTime = performance.now();
  let elapsed = 0;

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    elapsed += dt;

    // Gentle idle sway + smooth pointer parallax
    const idleY = Math.sin(elapsed * 0.45) * 0.14;
    teaSetGroup.rotation.y += (idleY + targetRotY - teaSetGroup.rotation.y) * Math.min(1, dt * 4.5);
    teaSetGroup.rotation.x += (targetRotX - teaSetGroup.rotation.x) * Math.min(1, dt * 4.5);

    // Update mist particles
    const posAttr = mistGeo.attributes.position;
    for (let i = 0; i < particleCount; i++) {
      let x = posAttr.getX(i);
      let y = posAttr.getY(i) + speeds[i] * dt;
      const isSteam = i < 14;

      x += Math.sin(elapsed * 0.8 + offsets[i]) * 0.0022;

      if (isSteam && y > 2.05) {
        y = 0.58;
        x = 1.02 + (Math.random() - 0.5) * 0.35;
      } else if (!isSteam && y > 2.5) {
        y = 0.15;
        x = (Math.random() - 0.5) * 4.2;
      }

      posAttr.setXYZ(i, x, y, posAttr.getZ(i));
    }
    posAttr.needsUpdate = true;

    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
}
