(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d', { alpha: false });
  const W = (canvas.width = 900);
  const H = (canvas.height = 200);

  const scoreEl = document.getElementById('score');
  const bestEl = document.getElementById('best');
  const overlay = document.getElementById('overlay');
  const msg = document.getElementById('msg');
  const restartBtn = document.getElementById('restart');

  let running = true, gameOver = false, speed = 4, gravity = 0.8, tick = 0, spawnTimer = 0;
  let obstacleInterval = 90, obstacles = [], clouds = [], birds = [], score = 0;
  let best = Number(localStorage.getItem('dino_best') || 0);

  // Set up your image here — only change this line if your filename is different
  const dinoImg = new Image();
  dinoImg.src = 'luffy.png'; // <-- Put your PNG file here

  const dino = { x: 60, y: H - 48, vy: 0, w: 44, h: 44, grounded: true, jumpPower: -13 };

  function drawGround(offset){
    ctx.fillStyle = '#dedede';
    ctx.fillRect(0, H - 20, W, 20);
    ctx.fillStyle = '#d0d0d0';
    const size=16;
    for(let i=-offset%size;i<W;i+=size){
      ctx.fillRect(i,H-20,size*0.6,6);
    }
  }

  function spawnCloud(){
    clouds.push({ x: W+40, y:20+Math.random()*60, w:48+Math.random()*60, speed:0.6+Math.random()*0.8 });
  }

  function spawnObstacle(){
    const h = 18 + Math.random()*36;
    const w = 6 + Math.random()*10;
    obstacles.push({ x: W+20, y: H-20-h, w, h, passed:false, color:'green', type: 'cactus' });
  }

  function spawnBird() {
    const w = 20; // thinner width
    const h = 20; // keep height or adjust as you like
    const y = 60 + Math.random() * 60;
    birds.push({
      x: 900,
      y,
      w,
      h,
      flap: 0
    });
  }

  // Draw your image instead of rectangle
  function drawDino(){
    const x = dino.x;
    const y = dino.y;
    ctx.drawImage(dinoImg, x, y - dino.h, dino.w, dino.h);
  }

  function roundRect(c,x,y,width,height,r,fill){
    c.beginPath();
    c.moveTo(x+r,y);
    c.arcTo(x+width,y,x+width,y+height,r);
    c.arcTo(x+width,y+height,x,y+height,r);
    c.arcTo(x,y+height,x,y,r);
    c.arcTo(x,y,x+width,y,r);
    c.closePath();
    c.fillStyle=fill;c.fill();
  }

  function jump(){ if(gameOver)return; if(dino.grounded){dino.vy=dino.jumpPower; dino.grounded=false;} }
  function handleKey(e){ if(e.code==='Space'||e.code==='ArrowUp'){ e.preventDefault(); jump(); } else if(e.key==='r'||e.key==='R'){ if(gameOver) reset(); } }

  function update(){
    if(!running) return;
    tick++; ctx.clearRect(0,0,W,H);

    if(Math.random()<0.008&&clouds.length<5) spawnCloud();
    for(let i=clouds.length-1;i>=0;i--){
      const c=clouds[i]; c.x-=c.speed;
      ctx.globalAlpha=0.9; ctx.fillStyle='#fff'; ctx.beginPath();
      ctx.ellipse(c.x,c.y,c.w*0.6,c.w*0.35,0,0,Math.PI*2); ctx.fill();
      ctx.globalAlpha=1;
      if(c.x+c.w<-40) clouds.splice(i,1);
    }

    drawGround(tick*speed*0.6);

    dino.vy+=gravity; dino.y+=dino.vy;
    const groundY=H-20;
    if(dino.y>groundY){ dino.y=groundY; dino.vy=0; dino.grounded=true; }
    drawDino();

    spawnTimer++;
    if(spawnTimer>Math.max(50,obstacleInterval-Math.floor(score/20))){
      if(Math.random()<0.75) spawnObstacle(); else spawnBird();
      spawnTimer=0;
    }

    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i];
      o.x -= speed;
      // Draw obstacle
      ctx.fillStyle = o.color;
      roundRect(ctx, o.x, o.y, o.w, o.h, 4, o.color);

      // Collision detection
      const dRect = { x: dino.x, y: dino.y - dino.h, w: dino.w, h: dino.h };
      if (collides(dRect, o)) {
        running = false;
        gameOver = true;
        if (score > best) {
          best = score;
          localStorage.setItem('dino_best', best);
        }
        overlay.classList.remove('hidden');
        msg.textContent = 'Game Over!';
      }

      // Score when passed
      if (!o.passed && o.x + o.w < dino.x) {
        score++;
        o.passed = true;
      }

      // Remove off-screen
      if (o.x + o.w < 0) obstacles.splice(i, 1);
    }

    // Birds
    for (let i = birds.length - 1; i >= 0; i--) {
      const b = birds[i];
      b.x -= speed + 1.5;
      b.flap++;
      drawBird(ctx, b.x, b.y, b.w, b.h, b.flap);

      // Collision with dino
      const dRect = { x: dino.x, y: dino.y - dino.h, w: dino.w, h: dino.h };
      if (collides(dRect, b)) {
        running = false;
        gameOver = true;
        if (score > best) {
          best = score;
          localStorage.setItem('dino_best', best);
        }
        overlay.classList.remove('hidden');
        msg.textContent = 'Game Over!';
      }

      if (b.x + b.w < 0) birds.splice(i, 1);
    }

    // Update score display
    scoreEl.textContent = 'Score: ' + score;
    bestEl.textContent = 'Best: ' + best;

    // Loop
    if (running) requestAnimationFrame(update);
  }

  function reset() {
    running = true;
    gameOver = false;
    speed = 4;
    tick = 0;
    spawnTimer = 0;
    obstacles = [];
    birds = [];
    clouds = [];
    score = 0;
    dino.y = H - 48;
    dino.vy = 0;
    dino.grounded = true;
    overlay.classList.add('hidden');
    update();
  }

  function drawCactus(ctx, x, y, w, h) {
    // Main body
    ctx.save();
    ctx.fillStyle = "#228B22"; // realistic green
    ctx.strokeStyle = "#145214";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y + h);
    ctx.lineTo(x + w * 0.5, y);
    ctx.stroke();
    ctx.fillRect(x, y, w, h);

    // Left arm
    ctx.beginPath();
    ctx.moveTo(x + w * 0.2, y + h * 0.6);
    ctx.lineTo(x - w * 0.2, y + h * 0.4);
    ctx.lineTo(x, y + h * 0.4);
    ctx.stroke();

    // Right arm
    ctx.beginPath();
    ctx.moveTo(x + w * 0.8, y + h * 0.5);
    ctx.lineTo(x + w * 1.1, y + h * 0.3);
    ctx.lineTo(x + w, y + h * 0.3);
    ctx.stroke();

    // Bumps
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(x + w * 0.3 + Math.random() * w * 0.4, y + h * 0.2 + i * h * 0.2, 2, 0, Math.PI * 2);
      ctx.fillStyle = "#145214";
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBird(ctx, x, y, w, h, flap) {
    ctx.save();
    // Body (white)
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wing (light gray, flapping)
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(Math.sin(flap / 6) * 0.3);
    ctx.beginPath();
    ctx.ellipse(0, 0, w / 2.5, h / 4, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#eee";
    ctx.fill();
    ctx.restore();

    // Beak (yellow)
    ctx.beginPath();
    ctx.moveTo(x + w - 4, y + h / 2);
    ctx.lineTo(x + w + 6, y + h / 2 - 4);
    ctx.lineTo(x + w + 6, y + h / 2 + 4);
    ctx.closePath();
    ctx.fillStyle = "#ffb300";
    ctx.fill();

    // Eye (black)
    ctx.beginPath();
    ctx.arc(x + w * 0.7, y + h * 0.45, 2, 0, Math.PI * 2);
    ctx.fillStyle = "#222";
    ctx.fill();

    ctx.restore();
  }

  function collides(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  // In your main update/draw loop, replace obstacle drawing with:
  for (const o of obstacles) {
    const dRect = { x: dino.x - 6, y: dino.y, w: dino.w * 1.6, h: dino.h * 1.6 };
    // Die if hit cactus or bird
    if ((o.type === 'cactus' || o.type === 'bird') && collides(dRect, o)) {
      state.gameOver = true;
      state.running = false;
    }
  }

  window.addEventListener('keydown', handleKey);
  restartBtn.addEventListener('click', reset);

  update();

})();
