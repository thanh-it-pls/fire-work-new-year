// Một canvas chung cho hiệu ứng rơi/bay và pháo hoa phủ lên các màn
(() => {
  'use strict';

  const canvas = document.getElementById('fx');
  const ctx = canvas.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = list => list[Math.floor(Math.random() * list.length)];

  const MODES = {
    petals: { rate: 12, colors: ['#f27b9b', '#ffb3c6', '#f6c431'], size: [4, 8], vy: [40, 80], sway: 35 },
    sun: { rate: 9, colors: ['#fff3a0', '#ffd23f', '#ff8a3c'], size: [2, 5], vy: [-55, -20], sway: 20 },
    leaves: { rate: 10, colors: ['#e7a21b', '#d9801f', '#b5561f'], size: [6, 11], vy: [45, 90], sway: 70 },
    mist: { rate: 3, colors: ['#ffffff'], size: [40, 95], vy: [-14, -4], sway: 30 },
    lotus: { rate: 5, colors: ['#fbc4d6', '#f48fb1'], size: [5, 9], vy: [25, 55], sway: 45 },
  };
  const FIRE = ['#d8362c', '#e8641b', '#c98a00', '#c2367a', '#2f8f4e', '#2b6fc4'];

  let width = 0, height = 0, mode = null, due = 0, last = performance.now();
  let drops = [], sparks = [];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = innerWidth;
    height = innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawn(m, y) {
    const vy = rand(...m.vy);
    drops.push({
      x: rand(0, width), y: y ?? (vy > 0 ? -12 : height + (m.size[1] > 20 ? 30 : 12)), vy,
      size: rand(...m.size), color: pick(m.colors), sway: m.sway,
      phase: rand(0, 6.3), spin: rand(-3, 3), kind: mode,
    });
  }

  function burst(x = rand(.12, .88) * width, y = rand(.1, .45) * height) {
    const color = pick(FIRE);
    const count = width < 700 ? 44 : 80;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const v = Math.sqrt(Math.random()) * Math.min(width, height) * .6;
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(1, 1.6), color });
    }
  }

  function frame(now) {
    const dt = Math.min(Math.max((now - last) / 1000, 0), .05);
    last = now;
    const m = MODES[mode];
    if (m) {
      due += dt * m.rate * (calm ? .15 : 1) * Math.min(1.4, width / 900 + .3);
      while (due >= 1) { due--; spawn(m); }
    }
    ctx.clearRect(0, 0, width, height);
    drops = drops.filter(p => p.y > -Math.max(20, p.size) && p.y < height + Math.max(20, p.size));
    for (const p of drops) {
      p.phase += dt * 2;
      p.y += p.vy * dt;
      p.x += Math.sin(p.phase) * p.sway * dt;
      ctx.fillStyle = p.color;
      if (p.kind === 'mist') { // làn sương mềm trôi chậm
        p.x += 14 * dt;
        const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
        glow.addColorStop(0, 'rgba(255,255,255,.3)');
        glow.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(p.x - p.size, p.y - p.size, p.size * 2, p.size * 2);
        continue;
      }
      ctx.beginPath();
      if (p.kind === 'sun') ctx.arc(p.x, p.y, p.size, 0, 6.3);
      else ctx.ellipse(p.x, p.y, p.size, p.size * .55, p.phase * p.spin * .4, 0, 6.3);
      ctx.fill();
    }

    const drag = Math.exp(-1.6 * dt);
    sparks = sparks.filter(s => (s.life -= dt) > 0);
    ctx.lineCap = 'round';
    ctx.lineWidth = 3;
    for (const s of sparks) {
      s.vx *= drag;
      s.vy = s.vy * drag + 90 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      ctx.globalAlpha = Math.min(1, s.life);
      ctx.strokeStyle = s.color;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * .09, s.y - s.vy * .09);
      ctx.stroke();
      ctx.fillStyle = '#fff6d8';
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2.2, 0, 6.3);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }

  window.FX = {
    set(next) {
      if (next === mode) return;
      mode = next;
      drops = [];
      sparks = [];
      const m = MODES[mode];
      // rải sẵn một ít để thấy hiệu ứng ngay
      if (m && !calm) for (let i = 0; i < m.rate * 2; i++) spawn(m, rand(0, height));
    },
    burst,
  };

  addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);
})();
