// ==========================================
// 1. 初始化 Three.js 場景、相機與渲染器
// ==========================================
const container = document.getElementById('three-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb); // 晴朗天空藍
scene.fog = new THREE.Fog(0x87ceeb, 35, 95);    // 遠景柔和霧氣

// 透視相機
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 200);

// 渲染器與陰影設定
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

// ==========================================
// 2. 光源設置
// ==========================================
const ambientLight = new THREE.AmbientLight(0xffffff, 0.65); // 環境柔光
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xfff5e4, 0.85); // 太陽光
dirLight.position.set(25, 45, 25);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 2048;
dirLight.shadow.mapSize.height = 2048;
dirLight.shadow.camera.near = 5;
dirLight.shadow.camera.far = 110;
const d = 35;
dirLight.shadow.camera.left = -d;
dirLight.shadow.camera.right = d;
dirLight.shadow.camera.top = d;
dirLight.shadow.camera.bottom = -d;
scene.add(dirLight);

// ==========================================
// 3. 建立小鎮地面、十字道路與邊界
// ==========================================
const TOWN_LIMIT = 26; // 小鎮可活動半徑範圍（防止走出小鎮）

// 綠地草皮地板
const groundGeo = new THREE.PlaneGeometry(70, 70);
const groundMat = new THREE.MeshLambertMaterial({ color: 0x5cb85c });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// 柏油馬路材質
const roadMat = new THREE.MeshLambertMaterial({ color: 0x3b3f46 });

// 東西向主幹道
const roadH = new THREE.Mesh(new THREE.PlaneGeometry(66, 7), roadMat);
roadH.rotation.x = -Math.PI / 2;
roadH.position.set(0, 0.02, 4);
roadH.receiveShadow = true;
scene.add(roadH);

// 南北向街道
const roadV = new THREE.Mesh(new THREE.PlaneGeometry(6, 66), roadMat);
roadV.rotation.x = -Math.PI / 2;
roadV.position.set(0, 0.02, 0);
roadV.receiveShadow = true;
scene.add(roadV);

// 馬路白色虛線裝飾
const stripeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
for (let i = -28; i <= 28; i += 4) {
  if (Math.abs(i) < 4) continue; // 路口留空
  const stripeH = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.25), stripeMat);
  stripeH.rotation.x = -Math.PI / 2;
  stripeH.position.set(i, 0.03, 4);
  scene.add(stripeH);

  const stripeV = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 2), stripeMat);
  stripeV.rotation.x = -Math.PI / 2;
  stripeV.position.set(0, 0.03, i);
  scene.add(stripeV);
}

// ==========================================
// 4. 建築物碰撞清單與房子建構函式
// ==========================================
const colliders = []; // 儲存所有建築物與樹幹的碰撞包圍盒 { minX, maxX, minZ, maxZ }

function addCollider(x, z, width, depth) {
  const halfW = width / 2 + 0.45; // 加上主角半徑緩衝，避免身體卡進牆壁
  const halfD = depth / 2 + 0.45;
  colliders.push({
    minX: x - halfW,
    maxX: x + halfW,
    minZ: z - halfD,
    maxZ: z + halfD
  });
}

// 建立一般民宅函式
function createNormalHouse(x, z, width, height, depth, wallColor, roofColor) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  // 房屋主體
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    new THREE.MeshLambertMaterial({ color: wallColor })
  );
  body.position.y = height / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // 四角錐屋頂
  const roofRadius = Math.max(width, depth) * 0.78;
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(roofRadius, height * 0.55, 4),
    new THREE.MeshLambertMaterial({ color: roofColor })
  );
  roof.position.y = height + (height * 0.55) / 2;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  group.add(roof);

  // 裝飾大門
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 2.4, 0.2),
    new THREE.MeshLambertMaterial({ color: 0x5c3a21 })
  );
  door.position.set(0, 1.2, depth / 2 + 0.05);
  group.add(door);

  scene.add(group);
  addCollider(x, z, width, depth);
}

// 放置 3 棟不同風格的一般房屋
createNormalHouse(-12, -8, 6.5, 4.5, 5.5, 0xffe4b5, 0xd9534f); // 左上：米黃牆紅屋頂
createNormalHouse(-12, 14, 7.0, 4.2, 5.5, 0xd9edf7, 0x337ab7); // 左下：水藍牆深藍屋頂
createNormalHouse(12, 14, 6.5, 5.0, 6.0, 0xf2dede, 0x8a6d3b);  // 右下：粉橘牆咖啡屋頂

// ==========================================
// 5. 建立核心建築：「電玩店」與可轉開的門
// ==========================================
const arcadePos = { x: 11, z: -8 }; // 電玩店座標（位於右上方街區，面朝馬路 +Z）
const arcadeGroup = new THREE.Group();
arcadeGroup.position.set(arcadePos.x, 0, arcadePos.z);

// 電玩店建築主體（酷炫深紫藍配色）
const arcW = 8, arcH = 5.5, arcD = 6;
const arcBody = new THREE.Mesh(
  new THREE.BoxGeometry(arcW, arcH, arcD),
  new THREE.MeshLambertMaterial({ color: 0x2b2d42 })
);
arcBody.position.y = arcH / 2;
arcBody.castShadow = true;
arcBody.receiveShadow = true;
arcadeGroup.add(arcBody);

// 屋頂霓虹邊框裝飾
const arcRoof = new THREE.Mesh(
  new THREE.BoxGeometry(arcW + 0.4, 0.5, arcD + 0.4),
  new THREE.MeshLambertMaterial({ color: 0xef233c })
);
arcRoof.position.y = arcH + 0.25;
arcadeGroup.add(arcRoof);

// 利用 Canvas 繪製高辨識度的「電玩店 ARCADE」發光招牌貼圖
function createArcadeSignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  // 霓虹漸層底色
  const grad = ctx.createLinearGradient(0, 0, 512, 160);
  grad.addColorStop(0, '#120458');
  grad.addColorStop(1, '#ff007f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 160);

  // 外框發光線條
  ctx.strokeStyle = '#00f5d4';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 144);

  // 繪製搖桿圖示與大字
  ctx.fillStyle = '#ffd700';
  ctx.font = 'bold 54px "Microsoft JhengHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🕹️ 電玩店 ARCADE', 256, 82);

  return new THREE.CanvasTexture(canvas);
}

// 掛上電玩店大招牌
const signMesh = new THREE.Mesh(
  new THREE.BoxGeometry(6.4, 2.0, 0.3),
  new THREE.MeshBasicMaterial({ map: createArcadeSignTexture() })
);
signMesh.position.set(0, arcH + 1.4, arcD / 2 - 0.2);
arcadeGroup.add(signMesh);

// 門框內部黑色入口背景（門打開時會看到裡面）
const doorwayHole = new THREE.Mesh(
  new THREE.PlaneGeometry(1.8, 2.8),
  new THREE.MeshBasicMaterial({ color: 0x090a0f })
);
doorwayHole.position.set(0, 1.4, arcD / 2 + 0.02);
arcadeGroup.add(doorwayHole);

// 建立「可旋轉開啟的門」（利用門軸 Group 讓門繞著左側邊緣轉開）
const doorPivot = new THREE.Group();
doorPivot.position.set(-0.9, 0, arcD / 2 + 0.06); // 門軸設在門框左緣

const doorMesh = new THREE.Mesh(
  new THREE.BoxGeometry(1.8, 2.8, 0.14),
  new THREE.MeshLambertMaterial({ color: 0x00bbf9 })
);
doorMesh.position.set(0.9, 1.4, 0); // 門板中心相對於門軸往右偏移半個門寬
doorMesh.castShadow = true;

// 門把裝飾
const knob = new THREE.Mesh(
  new THREE.SphereGeometry(0.1, 8, 8),
  new THREE.MeshBasicMaterial({ color: 0xffd700 })
);
knob.position.set(1.55, 1.35, 0.1);
doorMesh.add(knob);

doorPivot.add(doorMesh);
arcadeGroup.add(doorPivot);
scene.add(arcadeGroup);

// 加入電玩店碰撞箱
addCollider(arcadePos.x, arcadePos.z, arcW, arcD);

// 定義電玩店門口互動點（位於門正前方）
const doorTriggerPos = new THREE.Vector3(arcadePos.x, 0, arcadePos.z + arcD / 2 + 1.4);

// ==========================================
// 6. 種植小鎮樹木（附帶碰撞箱）
// ==========================================
function createTree(x, z) {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);

  // 樹幹
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.4, 2.0, 8),
    new THREE.MeshLambertMaterial({ color: 0x6f4e37 })
  );
  trunk.position.y = 1.0;
  trunk.castShadow = true;
  tree.add(trunk);

  // 雙層樹冠
  const leaves1 = new THREE.Mesh(
    new THREE.ConeGeometry(1.6, 2.4, 8),
    new THREE.MeshLambertMaterial({ color: 0x2e8b57 })
  );
  leaves1.position.y = 2.8;
  leaves1.castShadow = true;
  tree.add(leaves1);

  const leaves2 = new THREE.Mesh(
    new THREE.ConeGeometry(1.2, 2.0, 8),
    new THREE.MeshLambertMaterial({ color: 0x3cb371 })
  );
  leaves2.position.y = 4.0;
  leaves2.castShadow = true;
  tree.add(leaves2);

  scene.add(tree);
  addCollider(x, z, 0.8, 0.8); // 樹幹碰撞
}

// 在街角與空地種植多棵樹木
const treeCoords = [
  [-6, -4], [-18, -4], [-18, -14], [-6, -15],
  [5, -4],  [18, -4],  [18, -14],
  [-6, 9],  [-18, 9],  [-18, 20],
  [5, 9],   [18, 9],   [18, 20]
];
treeCoords.forEach(([tx, tz]) => createTree(tx, tz));

// ==========================================
// 7. 建立可愛 3D 主角（含可擺動的手臂與雙腿）
// ==========================================
const player = new THREE.Group();
player.position.set(0, 0, 8); // 初始出生在馬路上

// 身體（藍色上衣）
const torso = new THREE.Mesh(
  new THREE.BoxGeometry(0.9, 1.1, 0.55),
  new THREE.MeshLambertMaterial({ color: 0x3a86ff })
);
torso.position.y = 1.35;
torso.castShadow = true;
player.add(torso);

// 頭部（膚色）
const head = new THREE.Mesh(
  new THREE.BoxGeometry(0.8, 0.8, 0.8),
  new THREE.MeshLambertMaterial({ color: 0xffcdb2 })
);
head.position.y = 2.35;
head.castShadow = true;
player.add(head);

// 眼睛（讓玩家能清楚辨識主角正面朝向）
const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
const leftEye = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.15, 0.05), eyeMat);
leftEye.position.set(-0.2, 2.4, 0.41);
const rightEye = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.15, 0.05), eyeMat);
rightEye.position.set(0.2, 2.4, 0.41);
player.add(leftEye, rightEye);

// 鴨舌帽裝飾
const cap = new THREE.Mesh(
  new THREE.BoxGeometry(0.84, 0.25, 0.95),
  new THREE.MeshLambertMaterial({ color: 0xff006e })
);
cap.position.set(0, 2.8, 0.08);
player.add(cap);

// 建立肢體關節函式（讓旋轉軸心位於肩膀與髖關節頂端）
function createLimb(w, h, d, color, x, y) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, 0);
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshLambertMaterial({ color })
  );
  mesh.position.y = -h / 2;
  mesh.castShadow = true;
  pivot.add(mesh);
  player.add(pivot);
  return pivot;
}

const leftArm  = createLimb(0.28, 0.9, 0.28, 0xffcdb2, -0.62, 1.85);
const rightArm = createLimb(0.28, 0.9, 0.28, 0xffcdb2,  0.62, 1.85);
const leftLeg  = createLimb(0.32, 0.8, 0.34, 0x2b2d42, -0.24, 0.8);
const rightLeg = createLimb(0.32, 0.8, 0.34, 0x2b2d42,  0.24, 0.8);

scene.add(player);

// ==========================================
// 8. 輸入控制（支援電腦鍵盤與手機觸控按鈕）
// ==========================================
const keys = { up: false, down: false, left: false, right: false };

// 鍵盤按下與放開監聽
window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.up = true;
  if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.down = true;
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
  if (e.key === 'e' || e.key === 'E' || e.key === ' ') tryOpenArcadeDoor();
});

window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.up = false;
  if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.down = false;
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
});

// 綁定手機虛擬按鈕（同時支援觸控與滑鼠長按）
function bindTouchButton(id, keyName) {
  const btn = document.getElementById(id);
  const start = (e) => { e.preventDefault(); keys[keyName] = true; btn.classList.add('active'); };
  const end   = (e) => { e.preventDefault(); keys[keyName] = false; btn.classList.remove('active'); };
  btn.addEventListener('touchstart', start, { passive: false });
  btn.addEventListener('touchend', end);
  btn.addEventListener('touchcancel', end);
  btn.addEventListener('mousedown', start);
  btn.addEventListener('mouseup', end);
  btn.addEventListener('mouseleave', end);
}
bindTouchButton('btn-up', 'up');
bindTouchButton('btn-down', 'down');
bindTouchButton('btn-left', 'left');
bindTouchButton('btn-right', 'right');

// 綁定開門按鈕
const btnDoor = document.getElementById('btn-door');
btnDoor.addEventListener('touchstart', (e) => { e.preventDefault(); tryOpenArcadeDoor(); }, { passive: false });
btnDoor.addEventListener('click', () => tryOpenArcadeDoor());

// ==========================================
// 9. 遊戲狀態機：小鎮自由探索 / 進店過場 / 遊戲中 / 出店過場
// ==========================================
// 狀態值：'TOWN'（自由走動）, 'ENTERING'（門轉開並走進店）, 'IN_GAME'（遊玩 p5.js）, 'EXITING'（跑出電玩店）
let gameState = 'TOWN';
let isNearDoor = false;
let doorTargetAngle = 0; // 門板目標旋轉角度（0 為關閉，-Math.PI * 0.65 為向外推開）
let walkCycle = 0;       // 手腳擺動計時器

const doorPromptEl  = document.getElementById('door-prompt');
const gameOverlayEl = document.getElementById('game-overlay');
const gameFrameEl   = document.getElementById('game-frame');
const resultBanner  = document.getElementById('result-banner');
const resultText    = document.getElementById('result-score-text');

document.getElementById('close-banner-btn').addEventListener('click', () => {
  resultBanner.style.display = 'none';
});

// 嘗試開門觸發函式
function tryOpenArcadeDoor() {
  if (gameState !== 'TOWN' || !isNearDoor) return;
  gameState = 'ENTERING';
  doorPromptEl.style.display = 'none';
  doorTargetAngle = -Math.PI * 0.68; // 門真的向外旋轉打開！
}

// 碰撞檢測函式：檢查座標 (nx, nz) 是否撞到房子、樹或超出小鎮邊界
function checkCollision(nx, nz) {
  if (nx < -TOWN_LIMIT || nx > TOWN_LIMIT || nz < -TOWN_LIMIT || nz > TOWN_LIMIT) {
    return true;
  }
  for (const box of colliders) {
    if (nx > box.minX && nx < box.maxX && nz > box.minZ && nz < box.maxZ) {
      return true;
    }
  }
  return false;
}

// 更新手腳擺動動畫
function updateLimbAnimation(isMoving, dt, speedMultiplier = 1) {
  if (isMoving) {
    walkCycle += dt * 11 * speedMultiplier;
    const swing = Math.sin(walkCycle) * 0.65;
    leftLeg.rotation.x  = swing;
    rightLeg.rotation.x = -swing;
    leftArm.rotation.x  = -swing * 0.85;
    rightArm.rotation.x = swing * 0.85;
  } else {
    // 停止走動時手腳平滑歸位
    leftLeg.rotation.x  *= 0.8;
    rightLeg.rotation.x *= 0.8;
    leftArm.rotation.x  *= 0.8;
    rightArm.rotation.x *= 0.8;
  }
}

// ==========================================
// 10. 監聽來自 game/sketch.js 的闖關完成通知
// ==========================================
window.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'ARCADE_FINISHED') {
    const finalScore = event.data.score || 0;

    // 關閉 p5.js 遊戲視窗並清空 iframe
    gameOverlayEl.style.display = 'none';
    gameFrameEl.src = '';

    // 顯示闖關完成與得分看板
    resultText.textContent = `恭喜通過三關考驗！總得分：${finalScore} 分`;
    resultBanner.style.display = 'block';

    // 設定主角準備從電玩店門口跑出來
    player.position.set(arcadePos.x, 0, arcadePos.z + arcD / 2 - 0.5);
    player.rotation.y = 0; // 面向街道 (+Z)
    doorTargetAngle = -Math.PI * 0.68; // 門保持開啟讓主角跑出
    gameState = 'EXITING';
  }
});

// ==========================================
// 11. 主動畫迴圈
// ==========================================
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  // 平滑更新電玩店門板旋轉角度
  doorPivot.rotation.y += (doorTargetAngle - doorPivot.rotation.y) * 8 * dt;

  // --- 狀態 A：小鎮自由探索 ---
  if (gameState === 'TOWN') {
    let moveX = 0;
    let moveZ = 0;
    if (keys.up) moveZ -= 1;
    if (keys.down) moveZ += 1;
    if (keys.left) moveX -= 1;
    if (keys.right) moveX += 1;

    const isMoving = (moveX !== 0 || moveZ !== 0);
    if (isMoving) {
      // 正規化移動向量，斜向移動速度一致
      const len = Math.hypot(moveX, moveZ);
      moveX /= len;
      moveZ /= len;

      const speed = 7.5;
      const nextX = player.position.x + moveX * speed * dt;
      const nextZ = player.position.z + moveZ * speed * dt;

      // X 軸與 Z 軸分開判斷碰撞，讓主角貼牆時能滑行不卡死
      if (!checkCollision(nextX, player.position.z)) player.position.x = nextX;
      if (!checkCollision(player.position.x, nextZ)) player.position.z = nextZ;

      // 主角平滑轉向移動方向
      const targetRot = Math.atan2(moveX, moveZ);
      let diff = targetRot - player.rotation.y;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      player.rotation.y += diff * 12 * dt;
    }

    updateLimbAnimation(isMoving, dt);

    // 檢查主角是否靠近電玩店門口
    const distToDoor = player.position.distanceTo(doorTriggerPos);
    isNearDoor = distToDoor < 2.4;
    doorPromptEl.style.display = isNearDoor ? 'block' : 'none';
  }

  // --- 狀態 B：開門後主角走進電玩店 ---
  else if (gameState === 'ENTERING') {
    // 目標點設在電玩店內部
    const insideTarget = new THREE.Vector3(arcadePos.x, 0, arcadePos.z + arcD / 2 - 0.8);
    const dir = insideTarget.clone().sub(player.position);
    const dist = dir.length();

    // 等門轉開超過一半後，主角邁步走進店裡
    if (Math.abs(doorPivot.rotation.y) > 0.8) {
      if (dist > 0.2) {
        dir.normalize();
        player.position.addScaledVector(dir, 4.5 * dt);
        player.rotation.y = Math.atan2(dir.x, dir.z);
        updateLimbAnimation(true, dt);
      } else {
        // 已經走進店裡：關門並切換至 game 資料夾的 p5.js 遊戲
        doorTargetAngle = 0;
        gameState = 'IN_GAME';
        updateLimbAnimation(false, dt);
        gameFrameEl.src = 'game/index.html';
        gameOverlayEl.style.display = 'block';
      }
    }
  }

  // --- 狀態 C：闖關完成，主角從電玩店門跑出來 ---
  else if (gameState === 'EXITING') {
    const exitTarget = new THREE.Vector3(arcadePos.x, 0, arcadePos.z + arcD / 2 + 2.6);
    const dir = exitTarget.clone().sub(player.position);
    const dist = dir.length();

    if (dist > 0.2) {
      dir.normalize();
      player.position.addScaledVector(dir, 6.5 * dt); // 跑出來的速度較快
      player.rotation.y = Math.atan2(dir.x, dir.z);
      updateLimbAnimation(true, dt, 1.4);
    } else {
      // 跑出門口後自動關上店門，恢復小鎮自由操作
      doorTargetAngle = 0;
      gameState = 'TOWN';
      updateLimbAnimation(false, dt);
    }
  }

  // --- 相機平滑跟隨在主角後方 ---
  if (gameState !== 'IN_GAME') {
    const desiredCamPos = new THREE.Vector3(
      player.position.x,
      player.position.y + 7.5,
      player.position.z + 11.5
    );
    camera.position.lerp(desiredCamPos, 6 * dt);
    camera.lookAt(player.position.x, player.position.y + 1.5, player.position.z - 1.5);
  }

  renderer.render(scene, camera);
}

// 視窗大小變更時自動調整畫面比例
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();