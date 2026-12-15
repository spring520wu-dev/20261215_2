// ==========================================
// 1. 遊戲全域變數設定
// ==========================================
const WORLD_WIDTH = 2400; // 橫向關卡總長度
let camX = 0;             // 攝影機水平捲動偏移量
let score = 0;            // 玩家得分
let walkTimer = 0;        // 角色走路動畫計時器

// 主角狀態物件
let hero = {
  x: 120,
  y: 0,
  speed: 6,
  facing: 1 // 1 朝右, -1 朝左
};

// 手機觸控左右按鈕狀態
let touchLeft = false;
let touchRight = false;

// 三位關主與「小一英文 × 立面設計」測驗題庫
let masters = [
  {
    id: 0,
    x: 620,
    name: "關主一：色彩設計師",
    color: "#ff595e",
    cleared: false,
    // 立面設計常見的色彩英文單字
    question: "這棟建築的立面牆壁是紅色的，請問「紅色」的英文是什麼？",
    options: ["A. Red", "B. Blue", "C. Green"],
    answer: 0
  },
  {
    id: 1,
    x: 1240,
    name: "關主二：幾何造型師",
    color: "#ffca3a",
    cleared: false,
    // 立面窗戶與造型常見的形狀英文單字
    question: "建築立面上的窗戶是「圓形」的，請問「圓形」的英文是什麼？",
    options: ["A. Star", "B. Circle", "C. Cat"],
    answer: 1
  },
  {
    id: 2,
    x: 1860,
    name: "關主三：空間規劃師",
    color: "#8ac926",
    cleared: false,
    // 立面高低與尺度常見的形容詞英文單字
    question: "這座高樓大廈非常「高大」，請問「高大的」英文是什麼？",
    options: ["A. Small", "B. Red", "C. Tall"],
    answer: 2
  }
];

let activeMaster = null; // 目前正在出題的關主
let feedbackMsg = "";    // 答題回饋訊息
let feedbackColor = "#fff";
let exitX = 2240;        // 最右側「出口」位置
let hasExited = false;   // 防止重複觸發離開事件

// ==========================================
// 2. p5.js 初始化 setup()
// ==========================================
function setup() {
  createCanvas(windowWidth, windowHeight);
  textFont("Microsoft JhengHei, sans-serif");
  hero.y = height * 0.76; // 地面高度
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  hero.y = height * 0.76;
}

// ==========================================
// 3. 主繪圖迴圈 draw()
// ==========================================
function draw() {
  drawArcadeBackground();

  // 計算地面 Y 座標
  const groundY = height * 0.76;
  hero.y = groundY;

  // 若目前沒有在答題，允許主角左右移動
  if (!activeMaster && !hasExited) {
    handleHeroMovement();
  }

  // 攝影機平滑跟隨主角
  let targetCamX = constrain(hero.x - width * 0.35, 0, WORLD_WIDTH - width);
  camX = lerp(camX, targetCamX, 0.12);

  // --- 進入世界座標繪製 ---
  push();
  translate(-camX, 0);

  // 繪製地面與科技網格地板
  drawGround(groundY);

  // 繪製最右側「出口」傳送門
  drawExitGate(exitX, groundY);

  // 繪製三位關主
  for (let m of masters) {
    drawMaster(m, groundY);
  }

  // 繪製玩家主角
  drawHero(hero.x, hero.y);

  pop();
  // --- 結束世界座標繪製 ---

  // 檢查是否靠近未通關的關主，或抵達出口
  checkInteractions();

  // 繪製頂部狀態列（分數、通關進度）
  drawTopUI();

  // 繪製手機版左右虛擬按鈕
  drawMobileButtons();

  // 若正在答題，繪製測驗題目彈窗
  if (activeMaster) {
    drawQuizModal(activeMaster);
  }
}

// ==========================================
// 4. 場景與角色繪製函式
// ==========================================
function drawArcadeBackground() {
  background(18, 16, 42); // 深邃電玩機台背景色

  // 遠景視差立面建築剪影
  noStroke();
  for (let i = 0; i < 16; i++) {
    let bx = i * 180 - (camX * 0.3) % 180;
    let bh = 120 + (i % 4) * 55;
    fill(32, 28, 70);
    rect(bx, height * 0.76 - bh, 120, bh);

    // 建築立面窗戶裝飾
    fill(0, 245, 212, 90);
    rect(bx + 20, height * 0.76 - bh + 25, 25, 25);
    rect(bx + 70, height * 0.76 - bh + 25, 25, 25);
  }
}

function drawGround(groundY) {
  fill(35, 39, 65);
  noStroke();
  rect(0, groundY, WORLD_WIDTH, height - groundY);

  // 地面霓虹發光邊線
  stroke(0, 245, 212);
  strokeWeight(4);
  line(0, groundY, WORLD_WIDTH, groundY);
}

function drawHero(x, y) {
  push();
  translate(x, y);
  scale(hero.facing, 1);

  let bob = sin(walkTimer) * 4;
  let legSwing = sin(walkTimer) * 10;

  // 雙腳
  stroke(255);
  strokeWeight(6);
  line(-8, -22, -8 + legSwing, 0);
  line(8, -22, 8 - legSwing, 0);

  // 身體
  noStroke();
  fill(58, 134, 255);
  rectMode(CENTER);
  rect(0, -40 + bob, 32, 38, 8);

  // 頭部
  fill(255, 205, 178);
  rect(0, -72 + bob, 34, 30, 8);

  // 眼睛（朝右）
  fill(20);
  ellipse(8, -73 + bob, 5, 7);

  // 紅色鴨舌帽
  fill(255, 0, 110);
  rect(2, -88 + bob, 38, 10, 4);
  pop();
}

function drawMaster(m, groundY) {
  push();
  translate(m.x, groundY);

  // 關主身體
  noStroke();
  fill(m.color);
  rectMode(CENTER);
  rect(0, -45, 42, 50, 10);

  // 關主頭部與護目鏡
  fill(240);
  rect(0, -85, 38, 34, 8);
  fill(20, 20, 35);
  rect(-4, -85, 24, 10, 4);

  // 頭頂名稱與狀態標籤
  textAlign(CENTER);
  textSize(15);
  fill(255);
  text(m.name, 0, -125);

  if (m.cleared) {
    fill("#00f5d4");
    text("✔ 已通關", 0, -106);
  } else {
    fill("#ffd700");
    text("❗ 請回答英文題", 0, -106);
  }
  pop();
}

function drawExitGate(x, groundY) {
  const allCleared = masters.every((m) => m.cleared);
  push();
  translate(x, groundY);

  // 傳送門外框
  strokeWeight(5);
  stroke(allCleared ? "#00f5d4" : "#888");
  fill(allCleared ? color(0, 245, 212, 70) : color(80, 80, 80, 80));
  rectMode(CENTER);
  rect(0, -65, 80, 130, 14);

  // 出口標示牌
  noStroke();
  fill(allCleared ? "#00f5d4" : "#ccc");
  textAlign(CENTER);
  textSize(20);
  textStyle(BOLD);
  text("EXIT 出口", 0, -145);

  textSize(13);
  text(allCleared ? "走進門回小鎮！" : "需先答完三題", 0, -65);
  pop();
}

// ==========================================
// 5. 移動與互動邏輯
// ==========================================
function handleHeroMovement() {
  let moving = false;

  // 支援左方向鍵、A 鍵或手機左按鈕
  if (keyIsDown(LEFT_ARROW) || keyIsDown(65) || touchLeft) {
    hero.x -= hero.speed;
    hero.facing = -1;
    moving = true;
  }
  // 支援右方向鍵、D 鍵或手機右按鈕
  if (keyIsDown(RIGHT_ARROW) || keyIsDown(68) || touchRight) {
    hero.x += hero.speed;
    hero.facing = 1;
    moving = true;
  }

  // 限制主角不能走出關卡左右邊界
  hero.x = constrain(hero.x, 40, WORLD_WIDTH - 40);

  if (moving) {
    walkTimer += 0.35;
  } else {
    walkTimer = 0;
  }
}

function checkInteractions() {
  if (hasExited) return;

  // 1. 檢查是否碰到尚未通關的關主
  if (!activeMaster) {
    for (let m of masters) {
      if (!m.cleared && abs(hero.x - m.x) < 55) {
        activeMaster = m;
        feedbackMsg = "請點擊正確的英文選項：";
        feedbackColor = "#ffd700";
        touchLeft = false;
        touchRight = false;
        break;
      }
    }
  }

  // 2. 檢查是否三題皆過關並走到最右邊的出口
  const allCleared = masters.every((m) => m.cleared);
  if (allCleared && abs(hero.x - exitX) < 55) {
    hasExited = true;
    // 通知父視窗（Three.js 小鎮）闖關完成並回傳總得分
    window.parent.postMessage({ type: "ARCADE_FINISHED", score: score }, "*");
  }
}

// ==========================================
// 6. 測驗介面與手機觸控按鈕繪製
// ==========================================
function drawTopUI() {
  const clearedCount = masters.filter((m) => m.cleared).length;

  fill(0, 0, 0, 170);
  noStroke();
  rect(14, 14, 310, 44, 12);

  fill("#ffd700");
  textAlign(LEFT, CENTER);
  textSize(16);
  textStyle(BOLD);
  text(`🏆 得分：${score}   ｜   🚩 關主進度：${clearedCount} / 3`, 28, 36);
}

function drawMobileButtons() {
  const btnSize = 68;
  const margin = 24;
  const y = height - btnSize - margin;

  // 左移按鈕
  fill(touchLeft ? "rgba(255,215,0,0.75)" : "rgba(255,255,255,0.25)");
  stroke(255);
  strokeWeight(2);
  rect(margin, y, btnSize, btnSize, 16);
  fill(255);
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(26);
  text("◀", margin + btnSize / 2, y + btnSize / 2);

  // 右移按鈕
  const rightBtnX = margin + btnSize + 18;
  fill(touchRight ? "rgba(255,215,0,0.75)" : "rgba(255,255,255,0.25)");
  stroke(255);
  strokeWeight(2);
  rect(rightBtnX, y, btnSize, btnSize, 16);
  fill(255);
  noStroke();
  text("▶", rightBtnX + btnSize / 2, y + btnSize / 2);
}

// 取得題目彈窗座標尺寸（供繪圖與點擊判斷共用）
function getModalRect() {
  const mw = min(width * 0.88, 540);
  const mh = 330;
  const mx = (width - mw) / 2;
  const my = (height - mh) / 2 - 20;
  return { mx, my, mw, mh };
}

function drawQuizModal(m) {
  // 半透明黑底遮罩
  fill(0, 0, 0, 180);
  noStroke();
  rect(0, 0, width, height);

  const { mx, my, mw, mh } = getModalRect();

  // 題目卡片外框
  fill(24, 28, 58);
  stroke("#00f5d4");
  strokeWeight(3);
  rect(mx, my, mw, mh, 18);

  // 關主標題
  noStroke();
  fill(m.color);
  textAlign(LEFT, TOP);
  textSize(18);
  textStyle(BOLD);
  text(m.name, mx + 24, my + 20);

  // 題目文字（自動換行）
  fill(255);
  textSize(17);
  textStyle(NORMAL);
  text(m.question, mx + 24, my + 52, mw - 48, 70);

  // 回饋提示文字
  fill(feedbackColor);
  textSize(14);
  text(feedbackMsg, mx + 24, my + 115);

  // 繪製三個選項按鈕
  for (let i = 0; i < m.options.length; i++) {
    const optX = mx + 24;
    const optY = my + 145 + i * 56;
    const optW = mw - 48;
    const optH = 46;

    fill(45, 52, 95);
    stroke(255, 255, 255, 140);
    strokeWeight(1.5);
    rect(optX, optY, optW, optH, 10);

    noStroke();
    fill(255);
    textAlign(LEFT, CENTER);
    textSize(16);
    text(m.options[i], optX + 16, optY + optH / 2);
  }
}

// ==========================================
// 7. 滑鼠與手機觸控事件處理
// ==========================================
function handlePointerPress(px, py) {
  // 若正在答題，判斷是否點擊到選項
  if (activeMaster) {
    const { mx, my, mw } = getModalRect();
    for (let i = 0; i < activeMaster.options.length; i++) {
      const optX = mx + 24;
      const optY = my + 145 + i * 56;
      const optW = mw - 48;
      const optH = 46;

      if (px >= optX && px <= optX + optW && py >= optY && py <= optY + optH) {
        if (i === activeMaster.answer) {
          // 答對加分並關閉視窗
          score += 100;
          activeMaster.cleared = true;
          activeMaster = null;
        } else {
          // 答錯扣分並提示重試
          score = max(0, score - 20);
          feedbackMsg = "❌ 答錯囉（-20分），請再試一次！";
          feedbackColor = "#ff595e";
        }
        return;
      }
    }
    return;
  }

  // 判斷是否按下手機虛擬左右按鈕
  const btnSize = 68;
  const margin = 24;
  const y = height - btnSize - margin;

  if (px >= margin && px <= margin + btnSize && py >= y && py <= y + btnSize) {
    touchLeft = true;
  }
  const rightBtnX = margin + btnSize + 18;
  if (px >= rightBtnX && px <= rightBtnX + btnSize && py >= y && py <= y + btnSize) {
    touchRight = true;
  }
}

function mousePressed() {
  handlePointerPress(mouseX, mouseY);
}

function mouseReleased() {
  touchLeft = false;
  touchRight = false;
}

function touchStarted() {
  for (let t of touches) {
    handlePointerPress(t.x, t.y);
  }
  return false; // 防止手機瀏覽器預設捲動行為
}

function touchEnded() {
  if (touches.length === 0) {
    touchLeft = false;
    touchRight = false;
  }
  return false;
}