(() => {
  'use strict';

  const canvas = document.getElementById('sky');
  const ctx = canvas.getContext('2d');

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 700px), (pointer: coarse)').matches;

  // Giới hạn để điện thoại vẫn mượt
  const MAX_SPARKS = small ? 700 : 1800;
  const BURST_SIZE = small ? 70 : 130;
  const MAX_DPR = small ? 1.5 : 2;

  const HUES = [0, 30, 48, 130, 190, 220, 280, 320];

  let width = 0;
  let height = 0;
  let fadeClock = 0;
  const rockets = [];
  const sparks = [];

  const rand = (min, max) => min + Math.random() * (max - min);
  const pick = list => list[Math.floor(Math.random() * list.length)];

  // Vẽ sẵn mỗi màu một đốm sáng rồi dùng lại (nhanh hơn shadowBlur nhiều)
  const sprites = new Map();
  function sprite(hue) {
    let s = sprites.get(hue);
    if (!s) {
      s = document.createElement('canvas');
      s.width = s.height = 32;
      const g = s.getContext('2d');
      const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      grad.addColorStop(0, '#fff');
      grad.addColorStop(0.2, `hsl(${hue} 100% 70%)`);
      grad.addColorStop(0.5, `hsl(${hue} 100% 55% / .35)`);
      grad.addColorStop(1, `hsl(${hue} 100% 50% / 0)`);
      g.fillStyle = grad;
      g.fillRect(0, 0, 32, 32);
      sprites.set(hue, s);
    }
    return s;
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Trọng lực (px/s²), tỉ lệ theo chiều cao màn hình
  const gravity = () => height * 0.22;

  function launch(targetX = rand(0.1, 0.9) * width, targetY = rand(0.08, 0.45) * height) {
    const ground = height * 0.76; // đường chân trời, khớp với scene.js
    targetY = Math.min(targetY, ground * 0.9);
    const duration = rand(0.8, 1.2);
    const startX = targetX + rand(-0.08, 0.08) * width;
    const rise = ground - targetY;
    rockets.push({
      x: startX,
      y: ground,
      vx: (targetX - startX) / duration,
      vy: -2 * rise / duration,        // chậm dần và dừng đúng điểm nổ
      ay: 2 * rise / (duration * duration),
      time: duration,
      hue: pick(HUES),
    });
  }

  function addSpark(x, y, vx, vy, hue, life, size) {
    if (sparks.length >= MAX_SPARKS) return;
    sparks.push({ x, y, vx, vy, hue, life, maxLife: life, size });
  }

  function explode(x, y, hue) {
    const reach = Math.min(width, height) * rand(0.5, 0.75);
    const type = pick(['cầu', 'cầu', 'vòng', 'hai màu', 'liễu', 'tim']);
    const other = pick(HUES);
    const phase = rand(0, Math.PI * 2);

    for (let i = 0; i < BURST_SIZE; i++) {
      let angle = phase + (i / BURST_SIZE) * Math.PI * 2;
      let speed = reach * Math.sqrt(Math.random());
      let color = hue;
      let life = rand(1, 1.7);
      let vx, vy;

      if (type === 'tim') {
        const t = (i / BURST_SIZE) * Math.PI * 2;
        const k = reach * 0.8 / 16;
        vx = 16 * Math.sin(t) ** 3 * k;
        vy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * k;
        color = 340;
      } else {
        if (type === 'vòng') speed = reach * 0.85;
        if (type === 'hai màu' && i % 2) { color = other; speed *= 0.55; }
        if (type === 'liễu') { color = 48; speed *= 0.7; life = rand(1.8, 2.6); }
        angle += rand(-0.04, 0.04);
        vx = Math.cos(angle) * speed;
        vy = Math.sin(angle) * speed;
      }
      // nhân 1.6 để bù lực cản không khí
      addSpark(x, y, vx * 1.6, vy * 1.6, color, life, rand(5, 9));
    }
  }

  function update(dt) {
    const g = gravity();

    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.vy += r.ay * dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.time -= dt;
      addSpark(r.x, r.y, rand(-15, 15), rand(10, 50), 40, rand(0.15, 0.35), 4);
      if (r.time <= 0) {
        explode(r.x, r.y, r.hue);
        rockets.splice(i, 1);
      }
    }

    const drag = Math.exp(-1.7 * dt);
    let alive = 0;
    for (const s of sparks) {
      s.life -= dt;
      if (s.life <= 0) continue;
      s.vx *= drag;
      s.vy = s.vy * drag + g * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      sparks[alive++] = s;
    }
    sparks.length = alive;
  }

  function draw(dt) {
    // Làm mờ dần khung trước để tạo vệt đuôi, giữ canvas trong suốt.
    // Chỉ mờ 30 lần/giây: mỗi lần mờ đủ mạnh thì màn 60/120 Hz không bị đọng vệt.
    fadeClock += dt;
    if (fadeClock >= 1 / 31) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.globalAlpha = 1;
      ctx.fillStyle = `rgba(0, 0, 0, ${1 - Math.exp(-11 * fadeClock)})`;
      ctx.fillRect(0, 0, width, height);
      fadeClock = 0;
    }

    ctx.globalCompositeOperation = 'lighter';
    for (const s of sparks) {
      const t = s.life / s.maxLife;
      // lấp lánh khi sắp tắt
      ctx.globalAlpha = t < 0.3 && Math.random() < 0.4 ? 0.1 : Math.min(1, t * 1.6);
      const size = s.size * (0.5 + t * 0.5);
      ctx.drawImage(sprite(s.hue), s.x - size / 2, s.y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
    for (const r of rockets) {
      ctx.drawImage(sprite(r.hue), r.x - 6, r.y - 6, 12, 12);
    }
  }

  let last = performance.now();
  let nextLaunch = 0.2;

  function frame(now) {
    // chặn dt để không "nhảy" khi quay lại tab
    const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05);
    last = now;

    nextLaunch -= dt;
    if (nextLaunch <= 0) {
      launch();
      if (!calm && Math.random() < 0.25) launch();
      nextLaunch = calm ? rand(1.8, 2.8) : rand(0.4, 1.1);
    }

    update(dt);
    draw(dt);
    requestAnimationFrame(frame);
  }

  canvas.addEventListener('pointerdown', e => {
    if (rockets.length < 12) launch(e.clientX, e.clientY);
  });
  addEventListener('resize', resize);

  resize();
  requestAnimationFrame(frame);
})();
