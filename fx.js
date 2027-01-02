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
    // Xuân: hoa đào rơi, lẫn cánh rời
    dao: { rate: 11, colors: ['#ff8fb0', '#ffadc6', '#f76c97', '#ffd0de'], size: [6, 13], vy: [38, 75], sway: 40 },
    // Màn đầu: hoa rơi thật chậm
    hoa: { kind: 'dao', rate: 5, colors: ['#ff8fb0', '#ffadc6', '#f76c97', '#ffd0de'], size: [7, 14], vy: [16, 34], sway: 26 },
    // Hạ: tia nắng, đốm sáng lấp lánh bay lên
    sun: { rate: 8, colors: ['#fff6b8', '#ffe066', '#ffffff'], size: [4, 11], vy: [-42, -12], sway: 14 },
    // Thu: lá vàng, lá đỏ chao lượn
    leaves: { rate: 7, colors: ['#f2b01e', '#e4791b', '#c8461d', '#d99a12'], size: [9, 17], vy: [40, 80], sway: 85 },
    // Đông Đà Lạt: sương trôi và mưa bụi
    mist: { rate: 16, colors: ['#ffffff'], size: [1, 2.4], vy: [28, 55], sway: 10 },
    lotus: { rate: 5, colors: ['#fbc4d6', '#f48fb1'], size: [5, 9], vy: [25, 55], sway: 45 },
  };
  const FIRE = ['#d8362c', '#e8641b', '#c98a00', '#c2367a', '#2f8f4e', '#2b6fc4'];

  let width = 0, height = 0, mode = null, due = 0, since = 0, last = performance.now();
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
      phase: rand(0, 6.3), spin: rand(-3, 3), kind: m.kind || mode, whole: Math.random() < (mode === 'sun' ? .4 : .3),
    });
  }

  // cánh hoa đào: đầu cánh hơi khuyết
  function petalPath(r) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-r * .8, -r * .35, -r * .6, -r * 1.15, -r * .15, -r);
    ctx.lineTo(0, -r * .85);
    ctx.lineTo(r * .15, -r);
    ctx.bezierCurveTo(r * .6, -r * 1.15, r * .8, -r * .35, 0, 0);
    ctx.fill();
  }

  function draw(p, dt) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = p.color;
    if (p.kind === 'dao') {
      ctx.rotate(p.phase * p.spin * .25);
      ctx.scale(1, .65 + .35 * Math.abs(Math.cos(p.phase * .6))); // lật khi rơi
      if (p.whole) { // cả bông năm cánh
        for (let k = 0; k < 5; k++) { petalPath(p.size); ctx.rotate(Math.PI * .4); }
        ctx.fillStyle = '#c92f62';
        ctx.beginPath(); ctx.arc(0, 0, p.size * .2, 0, 6.3); ctx.fill();
        ctx.fillStyle = '#ffd84a';
        for (let k = 0; k < 5; k++) { ctx.rotate(Math.PI * .4); ctx.beginPath(); ctx.arc(0, -p.size * .34, p.size * .07, 0, 6.3); ctx.fill(); }
      } else petalPath(p.size);
    } else if (p.kind === 'leaves') {
      const r = p.size;
      ctx.rotate(Math.sin(p.phase * .8) * 1.1 + p.spin * .3);
      ctx.scale(.35 + .65 * Math.abs(Math.cos(p.phase * .7 + p.spin)), 1);
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(r * .95, -r * .35, 0, r);
      ctx.quadraticCurveTo(-r * .95, -r * .35, 0, -r);
      ctx.fill();
      ctx.strokeStyle = 'rgba(90,40,10,.55)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, -r * .8); ctx.lineTo(0, r * 1.35); ctx.stroke();
    } else if (p.kind === 'sun') {
      const shine = .5 + .5 * Math.sin(p.phase * 2.2 + p.spin);
      if (p.whole) { // bóng nắng tròn mờ
        ctx.globalAlpha = .16 + .12 * shine;
        ctx.beginPath(); ctx.arc(0, 0, p.size * 2.6, 0, 6.3); ctx.fill();
      } else { // ánh lấp lánh bốn cánh
        const r = p.size * (.5 + shine);
        ctx.globalAlpha = .35 + .65 * shine;
        ctx.shadowColor = '#ffc21a';
        ctx.shadowBlur = 9;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        [[r, 0], [0, r], [-r, 0], [0, -r]].forEach(([x, y]) => ctx.quadraticCurveTo(0, 0, x, y));
        ctx.fill();
      }
    } else if (p.kind === 'mist') { // mưa bụi li ti
      ctx.strokeStyle = 'rgba(235,245,255,.75)';
      ctx.lineWidth = p.size * .6;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-3, -p.size * 5); ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * .55, p.phase * p.spin * .4, 0, 6.3);
      ctx.fill();
    }
    ctx.restore();
  }

  // lớp nền theo mùa: nắng rọi (Hạ), dải sương (Đông)
  function ambient(t, fade) {
    if (mode === 'sun') {
      const x = width * .94, y = -40, far = Math.hypot(width, height);
      const glow = ctx.createRadialGradient(x, y, 0, x, y, far * .65);
      glow.addColorStop(0, `rgba(255,236,150,${.62 * fade})`);
      glow.addColorStop(.35, `rgba(255,205,80,${.2 * fade})`);
      glow.addColorStop(1, 'rgba(255,190,60,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);
      const beam = ctx.createRadialGradient(x, y, 0, x, y, far);
      beam.addColorStop(0, 'rgba(255,240,160,.85)');
      beam.addColorStop(1, 'rgba(255,248,205,0)');
      ctx.fillStyle = beam;
      for (let i = 0; i < 7; i++) {
        const a = 1.65 + i * .22 + Math.sin(t * .35 + i * 2) * .05, w = .022 + (i % 3) * .014;
        ctx.globalAlpha = fade * (.45 + .3 * Math.sin(t * .8 + i * 1.7));
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a - w) * far, y + Math.sin(a - w) * far);
        ctx.lineTo(x + Math.cos(a + w) * far, y + Math.sin(a + w) * far);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (mode === 'mist') {
      ctx.fillStyle = `rgba(150,180,205,${.1 * fade})`; // trời se lạnh
      ctx.fillRect(0, 0, width, height);
      [[.42, .09, 16], [.6, .12, -11], [.78, .1, 22], [.97, .16, -15]].forEach(([at, tall, speed], i) => {
        const rx = width * .5, ry = height * tall, span = width + rx * 2;
        for (let k = 0; k < 2; k++) {
          const x = ((t * speed + i * width * .37 + k * span / 2) % span + span) % span - rx;
          ctx.save();
          ctx.translate(x, height * at);
          ctx.scale(1, ry / rx);
          const fog = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
          fog.addColorStop(0, `rgba(255,255,255,${.72 * fade})`);
          fog.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = fog;
          ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
          ctx.restore();
        }
      });
    }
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
    ambient(calm ? 0 : now / 1000, Math.min(1, (now - since) / 900));
    drops = drops.filter(p => p.y > -40 && p.y < height + 40);
    for (const p of drops) {
      p.phase += dt * (mode === 'hoa' ? .9 : 2); // màn đầu lật cánh chậm rãi
      p.y += p.vy * dt;
      p.x += Math.sin(p.phase) * p.sway * dt;
      draw(p, dt);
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
      since = performance.now();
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
