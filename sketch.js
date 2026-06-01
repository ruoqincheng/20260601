let particles = [];
let missiles = [];
let colorList = ['#edf2fb', '#e2eafc', '#d7e3fc', '#ccdbfd', '#c1d3fe', '#b6ccfe', '#abc4ff'];
let lastSpawnTime = 0;
let score = 0;
let gameDuration = 60; // 遊戲總時長（秒）
let isGameOver = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  // 初始產生10個物件
  for (let i = 0; i < 10; i++) {
    particles.push(new Particle());
  }
  lastSpawnTime = millis();
}

function draw() {
  background(0); // 全螢幕背景為黑色

  // 計算剩餘時間與遊戲進度 (0 到 1)
  let timeLeft = max(0, gameDuration - floor(millis() / 1000));
  let progress = map(gameDuration - timeLeft, 0, gameDuration, 0, 1);

  if (timeLeft > 0) {
    // 動態產生速度：隨時間縮短間隔 (從 5000ms 縮短到 400ms)
    let currentSpawnInterval = map(progress, 0, 1, 5000, 400);
    if (millis() - lastSpawnTime > currentSpawnInterval) {
      particles.push(new Particle(progress));
      lastSpawnTime = millis();
    }

    // 更新並顯示飛彈
    for (let i = missiles.length - 1; i >= 0; i--) {
      missiles[i].update();
      missiles[i].display();
      if (missiles[i].isOffScreen()) {
        missiles.splice(i, 1);
      }
    }

    // 更新並顯示粒子
    for (let i = particles.length - 1; i >= 0; i--) {
      let p = particles[i];
      p.update();
      p.display();

      // 檢查飛彈碰撞
      for (let j = missiles.length - 1; j >= 0; j--) {
        let m = missiles[j];
        let d = dist(p.pos.x, p.pos.y, m.pos.x, m.pos.y);
        if (!p.exploding && d < p.size) {
          p.explode();
          missiles.splice(j, 1);
          score += 10;
        }
      }

      // 移除爆炸結束後的粒子
      if (p.done) {
        particles.splice(i, 1);
      }
    }

    // 繪製中央指標
    drawPointer();
  } else {
    // 時間到，顯示遊戲結束
    isGameOver = true;
    textAlign(CENTER, CENTER);
    textSize(64);
    fill(255, 0, 0);
    text("遊戲結束", width / 2, height / 2);
    textSize(32);
    fill(255);
    text("最終得分: " + score, width / 2, height / 2 + 70);
  }

  // 顯示 UI（分數與剩餘時間）
  fill(255);
  noStroke();
  textSize(24);
  
  textAlign(LEFT, TOP);
  text("Score: " + score, 20, 20);
  
  textAlign(RIGHT, TOP);
  text("剩餘時間: " + timeLeft + "s", width - 20, 20);
}

function drawPointer() {
  push();
  translate(width / 2, height / 2);
  let angle = atan2(mouseY - height / 2, mouseX - width / 2);
  rotate(angle);
  
  // 指標外觀
  fill(255, 204, 0);
  stroke(255);
  strokeWeight(2);
  triangle(30, 0, 0, -15, 0, 15);
  rect(-10, -5, 10, 10);
  pop();
}

function mousePressed() {
  // 點擊左鍵且遊戲尚未結束時產生飛彈
  if (mouseButton === LEFT && !isGameOver) {
    missiles.push(new Missile(width / 2, height / 2, mouseX, mouseY));
  }
}

class Particle {
  constructor(factor = 0) {
    this.pos = createVector(random(width), random(height));
    // 讓速度隨機且不一
    this.vel = p5.Vector.random2D().mult(random(0.5, 2.5));
    // 隨時間進度 (factor)，大小範圍變得更極端
    let minS = map(factor, 0, 1, 40, 15);
    let maxS = map(factor, 0, 1, 80, 160);
    this.size = random(minS, maxS);
    this.color = color(random(colorList));
    this.exploding = false;
    this.explosionTimer = 0;
    this.done = false;
  }

  update() {
    if (this.exploding) return;

    // 物件緩慢移動
    this.pos.add(this.vel);
    
    // 碰到邊界反彈
    if (this.pos.x < 0 || this.pos.x > width) this.vel.x *= -1;
    if (this.pos.y < 0 || this.pos.y > height) this.vel.y *= -1;
  }

  display() {
    if (this.exploding) {
      this.drawExplosion();
      return;
    }

    let d = dist(mouseX, mouseY, this.pos.x, this.pos.y);
    push();
    translate(this.pos.x, this.pos.y);
    noStroke();
    fill(this.color);

    // 滑鼠靠近（距離小於150）變為圓圈，否則為星狀圓弧
    if (d < 150) {
      ellipse(0, 0, this.size * 2);
    } else {
      // 繪製星狀圓弧
      beginShape();
      for (let i = 0; i < 12; i++) {
        let angle = map(i, 0, 12, 0, TWO_PI);
        let r = (i % 2 === 0) ? this.size : this.size * 0.6;
        let x = cos(angle) * r;
        let y = sin(angle) * r;
        vertex(x, y);
      }
      endShape(CLOSE);
    }

    // 眼睛（白色）
    fill(255);
    ellipse(-this.size * 0.3, -this.size * 0.2, this.size * 0.25);
    ellipse(this.size * 0.3, -this.size * 0.2, this.size * 0.25);

    // 眼珠（黑色），隨滑鼠方向移動
    let angle = atan2(mouseY - this.pos.y, mouseX - this.pos.x);
    let eyeOffset = this.size * 0.05;
    fill(0);
    ellipse(-this.size * 0.3 + cos(angle) * eyeOffset, -this.size * 0.2 + sin(angle) * eyeOffset, this.size * 0.1);
    ellipse(this.size * 0.3 + cos(angle) * eyeOffset, -this.size * 0.2 + sin(angle) * eyeOffset, this.size * 0.1);

    // 圓弧笑嘴
    noFill();
    stroke(0);
    strokeWeight(2);
    arc(0, 0, this.size * 0.5, this.size * 0.4, 0.2, PI - 0.2);
    pop();
  }

  explode() {
    this.exploding = true;
  }

  drawExplosion() {
    this.explosionTimer += 5;
    push();
    translate(this.pos.x, this.pos.y);
    noStroke();
    fill(255, 100, 0, 255 - this.explosionTimer * 2);
    ellipse(0, 0, this.size * 2 + this.explosionTimer);
    fill(255, 255, 255, 255 - this.explosionTimer * 4);
    ellipse(0, 0, (this.size * 2 + this.explosionTimer) * 0.6);
    pop();

    if (this.explosionTimer > 120) {
      this.done = true;
    }
  }
}

class Missile {
  constructor(startX, startY, targetX, targetY) {
    this.pos = createVector(startX, startY);
    let target = createVector(targetX, targetY);
    this.vel = p5.Vector.sub(target, this.pos).normalize().mult(7);
  }

  update() {
    this.pos.add(this.vel);
  }

  display() {
    push();
    fill(255, 0, 0);
    noStroke();
    ellipse(this.pos.x, this.pos.y, 10, 10);
    pop();
  }

  isOffScreen() {
    return (this.pos.x < 0 || this.pos.x > width || this.pos.y < 0 || this.pos.y > height);
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
