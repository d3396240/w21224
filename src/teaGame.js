import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const TIME_LIMIT = 20;
const TARGET_SCORE = 10;
const DISCOUNT_CODE = 'SANWU10';

export function initTeaGame() {
  const stageEl = document.getElementById('game-stage');
  const scoreEl = document.getElementById('game-score');
  const timeEl = document.getElementById('game-time');
  const overlayEl = document.getElementById('game-overlay');
  const overlayTitleEl = document.getElementById('game-overlay-title');
  const overlayDescEl = document.getElementById('game-overlay-desc');
  const rewardBoxEl = document.getElementById('game-reward-box');
  const startBtn = document.getElementById('game-start-btn');
  const copyBtn = document.getElementById('game-copy-btn');
  const feedbackEl = document.getElementById('game-feedback');

  if (!stageEl || !scoreEl || !timeEl || !startBtn) return;

  // Three.js Scene setup
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xedf2ec);

  const camera = new THREE.PerspectiveCamera(
    45,
    stageEl.clientWidth / stageEl.clientHeight,
    0.1,
    100
  );
  camera.position.set(0, 1.3, 9.2);
  camera.lookAt(0, 0.3, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(stageEl.clientWidth, stageEl.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  stageEl.appendChild(renderer.domElement);

  // Soft Japanese natural daylight lighting
  const hemiLight = new THREE.HemisphereLight(0xfffdf8, 0x9bb39e, 1.35);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfff6e5, 1.4);
  dirLight.position.set(4, 8, 6);
  scene.add(dirLight);

  const fillLight = new THREE.DirectionalLight(0xdde6dc, 0.55);
  fillLight.position.set(-5, 3, 4);
  scene.add(fillLight);

  // Subtle wooden floor plane at bottom
  const floorGeo = new THREE.PlaneGeometry(18, 6);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xe6dfd1,
    roughness: 0.9,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2.35;
  scene.add(floor);

  // Load Blender 3D models
  const loader = new GLTFLoader();
  let basketModel = null;
  let freshLeafTemplate = null;
  let witheredLeafTemplate = null;

  const basketGroup = new THREE.Group();
  basketGroup.position.set(0, -2.2, 0);
  scene.add(basketGroup);

  function loadModel(url) {
    return new Promise((resolve, reject) => {
      loader.load(url, (gltf) => resolve(gltf.scene), undefined, reject);
    });
  }

  const baseUrl = import.meta.env.BASE_URL;
  Promise.all([
    loadModel(`${baseUrl}models/tea_basket.glb`),
    loadModel(`${baseUrl}models/fresh_leaf.glb`),
    loadModel(`${baseUrl}models/withered_leaf.glb`),
  ])
    .then(([basket, fresh, withered]) => {
      basketModel = basket;
      basketModel.scale.setScalar(1.05);
      basketGroup.add(basketModel);

      freshLeafTemplate = fresh;
      freshLeafTemplate.scale.setScalar(0.95);

      witheredLeafTemplate = withered;
      witheredLeafTemplate.scale.setScalar(0.95);
    })
    .catch((err) => {
      console.error('3D 模型載入失敗:', err);
    });

  // Game state
  let isPlaying = false;
  let score = 0;
  let timeLeft = TIME_LIMIT;
  let targetX = 0;
  let basketBounce = 0;
  let spawnTimer = 0;
  let lastTime = performance.now();
  const leaves = [];
  const keys = { left: false, right: false };

  function getPlayfieldHalfWidth() {
    const aspect = stageEl.clientWidth / Math.max(stageEl.clientHeight, 1);
    return aspect < 1 ? 2.6 : 3.9;
  }

  function showFeedback(text, isPositive) {
    if (!feedbackEl) return;
    feedbackEl.textContent = text;
    feedbackEl.className = `game-feedback is-visible ${isPositive ? 'is-good' : 'is-bad'}`;
    clearTimeout(showFeedback._timer);
    showFeedback._timer = setTimeout(() => {
      feedbackEl.classList.remove('is-visible');
    }, 550);
  }

  function clearLeaves() {
    while (leaves.length > 0) {
      const item = leaves.pop();
      scene.remove(item.mesh);
    }
  }

  function spawnLeaf() {
    const isFresh = Math.random() < 0.78;
    const template = isFresh ? freshLeafTemplate : witheredLeafTemplate;
    if (!template) return;

    const mesh = template.clone();
    const halfW = getPlayfieldHalfWidth();
    mesh.position.set(
      (Math.random() * 2 - 1) * (halfW - 0.3),
      4.4,
      (Math.random() - 0.5) * 0.4
    );
    mesh.rotation.set(
      Math.random() * Math.PI,
      Math.random() * Math.PI,
      Math.random() * Math.PI
    );
    scene.add(mesh);

    leaves.push({
      mesh,
      isFresh,
      speed: 2.3 + Math.random() * 1.4,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 1.8 + Math.random() * 1.4,
      rotSpeedX: (Math.random() - 0.5) * 2.4,
      rotSpeedY: (Math.random() - 0.5) * 2.8,
    });
  }

  function updateHUD() {
    scoreEl.textContent = `${score} / ${TARGET_SCORE}`;
    timeEl.textContent = `${Math.ceil(timeLeft)} 秒`;
  }

  function startGame() {
    clearLeaves();
    score = 0;
    timeLeft = TIME_LIMIT;
    targetX = 0;
    basketGroup.position.x = 0;
    spawnTimer = 0.2;
    isPlaying = true;
    updateHUD();
    overlayEl.classList.add('is-hidden');
    rewardBoxEl.classList.add('is-hidden');
  }

  function endGame() {
    isPlaying = false;
    clearLeaves();
    overlayEl.classList.remove('is-hidden');

    if (score >= TARGET_SCORE) {
      overlayTitleEl.textContent = `恭喜達標！共採得 ${score} 片嫩葉`;
      overlayDescEl.textContent = '感謝品嚐山霧茶室，這張全品項折 10 元折扣碼送給你：';
      rewardBoxEl.classList.remove('is-hidden');
    } else {
      overlayTitleEl.textContent = `時間到！共採得 ${score} 片嫩葉`;
      overlayDescEl.textContent = `還差 ${TARGET_SCORE - score} 片就達標囉，再挑戰一次把折 10 元優惠帶回家！`;
      rewardBoxEl.classList.add('is-hidden');
    }
    startBtn.textContent = '再玩一次';
  }

  // Pointer / Touch controls
  function updateTargetFromClientX(clientX) {
    if (!isPlaying) return;
    const rect = renderer.domElement.getBoundingClientRect();
    const normX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const halfW = getPlayfieldHalfWidth();
    targetX = THREE.MathUtils.clamp(normX * halfW, -halfW, halfW);
  }

  renderer.domElement.addEventListener('pointermove', (e) => {
    updateTargetFromClientX(e.clientX);
  });

  renderer.domElement.addEventListener('pointerdown', (e) => {
    updateTargetFromClientX(e.clientX);
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
  });

  startBtn.addEventListener('click', startGame);

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(DISCOUNT_CODE);
        copyBtn.textContent = '已複製！';
        setTimeout(() => {
          copyBtn.textContent = '複製折扣碼';
        }, 1800);
      } catch {
        copyBtn.textContent = `折扣碼：${DISCOUNT_CODE}`;
      }
    });
  }

  // Resize handler
  const resizeObserver = new ResizeObserver(() => {
    const w = stageEl.clientWidth;
    const h = stageEl.clientHeight;
    if (w === 0 || h === 0) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  resizeObserver.observe(stageEl);

  // Main animation loop
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (isPlaying) {
      timeLeft -= dt;
      if (timeLeft <= 0) {
        timeLeft = 0;
        updateHUD();
        endGame();
      } else {
        updateHUD();
      }

      const halfW = getPlayfieldHalfWidth();
      if (keys.left) targetX -= 6.5 * dt;
      if (keys.right) targetX += 6.5 * dt;
      targetX = THREE.MathUtils.clamp(targetX, -halfW, halfW);

      // Smooth basket movement
      basketGroup.position.x += (targetX - basketGroup.position.x) * Math.min(1, dt * 14);

      // Subtle bounce recovery
      if (basketBounce > 0) {
        basketBounce = Math.max(0, basketBounce - dt * 5);
        const s = 1 + Math.sin(basketBounce * Math.PI) * 0.14;
        basketGroup.scale.set(s, 1 / s, s);
      } else {
        basketGroup.scale.set(1, 1, 1);
      }

      // Spawn leaves
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnLeaf();
        spawnTimer = 0.55 + Math.random() * 0.25;
      }

      // Update falling leaves
      for (let i = leaves.length - 1; i >= 0; i--) {
        const item = leaves[i];
        item.mesh.position.y -= item.speed * dt;
        item.swayPhase += item.swaySpeed * dt;
        item.mesh.position.x += Math.sin(item.swayPhase) * 0.65 * dt;
        item.mesh.rotation.x += item.rotSpeedX * dt;
        item.mesh.rotation.y += item.rotSpeedY * dt;

        // Catch check near basket rim
        const dx = Math.abs(item.mesh.position.x - basketGroup.position.x);
        const dy = item.mesh.position.y - (basketGroup.position.y + 0.65);

        if (dy < 0.45 && dy > -0.45 && dx < 1.05) {
          if (item.isFresh) {
            score += 1;
            basketBounce = 1;
            showFeedback('+1 高山嫩葉', true);
          } else {
            score = Math.max(0, score - 1);
            showFeedback('-1 避開枯葉', false);
          }
          updateHUD();
          scene.remove(item.mesh);
          leaves.splice(i, 1);
          continue;
        }

        if (item.mesh.position.y < -2.6) {
          scene.remove(item.mesh);
          leaves.splice(i, 1);
        }
      }
    } else if (basketModel) {
      // Gentle idle rotation before/after game
      basketModel.rotation.y += dt * 0.4;
    }

    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
}
