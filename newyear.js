// Màn 4: đêm giao thừa vẽ tay: chữ sơn màu, phố đèn vàng, đầm sen, pháo hoa nét cọ và bạn dê
(() => {
  'use strict';

  const host = document.getElementById('s-newyear');
  const sky = document.getElementById('ny-sky');     // pháo hoa
  const scene = document.getElementById('ny-scene'); // phố, chữ, mặt nước, sen
  const k = sky.getContext('2d');
  const ctx = scene.getContext('2d');
  const art = document.createElement('canvas');      // phố và chữ (phần tĩnh, có soi bóng)
  const front = document.createElement('canvas');    // sen tiền cảnh (phần tĩnh)
  const a = art.getContext('2d');
  const f = front.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rand = (min, max) => min + Math.random() * (max - min);
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const FONT = 'Lobster, "Dancing Script", cursive';
  // vàng ấm, đào, hồng, đỏ san hô, trắng ngà
  const PAINTS = ['#ffd56a', '#ffb58c', '#ff9dbf', '#f4766a', '#fff1d8'];

  let width = 0, height = 0, dpr = 1, horizon = 0, narrow = false;
  let twinkles = [], rockets = [], sparks = [], blooms = [];
  let strokes = [], lanterns = [], flies = [];
  let time = 0, nextLaunch = 0, fadeClock = 0;

  /* ---------- pháo hoa vẽ bằng nét cọ ---------- */
  const sprites = new Map();
  function sprite(color) { // đốm màu loang mềm
    let s = sprites.get(color);
    if (!s) {
      s = document.createElement('canvas');
      s.width = s.height = 40;
      const g = s.getContext('2d');
      const grad = g.createRadialGradient(20, 20, 0, 20, 20, 20);
      grad.addColorStop(0, '#fffaf0');
      grad.addColorStop(0.22, color);
      grad.addColorStop(0.45, `${color}66`);
      grad.addColorStop(1, `${color}00`);
      g.fillStyle = grad;
      g.fillRect(0, 0, 40, 40);
      sprites.set(color, s);
    }
    return s;
  }

  function launch(x, y) {
    const duration = rand(0.8, 1.1);
    y = Math.min(y, horizon * 0.86);
    const rise = horizon - y;
    const startX = x + rand(-0.05, 0.05) * width;
    rockets.push({ x: startX, y: horizon, vx: (x - startX) / duration, vy: -2 * rise / duration,
      ay: 2 * rise / (duration * duration), left: duration, color: pick(PAINTS) });
  }

  function addSpark(x, y, vx, vy, color, life, size, extra) {
    sparks.push({ x, y, vx, vy, color, life, max: life, size, drag: 1.8, gravity: 0.17,
      tail: rand(0.07, 0.12), bend: rand(-0.16, 0.16), ...extra });
  }

  // hoa cúc, mẫu đơn hai lớp, liễu rủ và trái tim
  function explode(x, y, color) {
    const reach = Math.min(width, height) * rand(0.34, 0.5) * 1.6;
    const count = narrow ? 46 : 74;
    const type = pick(['chrys', 'peony', 'peony', 'willow', 'heart']);
    const second = pick(PAINTS.filter(p => p !== color));
    const size = Math.max(4.5, height / 130);
    blooms.push({ x, y, color, life: 1.4, max: 1.4, r: reach * 0.34 });

    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rand(-0.07, 0.07);
      if (type === 'heart') {
        const hx = 16 * Math.sin(a) ** 3;
        const hy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
        addSpark(x, y, hx / 17 * reach * 0.72, hy / 17 * reach * 0.72, '#ff9dbf', rand(1.5, 1.8), size, { gravity: 0.06, tail: 0.06 });
        continue;
      }
      const v = reach * (type === 'chrys' ? rand(0.8, 1) : rand(0.62, 1));
      const vx = Math.cos(a) * v, vy = Math.sin(a) * v;
      if (type === 'willow') addSpark(x, y, vx * 0.72, vy * 0.72, '#ffd56a', rand(2, 2.8), size * 0.8, { gravity: 0.3, tail: 0.17 });
      else addSpark(x, y, vx, vy, color, rand(1.3, 1.9), size * rand(0.85, 1.25), type === 'chrys' ? { tail: 0.15 } : {});
    }
    for (let i = 0; i < count * 0.7; i++) { // lõi màu thứ hai và bụi sáng
      const a = rand(0, 6.3), v = Math.sqrt(Math.random()) * reach * 0.55;
      addSpark(x, y, Math.cos(a) * v, Math.sin(a) * v, i % 3 ? second : '#fff1d8', rand(0.8, 1.5), size * 0.6, { dot: true });
    }
  }

  function step(dt) {
    nextLaunch -= dt;
    if (nextLaunch <= 0) {
      launch(rand(0.08, 0.92) * width, rand(0.08, 0.5) * height);
      if (!calm && Math.random() < 0.3) launch(rand(0.08, 0.92) * width, rand(0.1, 0.45) * height);
      nextLaunch = calm ? 2.5 : rand(0.65, 1.35);
    }

    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.vy += r.ay * dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.left -= dt;
      if (Math.random() < 0.6) addSpark(r.x, r.y, rand(-14, 14), rand(10, 50), '#ffd56a', rand(0.2, 0.45), 2.4, { dot: true });
      if (r.left <= 0) {
        explode(r.x, r.y, r.color);
        rockets.splice(i, 1);
      }
    }

    blooms = blooms.filter(b => (b.life -= dt) > 0);
    sparks = sparks.filter(s => (s.life -= dt) > 0);
    for (const s of sparks) {
      const drag = Math.exp(-s.drag * dt);
      s.vx *= drag;
      s.vy = s.vy * drag + height * s.gravity * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }
  }

  // một nét cọ thuôn: đầu tròn đậm, đuôi nhọn, hơi cong
  function brush(x, y, vx, vy, r, bend, color) {
    const len = Math.hypot(vx, vy);
    if (len < r) return;
    const ux = vx / len, uy = vy / len, nx = -uy, ny = ux;
    const tx = x - vx, ty = y - vy;
    const mx = x - vx * 0.45 + nx * len * bend, my = y - vy * 0.45 + ny * len * bend;
    const angle = Math.atan2(uy, ux);
    k.fillStyle = color;
    k.beginPath();
    k.moveTo(tx, ty);
    k.quadraticCurveTo(mx + nx * r, my + ny * r, x + nx * r, y + ny * r);
    k.arc(x, y, r, angle + Math.PI / 2, angle - Math.PI / 2, true);
    k.quadraticCurveTo(mx - nx * r, my - ny * r, tx, ty);
    k.fill();
  }

  function drawSky(dt) {
    fadeClock += dt;
    if (fadeClock >= 1 / 31) { // mờ dần khung trước để nét màu loang nhẹ
      k.globalCompositeOperation = 'destination-out';
      k.globalAlpha = 1;
      k.fillStyle = `rgba(0, 0, 0, ${1 - Math.exp(-12 * fadeClock)})`;
      k.fillRect(0, 0, width, height);
      fadeClock = 0;
    }
    if (!dt) return;
    k.globalCompositeOperation = 'source-over';
    for (const s of sparks) {
      const t = s.life / s.max;
      const alpha = Math.min(1, t * 1.7);
      const r = s.size * (0.45 + t * 0.55);
      k.globalAlpha = alpha * 0.5;
      k.drawImage(sprite(s.color), s.x - r * 2, s.y - r * 2, r * 4, r * 4);
      k.globalAlpha = alpha;
      if (s.dot) {
        k.fillStyle = s.color;
        k.beginPath();
        k.ellipse(s.x, s.y, r * 0.5, r * 0.4, s.bend * 9, 0, 6.3);
        k.fill();
        continue;
      }
      brush(s.x, s.y, s.vx * s.tail, s.vy * s.tail, r * 0.58, s.bend, s.color);
      brush(s.x, s.y, s.vx * s.tail * 0.45, s.vy * s.tail * 0.45, r * 0.25, s.bend, '#fff6e4');
    }
    k.globalAlpha = 1;
    for (const r of rockets) {
      k.drawImage(sprite(r.color), r.x - 10, r.y - 10, 20, 20);
      brush(r.x, r.y, r.vx * 0.09, r.vy * 0.09, 3, 0.05, '#ffe3a6');
    }
  }

  /* ---------- chữ vẽ tay ---------- */
  function paintedText(text, size, centerY, style) {
    a.font = `${size}px ${FONT}`;
    const fontSize = size * Math.min(1, width * 0.9 / a.measureText(text).width);
    a.font = `${fontSize}px ${FONT}`;
    const w = Math.ceil(a.measureText(text).width + fontSize * 0.6);
    const h = Math.ceil(fontSize * 1.7);
    const make = () => {
      const layer = document.createElement('canvas');
      layer.width = Math.ceil(w * dpr);
      layer.height = Math.ceil(h * dpr);
      const g = layer.getContext('2d', { willReadFrequently: true });
      g.scale(dpr, dpr);
      g.font = a.font;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineJoin = g.lineCap = 'round';
      return [layer, g];
    };

    // lớp mặt chữ: màu chuyển mềm và vệt cọ
    const [face, g] = make();
    const fill = g.createLinearGradient(0, h / 2 - fontSize * 0.45, 0, h / 2 + fontSize * 0.45);
    style.fill.forEach((color, i) => fill.addColorStop(i / (style.fill.length - 1), color));
    g.fillStyle = fill;
    g.fillText(text, w / 2, h / 2);
    g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < w * h / 260; i++) {
      const x = Math.random() * w, y = Math.random() * h;
      g.strokeStyle = pick(style.strokes);
      g.globalAlpha = rand(0.08, 0.3);
      g.lineWidth = rand(1.5, fontSize / 18 + 2);
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + fontSize * 0.08, y - rand(0, fontSize * 0.07), x + rand(fontSize * 0.1, fontSize * 0.24), y - rand(0, fontSize * 0.08));
      g.stroke();
    }

    // lớp viền nâu mềm, nét hơi lệch như vẽ tay
    const [edge, e] = make();
    e.strokeStyle = style.edge;
    e.lineWidth = fontSize * 0.085;
    e.strokeText(text, w / 2, h / 2);
    e.globalAlpha = 0.6;
    e.lineWidth = fontSize * 0.035;
    e.strokeText(text, w / 2 + fontSize * 0.012, h / 2 + fontSize * 0.02);

    const x = (width - w) / 2;
    const y = centerY - h / 2;
    a.save();
    a.shadowColor = 'rgba(255, 196, 128, .6)'; // quầng ấm
    a.shadowBlur = fontSize * 0.28 * dpr;
    a.drawImage(edge, x, y, w, h);
    a.shadowColor = 'rgba(18, 10, 50, .55)';  // bóng đổ nhẹ
    a.shadowBlur = fontSize * 0.08 * dpr;
    a.shadowOffsetY = fontSize * 0.06 * dpr;
    a.drawImage(edge, x, y, w, h);
    a.restore();
    a.drawImage(face, x, y, w, h);

    const data = g.getImageData(0, 0, face.width, face.height).data;
    let found = 0;
    for (let tries = 0; tries < 900 && found < 6; tries++) {
      const px = Math.floor(Math.random() * face.width);
      const py = Math.floor(Math.random() * face.height);
      if (data[(py * face.width + px) * 4 + 3] > 200) {
        twinkles.push({ x: x + px / dpr, y: y + py / dpr, phase: rand(0, 6.3), speed: rand(1.2, 3) });
        found++;
      }
    }
  }

  function lettering() {
    const ivory = { fill: ['#fffdf4', '#fdf1da', '#ecd6b8'], strokes: ['#ffffff', '#e7c6a8', '#c9b6e0'], edge: '#4b3262' };
    const gold = { fill: ['#fff0ac', '#ffcf58', '#eb9c34'], strokes: ['#fff8d0', '#f0a030', '#d9702a'], edge: '#6e3320' };
    const title = narrow ? Math.min(width * 0.18, height * 0.09) : Math.min(width * 0.085, height * 0.125);
    const name = narrow ? Math.min(width * 0.28, height * 0.13) : Math.min(width * 0.17, height * 0.24);
    const year = name * (narrow ? 0.65 : 0.55);
    const lines = narrow ? ['Chúc Mừng', 'Năm Mới'] : ['Chúc Mừng Năm Mới'];
    let y = height * (narrow ? 0.11 : 0.15);
    lines.forEach(text => { paintedText(text, title, y, ivory); y += title * 1.15; });
    y += name * 0.52 - title * 0.5;
    paintedText('Đinh Mùi', name, y, gold);
    paintedText('2027', year, y + name * 0.58 + year * 0.45, gold);
  }

  /* ---------- bạn dê ---------- */
  function mascot() {
    const line = 'stroke="#7a4a2a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"';
    const petal = (angle, color) => `<path transform="rotate(${angle})" d="M0 0C-14 -10 -13 -30 0 -42C13 -30 14 -10 0 0Z" fill="${color}" stroke="#a8486a" stroke-width="2.5"/>`;
    const eye = x => `<g class="eye" style="transform-origin:${x}px 133px"><ellipse cx="${x}" cy="133" rx="11" ry="14" fill="#4a2a1c"/><circle cx="${x + 4}" cy="127" r="4.5" fill="#fff"/><circle cx="${x - 3}" cy="139" r="2" fill="#fff"/></g>`;
    host.insertAdjacentHTML('beforeend', `<svg class="mascot" viewBox="0 0 320 340" aria-hidden="true">
      <defs>
        <radialGradient id="fur" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#fffaea"/><stop offset=".65" stop-color="#fbe3b4"/><stop offset="1" stop-color="#e6b87c"/></radialGradient>
        <linearGradient id="horn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7d58c"/><stop offset="1" stop-color="#bd7c3c"/></linearGradient>
        <linearGradient id="scarf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f27a66"/><stop offset="1" stop-color="#b93a38"/></linearGradient>
        <radialGradient id="pad" cx="50%" cy="30%" r="75%"><stop offset="0" stop-color="#8fb98a"/><stop offset="1" stop-color="#33625f"/></radialGradient>
      </defs>
      <path d="M160 288C230 284 306 296 304 312C300 332 228 338 156 336C84 336 14 328 18 310C22 294 92 288 150 290L162 312Z" fill="url(#pad)" stroke="#2c4c52" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M162 312L60 304M162 312L96 327M162 312L232 326M162 312L270 303" stroke="#b9d6a8" stroke-width="2" opacity=".6" fill="none"/>
      <g class="goat">
        <path d="M238 262C268 250 272 224 258 216C260 232 246 240 230 244Z" fill="url(#fur)" ${line}/>
        <path d="M100 206C74 236 66 286 96 304C130 318 196 318 226 303C254 284 244 232 218 204C186 184 132 186 100 206Z" fill="url(#fur)" ${line}/>
        <path d="M134 232C132 266 148 288 162 288C178 288 192 264 188 232Z" fill="#fff8e6" opacity=".85"/>
        <path d="M122 258C112 278 112 298 118 306C128 314 144 312 148 304C148 290 148 274 144 262M198 258C208 278 208 298 202 306C192 314 176 312 172 304C172 290 172 274 176 262" fill="url(#fur)" ${line}/>
        <path d="M117 300C127 297 140 297 148 301C146 312 124 314 117 300ZM203 300C193 297 180 297 172 301C174 312 196 314 203 300Z" fill="#8a5632" ${line}/>
        <path d="M111 78C96 34 46 26 30 58C16 88 40 116 66 108C84 100 82 76 66 74C56 74 52 84 60 90C44 92 38 74 46 62C58 46 86 56 96 88Z" fill="url(#horn)" ${line}/>
        <path d="M209 78C224 34 274 26 290 58C304 88 280 116 254 108C236 100 238 76 254 74C264 74 268 84 260 90C276 92 282 74 274 62C262 46 234 56 224 88Z" fill="url(#horn)" ${line}/>
        <path d="M46 44l10 14M32 72l18 4M274 44l-10 14M288 72l-18 4" stroke="#9a6030" stroke-width="3" stroke-linecap="round" fill="none"/>
        <g class="ear left"><path d="M88 122C56 112 30 126 22 148C40 164 72 160 94 144Z" fill="url(#fur)" ${line}/><path d="M76 130C58 128 44 136 38 146C52 152 68 148 80 140Z" fill="#f6b4a8"/></g>
        <g class="ear right"><path d="M232 122C264 112 290 126 298 148C280 164 248 160 226 144Z" fill="url(#fur)" ${line}/><path d="M244 130C262 128 276 136 282 146C268 152 252 148 240 140Z" fill="#f6b4a8"/></g>
        <path d="M160 58C214 58 244 96 240 138C238 176 206 212 160 214C114 212 82 176 80 138C76 96 106 58 160 58Z" fill="url(#fur)" ${line}/>
        <path d="M132 66C136 44 152 54 156 40C164 54 180 44 190 68C180 76 172 66 162 76C152 66 144 78 132 66Z" fill="#fff7e2" ${line}/>
        ${eye(126)}${eye(194)}
        <path d="M108 112Q122 103 136 110M212 112Q198 103 184 110" stroke="#9a6030" stroke-width="3.5" stroke-linecap="round" fill="none"/>
        <ellipse cx="104" cy="160" rx="15" ry="10" fill="#f79a8c" opacity=".6"/><ellipse cx="216" cy="160" rx="15" ry="10" fill="#f79a8c" opacity=".6"/>
        <path d="M160 150C186 150 200 166 196 180C190 196 172 200 160 192C148 200 130 196 124 180C120 166 134 150 160 150Z" fill="#fff8e8" stroke="#c99a6a" stroke-width="2.5"/>
        <path d="M150 162Q160 156 170 162Q166 172 160 172Q154 172 150 162Z" fill="#a65a48"/>
        <path d="M160 172V178M144 177Q152 188 160 178Q168 188 176 177" stroke="#7a4a2a" stroke-width="3.5" stroke-linecap="round" fill="none"/>
        <path d="M146 204C148 222 154 232 160 238C166 232 172 222 174 204Z" fill="#fff4da" ${line}/>
        <path d="M106 199C138 222 184 222 214 199L220 216C188 242 132 242 100 216Z" fill="url(#scarf)" ${line}/>
        <path d="M196 226L212 266L196 260L186 272L180 232Z" fill="url(#scarf)" ${line}/>
        <circle cx="160" cy="231" r="11" fill="#ffd45e" ${line}/>
        <g transform="translate(106 268)">${petal(-62, '#f27ea4')}${petal(62, '#f27ea4')}${petal(-31, '#fba6c0')}${petal(31, '#fba6c0')}${petal(0, '#ffd3e0')}</g>
        <path d="M100 262C96 276 106 288 120 282C130 276 128 264 118 262" fill="url(#fur)" ${line}/>
      </g>
    </svg>`);
  }

  /* ---------- dựng cảnh ---------- */
  function build() {
    if (!window.PAINT) return; // font tải xong trước paint.js thì đợi lúc vào màn
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = scene.clientWidth;
    height = scene.clientHeight;
    if (!width || !height) return;
    narrow = width < height * 0.8;
    horizon = Math.round(height * 0.77);
    for (const c of [sky, scene, art, front]) {
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
    for (const c of [k, ctx]) c.setTransform(dpr, 0, 0, dpr, 0, 0);

    // tranh vẽ theo hệ cao 900 đơn vị
    const unit = height / 900;
    const units = width / unit;
    for (const c of [a, f]) c.setTransform(dpr * unit, 0, 0, dpr * unit, 0, 0);
    PAINT.night(document.querySelector('#s-newyear .art'));
    PAINT.nightCity(a, units, horizon / unit);
    PAINT.nightPond(f, units, horizon / unit);
    a.setTransform(dpr, 0, 0, dpr, 0, 0);
    twinkles = [];
    lettering();

    const depth = height - horizon;
    strokes = Array.from({ length: Math.round(width / 6) }, () => {
      const near = Math.random() ** 1.3;
      return { x: Math.random() * width, y: horizon + 4 + near * depth, len: rand(10, 46) * (0.5 + near), w: rand(1, 2) + near * 2,
        color: pick(['#b9a6e8', '#8fa8ec', '#f3b0c4', '#ffd79a', '#1a1848', '#1a1848']), alpha: rand(0.12, 0.4), phase: rand(0, 6.3) };
    });
    // đèn hoa đăng trôi trên nước
    lanterns = [0.31, 0.44, 0.6, 0.72].map((x, i) => ({ x, y: horizon + depth * [0.42, 0.24, 0.3, 0.5][i], s: height / 900 * rand(0.8, 1.15), phase: rand(0, 6.3) }));
    flies = Array.from({ length: narrow ? 16 : 34 }, () => ({ x: Math.random() * width, y: rand(0.55, 0.96) * height, phase: rand(0, 6.3), speed: rand(0.4, 1.1) }));
  }

  // mặt nước: bóng pháo hoa, phố và chữ gợn theo từng dải, thêm vệt cọ ngang
  function water() {
    const depth = height - horizon;
    const grad = ctx.createLinearGradient(0, horizon, 0, height);
    grad.addColorStop(0, '#6a4c8e');
    grad.addColorStop(0.18, '#34307a');
    grad.addColorStop(1, '#14163e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, horizon, width, depth);
    const squash = 0.34;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, horizon, width, depth);
    ctx.clip();
    ctx.globalAlpha = 0.34;
    ctx.translate(0, horizon);
    ctx.scale(1, -squash);
    ctx.drawImage(sky, 0, -horizon, width, height);
    ctx.restore();
    for (let d = 0; d < depth; d += 4) {
      const srcY = horizon - (d + 4) / squash;
      if (srcY < 0) break;
      const wobble = calm ? 0 : Math.sin(d * 0.3 - time * 1.8) * (1.5 + d * 0.06);
      ctx.save();
      ctx.globalAlpha = 0.6 * (1 - d / depth);
      ctx.translate(wobble, horizon + d + 4);
      ctx.scale(1, -1);
      ctx.drawImage(art, 0, srcY * dpr, art.width, 4 / squash * dpr, 0, 0, width, 4);
      ctx.restore();
    }
    ctx.lineCap = 'round';
    for (const s of strokes) {
      const drift = calm ? 0 : Math.sin(time * 0.8 + s.phase) * 9;
      ctx.globalAlpha = s.alpha * (0.75 + 0.25 * Math.sin(time * 1.4 + s.phase * 2));
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.w;
      ctx.beginPath();
      ctx.moveTo(s.x + drift, s.y);
      ctx.quadraticCurveTo(s.x + drift + s.len / 2, s.y - 1.5, s.x + drift + s.len, s.y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function lantern(l) {
    const bob = calm ? 0 : Math.sin(time * 1.3 + l.phase) * 2.5;
    const x = l.x * width + (calm ? 0 : Math.sin(time * 0.25 + l.phase) * 14);
    ctx.save();
    ctx.translate(x, l.y + bob);
    ctx.scale(l.s, l.s);
    ctx.drawImage(sprite('#ffb58c'), -46, -54, 92, 92);
    ctx.globalAlpha = 0.5;
    ctx.drawImage(sprite('#ffd56a'), -30, 2, 60, 22);
    ctx.globalAlpha = 1;
    for (const [angle, color] of [[-1.15, '#e8709a'], [1.15, '#e8709a'], [-0.6, '#f79bbb'], [0.6, '#f79bbb'], [0, '#ffc4d8']]) {
      ctx.save();
      ctx.rotate(angle);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.bezierCurveTo(-11, -3, -9, -17, 0, -25);
      ctx.bezierCurveTo(9, -17, 11, -3, 0, 4);
      ctx.fill();
      ctx.restore();
    }
    ctx.drawImage(sprite('#ffd56a'), -9, -20, 18, 24);
    ctx.restore();
  }

  function drawScene() {
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(art, 0, 0, width, height);
    ctx.fillStyle = '#fff7de';
    for (const t of twinkles) {
      const glow = calm ? 0 : Math.max(0, Math.sin(time * t.speed + t.phase)) ** 8;
      if (glow < 0.05) continue;
      const r = 2 + glow * 5;
      ctx.globalAlpha = glow * 0.9;
      ctx.beginPath(); // ngôi sao bốn cánh mềm
      ctx.moveTo(t.x, t.y - r);
      ctx.quadraticCurveTo(t.x, t.y, t.x + r, t.y);
      ctx.quadraticCurveTo(t.x, t.y, t.x, t.y + r);
      ctx.quadraticCurveTo(t.x, t.y, t.x - r, t.y);
      ctx.quadraticCurveTo(t.x, t.y, t.x, t.y - r);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    water();
    lanterns.forEach(lantern);
    ctx.drawImage(front, 0, 0, width, height);
    for (const p of flies) { // đom đóm
      const t = calm ? 0 : time * p.speed;
      ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 2 + p.phase));
      ctx.drawImage(sprite('#ffd56a'), p.x + Math.sin(t + p.phase) * 18 - 6, p.y + Math.cos(t * 0.7 + p.phase) * 12 - 6, 12, 12);
    }
    // ánh pháo loang ấm lên trời và mặt nước
    ctx.globalCompositeOperation = 'screen';
    for (const b of blooms) {
      const glow = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r * 2.4);
      const alpha = Math.round((b.life / b.max) ** 2 * 60).toString(16).padStart(2, '0');
      glow.addColorStop(0, b.color + alpha);
      glow.addColorStop(1, `${b.color}00`);
      ctx.globalAlpha = 1;
      ctx.fillStyle = glow;
      ctx.fillRect(b.x - b.r * 2.4, b.y - b.r * 2.4, b.r * 4.8, b.r * 4.8);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  sky.addEventListener('pointerdown', e => {
    if (rockets.length < 12) launch(e.offsetX, e.offsetY);
  });
  mascot();
  document.fonts.load('80px Lobster', 'Chúc Mừng Năm Mới Đinh Mùi 2027').then(build, () => {});

  window.NEWYEAR = {
    build,
    start() {
      rockets = [];
      sparks = [];
      blooms = [];
      time = 0;
      nextLaunch = 0.9;
      build();
    },
    // t là thời gian của màn, nên tạm dừng thì pháo hoa cũng đứng lại
    frame(t) {
      if (!width) return;
      const dt = Math.min(Math.max(t - time, 0), 0.05);
      time = t;
      if (dt) step(dt);
      drawSky(dt);
      drawScene();
    },
  };
})();
