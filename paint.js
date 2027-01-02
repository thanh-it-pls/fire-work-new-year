// Màn 5: tranh đầm sen vẽ bằng nét cọ trên canvas (phong cách phim hoạt hình vẽ tay)
// Muốn dùng ảnh vẽ sẵn thì đặt file media/dongthap.jpg, trang sẽ tự lấy ảnh đó.
(() => {
  'use strict';

  const H = 900, TOP = 505; // chiều cao tranh và mép sau của đầm
  let c, W, rnd, custom = null;

  const seed = n => { let s = n; rnd = (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (s / 2147483647) * (b - a); }; };
  const pick = list => list[Math.floor(rnd(0, list.length))];
  const hsl = (h, s, l, a = 1) => `hsla(${h.toFixed(0)},${s.toFixed(0)}%,${l.toFixed(0)}%,${a.toFixed(2)})`;
  const linear = (x0, y0, x1, y1, stops) => {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([o, col]) => g.addColorStop(o, col));
    return g;
  };
  const path = (d, fill, x = 0, y = 0) => { c.save(); c.translate(x, y); c.fillStyle = fill; c.fill(new Path2D(d)); c.restore(); };
  const line = (d, stroke, width, alpha = 1) => {
    c.save(); c.globalAlpha = alpha; c.strokeStyle = stroke; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round';
    c.stroke(new Path2D(d)); c.restore();
  };
  // đốm màu mềm, viền tan dần
  function soft(x, y, r, color, alpha, sy = 1) {
    c.save();
    c.translate(x, y);
    c.scale(1, sy);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, `rgba(${color},${alpha})`);
    g.addColorStop(0.6, `rgba(${color},${alpha * 0.6})`);
    g.addColorStop(1, `rgba(${color},0)`);
    c.fillStyle = g;
    c.fillRect(-r, -r, r * 2, r * 2);
    c.restore();
  }
  // một nét cọ hình lá
  function dab(x, y, rx, ry, angle, fill) {
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(x, y, rx, ry, angle, 0, 6.2832);
    c.fill();
  }

  // cụm lá: tối ở dưới, sáng dần về phía nắng (trên, bên phải)
  function foliage(x, y, r, hue, sat, light, density = 1, size = 5) {
    soft(x, y + r * 0.15, r * 1.05, '40,70,50', 0.22, 0.8);
    const n = Math.round(r * r / (size * size) * 3.2 * density);
    for (let i = 0; i < n; i++) {
      const a = rnd(0, 6.28), d = Math.sqrt(rnd()) * r;
      const dx = Math.cos(a) * d, dy = Math.sin(a) * d * 0.72;
      const lit = (dx * 0.5 - dy) / r; // -1..1
      dab(x + dx, y + dy, rnd(0.7, 1.4) * size, rnd(0.35, 0.65) * size, rnd(-1.2, 1.2),
        hsl(hue + rnd(-9, 9) - lit * 10, sat + rnd(-8, 8), light + lit * 17 + rnd(-5, 5), rnd(0.65, 0.95)));
    }
  }

  function cloud(x, y, s) {
    for (let i = 0; i < 26; i++) soft(x + rnd(-150, 150) * s, y + rnd(-10, 35) * s, rnd(35, 70) * s, '170,190,214', 0.32, 0.65);
    for (let i = 0; i < 60; i++) {
      const dx = rnd(-140, 140), hump = Math.max(0, 1 - Math.abs(dx) / 150);
      soft(x + dx * s, y + rnd(-85 * hump, 8) * s, rnd(18, 48) * s, '255,251,243', rnd(0.35, 0.7), 0.85);
    }
  }

  function trunk(x, base, h, w, lean) {
    const top = base - h;
    const d = `M${x - w / 2} ${base}Q${x + lean - w / 3} ${base - h / 2} ${x + lean * 2 - w / 5} ${top}L${x + lean * 2 + w / 5} ${top}Q${x + lean + w / 2} ${base - h / 2} ${x + w / 2} ${base}Z`;
    path(d, linear(x - w, 0, x + w, 0, [[0, '#5d564a'], [0.55, '#8f8772'], [1, '#c2b79a']]));
    for (let i = 0; i < h / 9; i++) {
      const t = rnd(), bx = x + lean * 2 * t * t + rnd(-w / 3, w / 3);
      line(`M${bx} ${base - h * t}l${rnd(-1, 1)} ${rnd(4, 11)}`, pick(['#4d463b', '#d3c9ac']), 1.2, 0.5);
    }
  }

  function grassPatch(x0, x1, y0, y1, n, h, hue) {
    for (let i = 0; i < n; i++) {
      const x = rnd(x0, x1), y = rnd(y0, y1), l = rnd(h * 0.4, h);
      line(`M${x} ${y}q${rnd(-3, 3)} ${-l * 0.6} ${rnd(-7, 7)} ${-l}`, hsl(hue + rnd(-14, 14), rnd(35, 55), rnd(30, 62)), rnd(1, 2.4), 0.85);
    }
  }

  // tường kè xi măng có vết loang và rêu
  function wall(y, h) {
    c.fillStyle = linear(0, y, 0, y + h, [[0, '#d3cbb3'], [0.25, '#aaa48d'], [1, '#6f705b']]);
    c.fillRect(0, y, W, h);
    for (let i = 0; i < W / 4; i++) dab(rnd(0, W), rnd(y, y + h), rnd(2, 9), rnd(1, 3), 0, pick(['rgba(70,78,52,.35)', 'rgba(235,228,205,.35)', 'rgba(96,120,60,.4)']));
  }

  /* ---------- lá và hoa sen ---------- */
  function leafShape(rx, ry, wob) {
    const p = new Path2D();
    const notch = rnd(0, 6.28), phase = rnd(0, 6.28);
    for (let i = 0; i <= 48; i++) {
      const a = notch + 0.12 + (i / 48) * 6.04;
      const k = 1 + Math.sin(a * 5 + phase) * wob + Math.sin(a * 9 + phase * 2) * wob * 0.5;
      const px = Math.cos(a) * rx * k, py = Math.sin(a) * ry * k;
      if (i) p.lineTo(px, py); else p.moveTo(px, py);
    }
    p.lineTo(0, 0);
    p.closePath();
    return p;
  }

  function veins(rx, ry, cy, color) {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 6.28 + rnd(-0.1, 0.1);
      line(`M0 ${cy}Q${Math.cos(a + 0.18) * rx * 0.5} ${Math.sin(a + 0.18) * ry * 0.45 + cy * 0.5} ${Math.cos(a) * rx * 0.88} ${Math.sin(a) * ry * 0.86}`, color, Math.max(0.6, rx / 60), 0.5);
    }
  }

  // lift > 0: lá cong hình chén vươn trên mặt nước
  function lotusLeaf(x, y, r, lift) {
    const hue = rnd(92, 138), sat = rnd(28, 46), light = rnd(36, 52);
    const ry = r * (lift ? rnd(0.46, 0.6) : rnd(0.28, 0.38));
    soft(x + r * 0.08, y + ry * 0.35, r * 1.15, '14,40,30', 0.5, ry / r * 1.1);
    c.save();
    c.translate(x, y - lift);
    if (lift) line(`M${rnd(-8, 8)} ${lift}Q${rnd(-14, 14)} ${lift * 0.5} 0 ${ry * 0.2}`, '#6d8447', Math.max(2, r / 16));
    c.rotate(rnd(-0.16, 0.16));
    const shape = leafShape(r, ry, lift ? 0.05 : 0.025);
    const g = c.createRadialGradient(r * 0.2, -ry * 0.4, r * 0.05, 0, 0, r * 1.15);
    g.addColorStop(0, hsl(hue - 14, sat + 8, light + 20));
    g.addColorStop(0.55, hsl(hue, sat, light + 4));
    g.addColorStop(1, hsl(hue + 14, sat, light - 11));
    c.fillStyle = g;
    c.fill(shape);
    c.save();
    c.clip(shape);
    for (let i = 0; i < r / 3; i++) soft(rnd(-r, r), rnd(-ry, ry), rnd(r * 0.1, r * 0.3), pick(['214,232,160', '40,90,60', '170,205,190']), rnd(0.12, 0.28), 0.6);
    veins(r, ry, lift ? ry * 0.15 : 0, hsl(hue - 30, 40, 82));
    if (lift) soft(0, ry * 0.1, r * 0.6, '24,60,40', 0.45, 0.55); // lòng chén
    c.restore();
    c.strokeStyle = hsl(hue - 22, 45, 74, 0.7); // viền bắt sáng
    c.lineWidth = Math.max(0.7, r / 55);
    c.stroke(shape);
    if (lift) { // mép trước cong lên
      path(`M${-r} 0Q${-r * 0.5} ${ry * 1.5} 0 ${ry * 1.25}Q${r * 0.6} ${ry * 1.35} ${r} 0Q${r * 0.4} ${ry * 0.85} 0 ${ry * 0.8}Q${-r * 0.5} ${ry * 0.9} ${-r} 0Z`,
        linear(0, 0, 0, ry * 1.5, [[0, hsl(hue - 8, sat, light + 16)], [1, hsl(hue + 12, sat, light - 8)]]));
    }
    c.restore();
  }

  function petal(angle, len, wide, deep) {
    c.save();
    c.rotate(angle);
    const p = new Path2D(`M0 0C${-wide} ${-len * 0.22} ${-wide * 0.95} ${-len * 0.72} 0 ${-len}C${wide * 0.95} ${-len * 0.72} ${wide} ${-len * 0.22} 0 0Z`);
    const g = c.createLinearGradient(0, 0, 0, -len);
    g.addColorStop(0, '#fffaf0');
    g.addColorStop(0.45, deep ? '#f9b9cc' : '#fde3ea');
    g.addColorStop(1, deep ? '#dd5c8c' : '#f191b2');
    c.fillStyle = g;
    c.fill(p);
    c.strokeStyle = 'rgba(190,70,115,.4)';
    c.lineWidth = 0.8;
    c.stroke(p);
    for (const k of [-0.45, 0, 0.45]) line(`M0 -4Q${wide * k * 1.5} ${-len * 0.5} ${wide * k * 0.3} ${-len * 0.88}`, '#c94f7f', 0.7, 0.3);
    c.restore();
  }

  function lotus(x, y, s) {
    const stem = rnd(36, 70);
    soft(x, y + stem * s, 50 * s, '238,150,180', 0.28, 0.35); // bóng hoa trên nước
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.rotate(rnd(-0.12, 0.12));
    line(`M0 0Q${rnd(-14, 14)} ${stem / 2} ${rnd(-6, 6)} ${stem}`, '#6a8a45', 5);
    for (const a of [-1.35, 1.35]) petal(a, 46, 19, true);
    for (const a of [-0.9, -0.3, 0.3, 0.9]) petal(a + rnd(-0.08, 0.08), 60, 22, true);
    soft(0, -22, 24, '255,214,90', 0.9);
    for (let i = 0; i < 22; i++) dab(rnd(-13, 13), rnd(-31, -16), 1.6, 3, rnd(-0.6, 0.6), pick(['#f6c22e', '#ffe27a', '#d99a1e']));
    for (const a of [-1.05, -0.5, 0.5, 1.05]) petal(a, 42, 18, false);
    petal(rnd(-0.1, 0.1), 28, 20, false);
    c.restore();
  }

  function bud(x, y, s) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    line(`M0 0Q${rnd(-12, 12)} -36 2 -72`, '#647f42', 4);
    c.translate(2, -70);
    for (const a of [-0.28, 0.28, 0]) petal(a, 40, 15, true);
    c.restore();
  }

  function pod(x, y, s) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    line(`M0 0Q${rnd(-10, 10)} -30 0 -62`, '#647f42', 4);
    path('M-17 -74Q0 -86 17 -74L7 -58Q0 -54 -7 -58Z', linear(0, -82, 0, -56, [[0, '#cbd67e'], [1, '#6f8a3f']]));
    for (const [px, py] of [[-8, -75], [0, -77], [8, -75], [-3, -72], [5, -72]]) dab(px, py, 2.2, 1.6, 0, '#55682f');
    c.restore();
  }

  /* ---------- chòi mái ngói, tọa độ theo ảnh mẫu 1360x1020 ---------- */
  function post(x, top, bottom, w) {
    c.fillStyle = linear(x - w / 2, 0, x + w / 2, 0, [[0, '#2f1d14'], [0.45, '#7d5136'], [0.72, '#a77552'], [1, '#4a2e1f']]);
    c.fillRect(x - w / 2, top, w, bottom - top);
    for (let i = 0; i < w / 3; i++) {
      const gx = x - w / 2 + rnd(2, w - 2);
      line(`M${gx} ${top + rnd(0, 60)}Q${gx + rnd(-4, 4)} ${(top + bottom) / 2} ${gx + rnd(-2, 2)} ${bottom - rnd(0, 60)}`, pick(['#25150d', '#c69672']), rnd(0.7, 1.6), 0.4);
    }
    soft(x, top + 12, w * 1.2, '18,8,4', 0.6);
  }

  // từng viên ngói đất nung
  function roof(d, x0, x1, y0, y1) {
    c.save();
    c.fillStyle = '#8c3528';
    c.fill(new Path2D(d));
    c.clip(new Path2D(d));
    for (let row = 0, y = y0; y < y1; y += 13, row++) {
      for (let x = x0 - (row % 2) * 13; x < x1; x += 26) {
        const l = rnd(38, 54), h = rnd(4, 15);
        c.fillStyle = linear(x, 0, x + 26, 0, [[0, hsl(h, 55, l - 17)], [0.45, hsl(h + 6, 62, l + 7)], [1, hsl(h, 55, l - 14)]]);
        c.fill(new Path2D(`M${x} ${y}h25v${12}q-12 11 -25 0Z`));
        line(`M${x} ${y + 12}q12 11 25 0`, '#4a150f', 1.6, 0.7);
        if (rnd() > 0.86) soft(x + rnd(0, 26), y + rnd(0, 14), rnd(5, 12), pick(['70,80,40', '60,30,20', '255,200,160']), 0.35);
      }
    }
    const shade = linear(x1 * 0.1, y1, x1 * 0.6, y0, [[0, 'rgba(45,10,25,.45)'], [1, 'rgba(255,214,160,.28)']]);
    c.fillStyle = shade;
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
    c.restore();
    line(d, '#4d1a14', 3, 0.85);
  }

  function rail(x0, y0, x1, y1, posts) {
    const at = (t, up) => `${x0 + (x1 - x0) * t} ${y0 + (y1 - y0) * t - up}`;
    for (const up of [95, 68, 40, 14]) {
      line(`M${at(0, up)}L${at(1, up)}`, '#241f1e', up === 95 ? 9 : 5);
      line(`M${at(0, up + 1.6)}L${at(1, up + 1.6)}`, '#a59a90', 1.3, 0.75);
    }
    for (let i = 0; i < posts; i++) {
      const t = i / (posts - 1);
      line(`M${at(t, 0)}L${at(t, 104)}`, '#241f1e', 9);
      line(`M${at(t, 4)}L${at(t, 100)}`, '#8d837b', 1.6, 0.7);
      knob(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - 112);
    }
  }

  function knob(x, y) {
    const g = c.createRadialGradient(x - 3, y - 3, 1, x, y, 10);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, '#c9d4da');
    g.addColorStop(1, '#49545c');
    dab(x, y, 9.5, 9.5, 0, g);
  }

  function pavilion() {
    // trụ bê tông rêu phong
    const pillar = 'M78 740V930Q228 985 376 930V740Z';
    path(pillar, linear(78, 0, 376, 0, [[0, '#4c4e40'], [0.5, '#918d7c'], [0.75, '#a9a38e'], [1, '#585848']]));
    c.save();
    c.clip(new Path2D(pillar));
    for (let i = 0; i < 340; i++) dab(rnd(78, 376), rnd(740, 975), rnd(2, 10), rnd(2, 14), 0, pick(['rgba(52,66,38,.3)', 'rgba(205,196,170,.22)', 'rgba(38,42,30,.28)']));
    c.fillStyle = linear(0, 740, 0, 970, [[0, 'rgba(15,15,10,.65)'], [0.3, 'rgba(15,15,10,0)'], [0.75, 'rgba(40,60,30,0)'], [1, 'rgba(40,66,34,.75)']]);
    c.fillRect(70, 740, 320, 240);
    c.restore();
    post(32, 815, 1040, 55);

    post(192, 190, 600, 22);
    post(465, 200, 585, 20);
    line('M0 315L465 340M192 330L0 318', '#3c261a', 12);
    // sàn gạch bóng
    const floor = 'M-20 590L440 570L650 620L350 712L-20 712Z';
    path(floor, linear(0, 570, 0, 712, [[0, '#8a5a40'], [0.5, '#c98f66'], [1, '#e2ae83']]));
    c.save();
    c.clip(new Path2D(floor));
    for (let i = -4; i < 14; i++) line(`M${i * 70} 712L${i * 70 + 190} 560M-20 ${575 + i * 22}L660 ${590 + i * 22}`, '#7d4f37', 1.4, 0.45);
    for (const x of [90, 190, 305, 575]) soft(x, 655, 40, '60,30,18', 0.45, 1.8); // bóng cột in trên sàn
    soft(430, 625, 120, '255,240,214', 0.5, 0.35);
    c.restore();
    // mặt trước ốp đá
    const front = 'M232 708L350 712L650 620V672L352 778L205 775Z';
    path(front, linear(0, 620, 0, 778, [[0, '#d2b48c'], [1, '#8e6e50']]));
    c.save();
    c.clip(new Path2D(front));
    for (let y = 612; y < 790; y += 8) {
      for (let x = 200; x < 660; x += rnd(18, 46)) {
        const ry = y + (x < 350 ? 96 : (650 - x) * 0.33) - 30;
        dab(x, ry, rnd(9, 22), 3.2, x < 350 ? 0 : -0.31, hsl(rnd(22, 36), rnd(28, 45), rnd(38, 72), 0.9));
      }
    }
    c.restore();
    line('M232 708L350 712L650 620', '#f1dcbc', 3, 0.9);
    line('M205 775L352 778L650 672', '#4e3626', 3, 0.8);

    rail(-20, 600, 440, 575, 5);
    // bàn gỗ và đôn
    const woodFill = linear(140, 540, 320, 640, [[0, '#a86f45'], [1, '#4f2d1a']]);
    path('M150 600Q200 560 262 585L300 615L270 622L250 606L200 610L190 632L168 630L176 605Z', woodFill);
    soft(232, 632, 95, '40,18,8', 0.45, 0.16);
    dab(228, 558, 90, 17, 0, linear(138, 541, 318, 576, [[0, '#d39a68'], [1, '#6e4126']]));
    line('M150 556Q230 542 306 557', '#f6d0a4', 2, 0.6);
    path('M400 600q40 -12 44 0q-22 24 -2 44q-18 12 -40 0q20 -20 -2 -44Z', linear(400, 0, 446, 0, [[0, '#3f2616'], [0.55, '#9a6843'], [1, '#4a2c1a']]));

    post(575, 250, 610, 28);
    post(308, 140, 670, 38);
    rail(225, 700, 345, 705, 2);
    rail(345, 705, 637, 615, 5);
    // bánh xe pháp mạ vàng
    const gold = linear(482, 566, 562, 646, [[0, '#fff0b8'], [0.45, '#d9a83c'], [1, '#8a5f18']]);
    c.strokeStyle = gold;
    c.lineWidth = 8;
    c.beginPath();
    c.arc(522, 606, 40, 0, 6.2832);
    c.stroke();
    for (let i = 0; i < 8; i++) line(`M522 606L${522 + Math.cos(i * 0.785) * 40} ${606 + Math.sin(i * 0.785) * 40}`, '#d9a83c', 5.5);
    dab(522, 606, 10, 10, 0, gold);

    // xà, rui và bóng dưới mái
    line('M0 250L315 245L575 312', '#43291b', 23);
    line('M0 243L315 238L575 304', '#a9714c', 3, 0.7);
    const under = 'M-30 150L330 135L640 235L575 272L315 205L-30 215Z';
    path(under, linear(0, 135, 0, 260, [[0, '#1f1512'], [1, '#553a2c']]));
    for (let i = 0; i < 12; i++) line(`M${5 + i * 52} 156L${28 + i * 52} 216`, '#86604a', 4, 0.75);

    roof('M-40 108L300 92Q380 130 505 172Q600 208 668 232L650 246Q470 200 330 132L-40 134Z', -50, 680, 88, 250);
    path('M-30 74L296 62L430 118L-30 106Z', '#2e1f1b');
    roof('M-40 20L232 12Q300 50 372 84Q450 120 515 146L498 166Q380 132 290 74L-40 70Z', -50, 525, 8, 170);
    // bờ nóc và đầu đao
    for (const d of ['M232 14Q290 42 318 62', 'M318 96Q352 98 366 108', 'M505 150Q515 140 520 128', 'M655 232Q672 222 670 210', 'M-40 20L232 12']) {
      line(d, '#6e241c', 17);
      line(d, '#d9705a', 5, 0.75);
    }
    dab(338, 96, 30, 15, 0, linear(308, 82, 368, 112, [[0, '#e07a62'], [1, '#6b211b']]));

    // cầu dẫn
    path('M-20 712L232 702L225 735L-20 830Z', linear(0, 702, 60, 830, [[0, '#c3bcab'], [1, '#5f5d50']]));
    path('M-20 680L225 668L232 702L-20 745Z', linear(0, 668, 0, 745, [[0, '#d97c5e'], [1, '#9a4a36']]));
    for (let i = 0; i < 9; i++) line(`M${i * 30 - 10} 678l14 62`, '#7c3627', 1.4, 0.55);
    for (const d of ['M-10 522Q140 512 232 556', 'M-10 568Q130 560 228 598', 'M-10 615Q120 608 225 640', 'M-10 665Q110 652 225 685']) {
      line(d, '#241f1e', 8);
      line(d, '#b0a499', 1.5, 0.7);
    }
    for (const [x, y0, y1] of [[30, 512, 700], [135, 520, 678], [228, 525, 702]]) {
      line(`M${x} ${y0}V${y1}`, '#241f1e', 11);
      line(`M${x - 2} ${y0}V${y1}`, '#8d837b', 1.6, 0.7);
    }
    knob(30, 506); knob(228, 515); knob(346, 516);
  }

  /* ---------- ghép cả bức tranh ---------- */
  function paint(canvas, width) {
    W = width;
    c = canvas.getContext('2d');
    seed(2027);
    const k = Math.min(0.882, W / 780); // cỡ chòi
    const area = W / 1300;

    // trời
    c.fillStyle = linear(0, 0, 0, TOP, [[0, '#86aede'], [0.35, '#b4d3ec'], [0.65, '#dfeaf0'], [0.88, '#fdeedd']]);
    c.fillRect(0, 0, W, H);
    soft(W * 0.8, 40, 430, '255,238,196', 0.85);
    for (const [fx, y, s] of [[0.6, 250, 1.35], [0.25, 200, 1], [0.93, 190, 0.85], [0.45, 120, 0.5], [0.08, 300, 0.9]]) cloud(W * fx, y, s * Math.min(1, W / 900));

    // rặng cây xa → gần, càng xa càng nhạt xanh
    for (let x = 0; x < W + 60; x += 46) foliage(x + rnd(-15, 15), 396 + rnd(-26, 14), rnd(34, 58), 172, 24, 66, 0.8, 5);
    soft(W / 2, 425, W * 0.75, '232,240,232', 0.55, 90 / (W * 0.75));
    for (let x = 0; x < W + 60; x += 62) foliage(x + rnd(-20, 20), 430 + rnd(-18, 16), rnd(30, 60), 138, 28, 49, 0.9, 5);

    // hàng cây thân cao
    const trees = Math.round(W / 118);
    for (let i = 0; i < trees; i++) {
      const x = (i + rnd(0.15, 0.85)) * (W / trees), h = rnd(270, 450), lean = rnd(-9, 9);
      trunk(x, 462, h, rnd(8, 15), lean);
      const tx = x + lean * 2, ty = 462 - h;
      for (let j = 0; j < 6; j++) {
        const t = rnd(0.55, 1), bx = tx + rnd(-48, 48), by = 462 - h * t + rnd(-16, 16);
        line(`M${x + lean * 2 * t * t} ${462 - h * t + 26}Q${(x + bx) / 2} ${by + 20} ${bx} ${by}`, '#756d5b', 2);
        foliage(bx, by, rnd(18, 34), rnd(90, 128), 30, 43, 0.55, 4.4);
      }
      for (let j = 0; j < 4; j++) foliage(tx + rnd(-26, 26), ty + rnd(-6, 46), rnd(22, 40), rnd(94, 122), 32, 44, 0.65, 4.6);
    }
    for (let i = 0; i < 24; i++) {
      const t = i / 24;
      foliage(W * (1.02 - rnd() * 0.17), 430 - t * 240 + rnd(-24, 24), rnd(34, 62) * (1 - t * 0.35), rnd(86, 128), 34, rnd(34, 44), 0.75, 5);
    }
    for (let i = 0; i < 9 * area; i++) foliage(rnd(0, W), rnd(405, 450), rnd(26, 52), rnd(72, 112), 42, 40, 1, 5.5);
    // tàu chuối, cau cảnh
    for (const fx of [0.5, 0.66, 0.86, 0.97]) {
      const x = W * fx, y = rnd(415, 445);
      for (let j = 0; j < 8; j++) {
        const a = -3 + j * 0.42 + rnd(-0.15, 0.15), l = rnd(45, 80);
        const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l * 0.8 + 12;
        path(`M${x} ${y}Q${(x + ex) / 2} ${ey - 40} ${ex} ${ey}Q${(x + ex) / 2} ${ey - 14} ${x} ${y}Z`, linear(x, y - 30, ex, ey, [[0, hsl(100, 42, 30)], [1, hsl(rnd(70, 90), 55, 58)]]));
      }
    }

    // bậc vườn
    c.fillStyle = linear(0, 440, 0, TOP, [[0, '#9dbb66'], [1, '#6d9148']]);
    c.fillRect(0, 444, W, TOP - 444);
    grassPatch(0, W, 448, 464, Math.round(W * 0.9), 14, 85);
    const croton = (y, step, r) => {
      for (let x = rnd(0, step); x < W; x += rnd(step * 0.7, step * 1.3)) foliage(x, y, rnd(r * 0.7, r * 1.25), pick([8, 24, 44, 52, 96]), 66, rnd(40, 50), 1.1, 4);
    };
    croton(448, 74, 18);
    wall(465, 13);
    grassPatch(0, W, 478, 496, Math.round(W * 1.2), 15, 90);
    croton(486, 104, 20);
    wall(496, 11);

    // mặt nước và bóng cảnh phía sau
    c.fillStyle = linear(0, TOP, 0, H, [[0, '#a4b89a'], [0.16, '#6e8a6c'], [0.55, '#3f6256'], [1, '#233f3c']]);
    c.fillRect(0, TOP, W, H - TOP);
    const back = document.createElement('canvas');
    back.width = canvas.width;
    back.height = canvas.height;
    back.getContext('2d').drawImage(canvas, 0, 0);
    const px = canvas.width / W;
    for (let d = 0; d < H - TOP - 20; d += 5) {
      const sy = TOP - (d + 5) / 0.85;
      if (sy < 0) break;
      c.save();
      c.globalAlpha = 0.5 * (1 - d / (H - TOP));
      c.translate(Math.sin(d * 0.21) * (2 + d * 0.035) + rnd(-2, 2), TOP + 20 + d + 5);
      c.scale(1, -1);
      c.drawImage(back, 0, sy * px, back.width, (5 / 0.85) * px, 0, 0, W, 5);
      c.restore();
    }
    // bóng chòi
    const pav = document.createElement('canvas');
    pav.width = canvas.width;
    pav.height = canvas.height;
    const main = c;
    c = pav.getContext('2d');
    c.scale(px, px);
    c.translate(0, 860 - 950 * k);
    c.scale(k, k);
    pavilion();
    c = main;
    const base = 860 - 950 * k + 930 * k;
    c.save();
    c.beginPath();
    c.rect(0, TOP + 22, W, H);
    c.clip();
    c.globalAlpha = 0.3;
    c.translate(0, base * 1.75);
    c.scale(1, -0.75);
    c.drawImage(pav, 0, 0, W, H);
    c.restore();
    for (let i = 0; i < W * 0.6; i++) {
      const y = TOP + 24 + Math.pow(rnd(), 1.3) * (H - TOP - 30);
      line(`M${rnd(-20, W)} ${y}h${rnd(8, 40)}`, pick(['#d7e6dc', '#b5d3e4', '#1d3a33', '#e8c9ce']), rnd(0.8, 2.2), rnd(0.1, 0.38));
    }
    wall(TOP, 24);
    soft(W / 2, TOP + 28, W * 0.7, '16,36,28', 0.55, 22 / (W * 0.7));

    // sen: xa nhỏ, gần to
    const plants = [];
    const depth = y => 0.22 + ((y - TOP) / (H - TOP)) * 0.9;
    for (let i = 0; i < 300 * area; i++) {
      const y = TOP + 34 + Math.pow(rnd(), 0.95) * (H - TOP), x = rnd(-20, W + 20);
      const up = rnd() > 0.76 ? rnd(34, 76) * depth(y) : 0;
      plants.push([y, () => lotusLeaf(x, y, rnd(38, 66) * depth(y), up)]);
    }
    for (let i = 0; i < 44 * area; i++) {
      const y = TOP + 42 + rnd() * (H - TOP - 82), x = rnd(20, W - 20), s = depth(y) * rnd(0.75, 1.05);
      plants.push([y + 16, () => lotus(x, y - 34 * s, s)]);
    }
    for (let i = 0; i < 30 * area; i++) {
      const y = TOP + 60 + rnd() * (H - TOP - 70), x = rnd(0, W), fn = rnd() > 0.45 ? bud : pod;
      plants.push([y, () => fn(x, y, depth(y))]);
    }
    plants.sort((a, b) => a[0] - b[0]).forEach(([y, draw]) => {
      draw();
      if (rnd() > 0.93) soft(rnd(0, W), y - 20, rnd(60, 150), '226,238,230', 0.07, 0.3); // hơi sương giữa các lớp
    });

    // bờ kè bên phải
    path(`M${W - 260} ${TOP}L${W} ${TOP + 160}V${TOP + 62}L${W - 150} ${TOP}Z`, linear(W - 200, TOP, W - 120, TOP + 130, [[0, '#d3ccb4'], [1, '#716f5b']]));
    path(`M${W - 150} ${TOP}L${W} ${TOP + 62}V${TOP}Z`, '#719247');
    grassPatch(W - 130, W, TOP + 6, TOP + 58, 260, 24, 85);
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      foliage(W - 175 + t * 180 + rnd(-8, 8), TOP - 6 + t * 88, 16 + t * 20, pick([12, 44, 96, 104]), 60, rnd(38, 48), 1.1, 4);
    }

    // chòi
    c.save();
    c.translate(0, 860 - 950 * k);
    c.scale(k, k);
    soft(225, 950, 220, '12,34,24', 0.65, 0.2);
    pavilion();
    c.restore();

    // lớp tiền cảnh, hơi nhòe tạo chiều sâu
    if ('filter' in c) c.filter = 'blur(1.6px)';
    for (let i = 0; i < 6; i++) lotusLeaf(i * W / 5 + rnd(-50, 50), H + rnd(-14, 10), rnd(78, 112), 0);
    c.filter = 'none';
    lotus(W * 0.62, H - 92, 1.2);
    lotus(W * 0.93, H - 112, 1.05);
    lotus(W * 0.44, H - 55, 0.9);

    // nắng, quầng sáng và tối góc
    c.save();
    c.globalCompositeOperation = 'soft-light';
    c.fillStyle = linear(W, 0, 0, H, [[0, 'rgba(255,214,140,.85)'], [0.5, 'rgba(255,230,200,.2)'], [1, 'rgba(40,60,110,.45)']]);
    c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'screen';
    for (let i = 0; i < 5; i++) {
      const x = W * (0.86 - i * 0.13);
      path(`M${x} -20L${x + rnd(30, 70)} -20L${x - 300} ${H}L${x - 420} ${H}Z`, linear(0, 0, 0, H, [[0, 'rgba(255,236,190,.17)'], [0.75, 'rgba(255,236,190,0)']]));
    }
    c.restore();
    const vignette = c.createRadialGradient(W / 2, H * 0.48, H * 0.4, W / 2, H * 0.48, Math.max(W, H) * 0.72);
    vignette.addColorStop(0, 'rgba(30,40,50,0)');
    vignette.addColorStop(1, 'rgba(30,34,44,.34)');
    c.fillStyle = vignette;
    c.fillRect(0, 0, W, H);
  }

  /* ---------- dùng chung cho các màn khác ---------- */
  function grade(w, h, strength = 1) {
    c.save();
    c.globalCompositeOperation = 'soft-light';
    c.fillStyle = linear(w, 0, 0, h, [[0, `rgba(255,214,140,${0.8 * strength})`], [0.5, 'rgba(255,230,200,.15)'], [1, `rgba(40,60,110,${0.4 * strength})`]]);
    c.fillRect(0, 0, w, h);
    c.restore();
    const v = c.createRadialGradient(w / 2, h * 0.48, h * 0.4, w / 2, h * 0.48, Math.max(w, h) * 0.75);
    v.addColorStop(0, 'rgba(30,40,50,0)');
    v.addColorStop(1, `rgba(30,34,44,${0.26 * strength})`);
    c.fillStyle = v;
    c.fillRect(0, 0, w, h);
  }
  const fillSky = (w, h, stops) => { c.fillStyle = linear(0, 0, 0, h, stops); c.fillRect(0, 0, w, h); };
  const haze = (x, y, rx, ry, color, alpha) => soft(x, y, rx, color, alpha, ry / rx);
  const strokes = (n, x0, x1, y0, y1, len, colors, alpha = 0.4) => {
    for (let i = 0; i < n; i++) line(`M${rnd(x0, x1)} ${rnd(y0, y1)}h${rnd(len * 0.3, len)}`, pick(colors), rnd(0.8, 2.4), rnd(alpha * 0.3, alpha));
  };

  // hoa năm cánh chuyển màu
  function blossom(x, y, r, inner, outer, heart = '#f4bd2f') {
    c.save();
    c.translate(x, y);
    c.rotate(rnd(0, 6.28));
    for (let i = 0; i < 5; i++) {
      const g = c.createLinearGradient(0, 0, 0, -r);
      g.addColorStop(0, inner);
      g.addColorStop(1, outer);
      dab(0, -r * 0.55, r * 0.42, r * 0.56, 0, g);
      c.rotate(6.2832 / 5);
    }
    for (let i = 0; i < 6; i++) dab(rnd(-r, r) * 0.22, rnd(-r, r) * 0.22, r * 0.09, r * 0.09, 0, heart);
    c.restore();
  }

  function branch(d, w) {
    line(d, '#4a2c1c', w);
    c.save();
    c.translate(-w * 0.18, -w * 0.1);
    line(d, '#9a6a48', w * 0.3, 0.8);
    c.restore();
  }

  // mặt nước soi bóng phần tranh phía trên đường y
  function reflect(canvas, w, y, h, squash, alpha) {
    const back = document.createElement('canvas');
    back.width = canvas.width;
    back.height = canvas.height;
    back.getContext('2d').drawImage(canvas, 0, 0);
    const px = canvas.width / w;
    for (let d = 0; d < h - y; d += 4) {
      const sy = y - (d + 4) / squash;
      if (sy < 0) break;
      c.save();
      c.globalAlpha = alpha * (1 - d / (h - y));
      c.translate(Math.sin(d * 0.23) * (1.5 + d * 0.04) + rnd(-2, 2), y + d + 4);
      c.scale(1, -1);
      c.drawImage(back, 0, sy * px, back.width, (4 / squash) * px, 0, 0, w, 4);
      c.restore();
    }
  }

  /* ---------- màn 1: bình minh Sài Gòn ---------- */
  const GROUND = 650;

  function saigonSky(canvas, w) {
    const k = Math.min(1, w / 760);
    fillSky(w, H, [[0, '#5c93d6'], [0.34, '#9cc6ea'], [0.55, '#e6e6e4'], [0.68, '#ffdcae'], [0.76, '#f9b98a']]);
    for (const [fx, y, s] of [[0.06, 470, 1.5], [0.93, 450, 1.7], [0.48, 560, 1.1], [0.62, 250, 0.75], [0.16, 220, 0.55], [0.38, 340, 0.4]]) cloud(w * fx, y, s * k);
    for (let i = 0; i < 14; i++) haze(rnd(0, w), rnd(380, 600), rnd(90, 220), rnd(8, 20), '255,214,180', 0.35);
  }

  function house(x, w, h) {
    const top = GROUND - h;
    const hue = pick([32, 18, 150, 44, 205]);
    c.fillStyle = linear(x, 0, x + w, 0, [[0, hsl(hue, 34, 58)], [0.35, hsl(hue, 42, 80)], [1, hsl(hue, 40, 72)]]);
    c.fillRect(x, top, w, h);
    c.fillStyle = linear(0, top, 0, GROUND, [[0, 'rgba(255,236,200,.35)'], [1, 'rgba(60,50,80,.35)']]);
    c.fillRect(x, top, w, h);
    const roofHue = pick([10, 16, 190]);
    path(`M${x - 6} ${top}L${x + 9} ${top - 18}H${x + w - 9}L${x + w + 6} ${top}Z`, linear(0, top - 18, 0, top, [[0, hsl(roofHue, 50, 58)], [1, hsl(roofHue, 52, 34)]]));
    for (let rx = x; rx < x + w; rx += 6) line(`M${rx} ${top - 16}l-3 15`, hsl(roofHue, 50, 28), 1, 0.45);
    for (let y = top + 12; y < GROUND - 20; y += 21) {
      for (let wx = x + 9; wx < x + w - 13; wx += 17) {
        const lit = rnd() > 0.65;
        c.fillStyle = linear(0, y, 0, y + 12, lit ? [[0, '#fff3c0'], [1, '#f1b95a']] : [[0, '#a9c6d8'], [1, '#45617c']]);
        c.fillRect(wx, y, 8, 12);
        line(`M${wx - 1} ${y + 13}h10`, '#f7ecd6', 2, 0.8);
      }
    }
    line(`M${x} ${top}V${GROUND}`, '#5b4a48', 1, 0.5);
  }

  function bitexco(x, k) {
    c.save();
    c.translate(x, GROUND);
    c.scale(k, k);
    const body = 'M-46 0C-58 -130 -58 -270 -24 -375L14 -430C46 -340 58 -180 46 0Z';
    path(body, linear(-55, 0, 55, 0, [[0, '#2f5675'], [0.35, '#6ea6c6'], [0.55, '#c4e2ea'], [0.68, '#79aec8'], [1, '#3b6787']]));
    c.save();
    c.clip(new Path2D(body));
    c.fillStyle = linear(0, -430, 0, 0, [[0, 'rgba(255,214,170,.55)'], [0.6, 'rgba(255,214,170,0)'], [1, 'rgba(25,45,70,.45)']]);
    c.fillRect(-70, -440, 140, 440);
    for (let y = -12; y > -430; y -= 11) line(`M-62 ${y}Q0 ${y + 7} 62 ${y}`, '#1f4460', 1.1, 0.45);
    for (let fx = -40; fx <= 40; fx += 10) line(`M${fx} 0Q${fx - 10} -230 ${fx * 0.3 + 6} -420`, '#e4f4f7', 0.8, 0.3);
    for (let i = 0; i < 90; i++) { c.fillStyle = pick(['rgba(255,240,190,.75)', 'rgba(210,240,250,.5)']); c.fillRect(rnd(-48, 44), rnd(-390, -10), 4, 5); }
    c.restore();
    line(body, '#27425c', 1.4, 0.7);
    path('M44 -268L94 -287L48 -302Z', linear(44, -302, 94, -268, [[0, '#7fa9c2'], [1, '#27425c']]));
    dab(82, -291, 45, 10, 0, linear(40, -300, 120, -282, [[0, '#ffffff'], [1, '#9fb3bd']]));
    line('M38 -287Q82 -276 126 -288', '#3a566c', 3);
    c.restore();
  }

  function landmark(x, k) {
    c.save();
    c.translate(x, GROUND);
    c.scale(k, k);
    [230, 300, 375, 450, 405, 330, 260].forEach((h, i) => {
      const bx = -70 + i * 20;
      c.fillStyle = linear(bx, 0, bx + 19, 0, [[0, '#3f627e'], [0.45, i % 2 ? '#b6d6e0' : '#8fb9cc'], [1, '#527791']]);
      c.fillRect(bx, -h, 19, h);
      c.fillStyle = linear(0, -h, 0, 0, [[0, 'rgba(255,212,168,.6)'], [0.5, 'rgba(255,212,168,0)'], [1, 'rgba(20,40,66,.5)']]);
      c.fillRect(bx, -h, 19, h);
      for (let y = -10; y > -h; y -= 9) line(`M${bx} ${y}h19`, '#23455f', 0.9, 0.45);
      line(`M${bx + 6} ${-h}V0M${bx + 13} ${-h}V0`, '#e6f4f8', 0.7, 0.35);
      c.fillStyle = '#ffe9b0';
      c.fillRect(bx + 2, -h, 15, 4);
    });
    path('M-7 -450L0 -540L7 -450Z', linear(-7, 0, 7, 0, [[0, '#4a6d88'], [0.5, '#d5eaf0'], [1, '#4a6d88']]));
    soft(0, -540, 16, '255,250,220', 0.95);
    c.restore();
  }

  function saigonFront(canvas, w) {
    const k = Math.min(1, w / 760);
    for (let x = 0; x < w + 60; x += 48) foliage(x + rnd(-15, 15), GROUND - 78 + rnd(-22, 16), rnd(34, 56), 174, 24, 64, 0.8, 5);
    haze(w / 2, GROUND - 50, w * 0.75, 45, '255,226,196', 0.6);
    for (let x = -10; x < w;) { const bw = rnd(40, 82); house(x, bw, rnd(45, 130)); x += bw + rnd(3, 14); }
    bitexco(w * 0.29, k);
    landmark(w * 0.73, k);
    for (let x = 0; x < w + 50; x += 70) foliage(x + rnd(-24, 24), GROUND - 8, rnd(24, 44), rnd(92, 130), 38, 42, 1, 4.6);

    // sông Sài Gòn: xanh ánh hồng bình minh
    c.fillStyle = linear(0, GROUND, 0, H, [[0, '#e9b99a'], [0.18, '#8fb4bd'], [1, '#2c5675']]);
    c.fillRect(0, GROUND, w, H - GROUND);
    const px = canvas.width / w;
    const back = document.createElement('canvas');
    back.width = canvas.width;
    back.height = canvas.height;
    back.getContext('2d').drawImage(canvas, 0, 0);
    for (let d = 0; d < H - GROUND; d += 4) {
      const sy = GROUND - (d + 4) / 0.55;
      c.save();
      c.globalAlpha = 0.55 * (1 - d / (H - GROUND));
      c.translate(Math.sin(d * 0.3) * (1.5 + d * 0.05), GROUND + d + 4);
      c.scale(1, -1);
      c.drawImage(back, 0, sy * px, back.width, (4 / 0.55) * px, 0, 0, w, 4);
      c.restore();
    }
    strokes(w * 0.5, -20, w, GROUND + 6, H - 10, 34, ['#fff2cf', '#ffd0a8', '#cfe6ee', '#1d4260'], 0.55);
    for (let i = 0; i < 90; i++) dab(w * 0.52 + rnd(-70, 70) * k, GROUND + rnd(8, 150), rnd(3, 16), 1.4, 0, 'rgba(255,226,150,.65)');
    haze(w / 2, GROUND + 4, w * 0.6, 9, '255,240,220', 0.65);

    // hai bờ cỏ hoa phía trước
    const bankFill = linear(0, H - 150, 0, H, [[0, '#93bb58'], [1, '#3f6d3a']]);
    path(`M0 ${H - 125}Q${w * 0.14} ${H - 150} ${w * 0.35} ${H}H0Z`, bankFill);
    path(`M${w} ${H - 135}Q${w * 0.84} ${H - 145} ${w * 0.65} ${H}H${w}Z`, bankFill);
    for (const [x0, x1] of [[0, w * 0.24], [w * 0.76, w]]) {
      grassPatch(x0, x1, H - 100, H + 10, Math.round((x1 - x0) * 1.4), 30, 88);
      for (let i = 0; i < (x1 - x0) / 9; i++) {
        const y = rnd(H - 90, H);
        blossom(rnd(x0, x1), y, rnd(4, 9), '#fffaf0', pick(['#ffffff', '#ffb8cc', '#ffe06e']));
      }
    }
    // cây lớn bên trái
    c.save();
    c.translate(w * 0.02, H - 85);
    c.scale(k, k);
    branch('M0 0C8 -70 -8 -130 6 -190', 30);
    branch('M4 -110C40 -150 60 -160 78 -190M0 -140C-40 -170 -50 -190 -62 -215', 14);
    for (const [fx, fy, r] of [[-70, -215, 70], [72, -200, 66], [6, -268, 88], [20, -205, 60], [-20, -250, 60]]) foliage(fx, fy, r, rnd(96, 122), 40, 38, 0.9, 7);
    c.restore();

    // thuyền gỗ
    c.save();
    c.translate(w * 0.52, 742);
    haze(0, 34, 110, 18, '20,40,56', 0.6);
    path('M-92 0Q0 16 92 -8Q70 30 30 32H-46Q-72 26 -92 0Z', linear(0, -8, 0, 32, [[0, '#b77a4a'], [1, '#4d2a18']]));
    line('M-86 5Q0 20 86 -2', '#f0bd86', 2, 0.8);
    path('M-42 5Q-42 -36 -4 -36T36 3Z', linear(-42, -36, 36, 5, [[0, '#f3dc9c'], [1, '#a9844a']]));
    for (let x = -34; x < 32; x += 11) line(`M${x} 5Q${x + 4} -20 ${x * 0.4 - 4} -34`, '#8a6a38', 1.2, 0.6);
    line('M52 2V-52', '#5a3a24', 4);
    path('M54 -52Q72 -50 86 -40Q68 -36 54 -30Z', linear(54, -52, 86, -30, [[0, '#f2604c'], [1, '#a8281f']]));
    c.restore();
    grade(w, H, 0.7);
  }

  /* ---------- màn 3: nền vườn nắng vàng cho album ---------- */
  function album(canvas, w) {
    fillSky(w, H, [[0, '#fbe9bd'], [0.45, '#fdf4da'], [1, '#e9d39b']]);
    soft(w * 0.5, 300, Math.max(w, H) * 0.55, '255,252,234', 0.9);
    for (let i = 0; i < 60; i++) {
      const x = rnd(0, w), edge = Math.abs(x / w - 0.5) * 2;
      soft(x, rnd(520, 900), rnd(50, 130), pick(['150,176,90', '196,190,96', '122,160,100']), 0.14 + edge * 0.22);
    }
    for (let x = 0; x < w + 60; x += 54) foliage(x + rnd(-18, 18), H + 6, rnd(44, 96), rnd(78, 116), 42, 47, 0.7, 7);
    for (let i = 0; i < 46; i++) soft(rnd(0, w), rnd(0, H), rnd(10, 46), pick(['255,255,240', '255,224,130']), rnd(0.18, 0.45));
    // cành mai hai góc trên
    for (const dir of [1, -1]) {
      c.save();
      c.translate(dir > 0 ? 0 : w, 0);
      c.scale(dir * Math.min(1, w / 900 + 0.25), Math.min(1, w / 900 + 0.25));
      branch('M-10 70C70 80 130 40 230 66M60 72C90 120 120 140 170 150M130 55C160 20 190 14 215 8', 11);
      for (const [x, y] of [[40, 62], [110, 60], [165, 148], [200, 62], [232, 68], [214, 10], [100, 128], [20, 100]]) {
        for (let i = 0; i < 8; i++) blossom(x + rnd(-28, 28), y + rnd(-24, 24), rnd(7, 16), '#fff3a8', pick(['#ffd23f', '#ffc21f']), '#d9771a');
        dab(x + rnd(-30, 30), y + rnd(-26, 26), 7, 11, rnd(0, 3), '#8cae46');
      }
      c.restore();
    }
    grade(w, H, 0.4);
  }

  /* ---------- màn 4: đêm giao thừa bên đầm sen ---------- */
  // mây vẽ tay: thân tím mềm, mép trên hắt hồng
  function nightCloud(x, y, s) {
    for (let i = 0; i < 16; i++) haze(x + rnd(-150, 150) * s, y + rnd(-8, 26) * s, rnd(44, 90) * s, rnd(20, 36) * s, '76,70,150', 0.34);
    for (let i = 0; i < 34; i++) {
      const dx = rnd(-130, 130), hump = Math.max(0, 1 - Math.abs(dx) / 140), r = rnd(16, 40) * s;
      const cx = x + dx * s, cy = y - rnd(0, 62 * hump) * s;
      soft(cx, cy - r * 0.18, r, '214,150,200', 0.2, 0.8);
      soft(cx, cy + r * 0.12, r, '82,74,152', 0.42, 0.75);
    }
  }

  function night(canvas, w) {
    fillSky(w, H, [[0, '#101a52'], [0.3, '#263077'], [0.54, '#4d4291'], [0.69, '#8a5a9e'], [0.77, '#d8899a'], [1, '#241f52']]);
    for (let i = 0; i < 36; i++) haze(rnd(0, w), rnd(30, 560), rnd(110, 300), rnd(24, 70), pick(['86,96,196', '150,96,190', '64,130,188']), rnd(0.07, 0.15));
    for (let i = 0; i < w * 0.22; i++) {
      const r = rnd(0.6, 1.9);
      dab(rnd(0, w), Math.pow(rnd(), 1.5) * 560, r, r, 0, `rgba(255,240,214,${rnd(0.3, 0.9).toFixed(2)})`);
    }
    // trăng lưỡi liềm
    const tall = w < 700; // màn dọc: đẩy trăng lên góc để khỏi đè chữ
    const mx = w * 0.9, my = tall ? 40 : 112;
    soft(mx, my, 130, '255,226,190', 0.28);
    c.save();
    if (tall) { c.translate(mx, my); c.scale(0.6, 0.6); c.translate(-mx, -my); }
    path(`M${mx + 8} ${my - 44}C${mx - 44} ${my - 46} ${mx - 54} ${my + 34} ${mx + 4} ${my + 44}C${mx + 26} ${my + 46} ${mx + 42} ${my + 34} ${mx + 46} ${my + 22}C${mx + 2} ${my + 36} ${mx - 20} ${my - 14} ${mx + 8} ${my - 44}Z`,
      linear(mx - 40, my - 40, mx + 30, my + 40, [[0, '#fff6d8'], [1, '#f4c98c']]));
    c.restore();
    const k = Math.max(0.55, Math.min(1.15, w / 1300));
    for (const [fx, y, s] of [[0.08, 250, 1.2], [0.86, 330, 1.35], [0.33, 520, 1.1], [0.66, 545, 0.9], [0.02, 590, 0.9], [0.98, 585, 0.8]]) nightCloud(w * fx, y, s * k);
  }

  // vẽ lên một canvas phụ rồi nhuộm màu đêm, sau đó dán vào tranh chính
  function tinted(tint, draw) {
    const main = c;
    const layerCanvas = document.createElement('canvas');
    layerCanvas.width = main.canvas.width;
    layerCanvas.height = main.canvas.height;
    c = layerCanvas.getContext('2d');
    c.setTransform(main.getTransform());
    draw();
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = tint;
    c.fillRect(0, 0, W, H);
    c = main;
    main.save();
    main.setTransform(1, 0, 0, 1, 0, 0);
    main.drawImage(layerCanvas, 0, 0);
    main.restore();
  }

  function warmWindow(x, y, ww, hh) {
    soft(x + ww / 2, y + hh / 2, ww * 1.8, '255,186,100', 0.38);
    path(`M${x} ${y + hh}V${y + ww / 2}Q${x + ww / 2} ${y - ww * 0.3} ${x + ww} ${y + ww / 2}V${y + hh}Z`, linear(0, y, 0, y + hh, [[0, '#fff0bc'], [1, '#f7a452']]));
    line(`M${x + ww / 2} ${y + 1}V${y + hh}`, '#8a4a2c', 1);
  }

  // ô cửa sổ sáng đèn theo lưới, thưa ngẫu nhiên
  function litGrid(x0, y0, x1, y1, dx, dy, ww, hh, share = 0.45) {
    for (let y = y0; y < y1 - hh; y += dy) {
      for (let x = x0; x < x1 - ww; x += dx) {
        if (rnd() > share) continue;
        c.fillStyle = pick(['#ffe6a6', '#ffd27a', '#fff3cf', '#bfe4ff']);
        c.globalAlpha = rnd(0.55, 0.95);
        c.fillRect(x, y, ww, hh);
      }
    }
    c.globalAlpha = 1;
  }

  // dãy cao ốc phía xa: xanh mờ trong sương đêm
  function farTowers(w, hz) {
    for (let x = -20; x < w;) {
      const bw = rnd(30, 70), h = rnd(80, 200), top = hz - h;
      const body = `M${x} ${hz}V${top + 6}Q${x + bw / 2} ${top - rnd(0, 10)} ${x + bw} ${top + 6}V${hz}Z`;
      path(body, linear(0, top, 0, hz, [[0, pick(['#5a63ad', '#6a66a8', '#4f70ac'])], [1, '#8d6f9e']]));
      litGrid(x + 5, top + 14, x + bw - 3, hz - 20, 9, 12, 3.5, 5, 0.3);
      x += bw + rnd(-4, 22);
    }
  }

  // Bitexco: búp sen kính, sân đỗ trực thăng chìa ra
  function nightBitexco(x, hz, k) {
    c.save();
    c.translate(x, hz);
    c.scale(k, k);
    soft(0, -230, 190, '120,170,255', 0.2, 1.4);
    const body = 'M-52 0C-66 -150 -64 -300 -22 -420Q-4 -468 22 -492C52 -396 66 -210 52 0Z';
    path(body, linear(-60, 0, 60, 0, [[0, '#1f2f6e'], [0.3, '#3f6aab'], [0.52, '#8fc4e0'], [0.66, '#4d7fba'], [1, '#24346f']]));
    c.save();
    c.clip(new Path2D(body));
    for (let y = -14; y > -495; y -= 13) line(`M-70 ${y}Q0 ${y + 9} 70 ${y}`, '#16245a', 1.6, 0.55);
    litGrid(-60, -440, 60, -10, 10, 13, 5.5, 5, 0.42);
    for (const o of [-34, -8, 20, 40]) line(`M${o} 0Q${o - 12} -260 ${o * 0.2 + 12} -480`, '#cfe9ff', 1.1, 0.4);
    c.restore();
    line(body, '#d9eaff', 2, 0.65);
    path('M48 -300Q80 -318 108 -322L108 -312Q82 -300 52 -280Z', '#3a5796');
    dab(92, -322, 52, 11, 0, linear(40, -333, 144, -311, [[0, '#eef5ff'], [1, '#8ea6d8']]));
    line('M44 -317Q92 -307 142 -320', '#2a3a74', 3);
    for (let i = 0; i < 9; i++) soft(48 + i * 11, -314 + Math.sin(i / 8 * 3.14) * 6, 5, '255,214,140', 0.95);
    soft(22, -494, 14, '255,120,120', 0.95);
    c.restore();
  }

  // Landmark 81: bó tre nhiều tầng giật cấp
  function nightLandmark(x, hz, k) {
    c.save();
    c.translate(x, hz);
    c.scale(k, k);
    soft(0, -260, 200, '170,140,255', 0.2, 1.5);
    [250, 330, 410, 490, 445, 360, 280].forEach((h, i) => {
      const bx = -73 + i * 21;
      path(`M${bx} 0V${-h + 8}L${bx + 10} ${-h - 4}L${bx + 20} ${-h + 8}V0Z`, linear(bx, 0, bx + 20, 0, [[0, '#26366f'], [0.5, i % 2 ? '#7fb2d8' : '#5a86bd'], [1, '#2c3d7a']]));
      for (let y = -12; y > -h; y -= 12) line(`M${bx} ${y}h20`, '#16245a', 1.2, 0.5);
      litGrid(bx + 3, -h + 12, bx + 19, -12, 8, 12, 4, 5, 0.4);
      line(`M${bx + 1} ${-h + 8}L${bx + 10} ${-h - 4}L${bx + 19} ${-h + 8}`, '#ffe2a0', 2.4, 0.95);
    });
    path('M-7 -492L0 -600L7 -492Z', linear(-7, 0, 7, 0, [[0, '#6a86bd'], [0.5, '#eef6ff'], [1, '#6a86bd']]));
    soft(0, -600, 18, '255,250,225', 0.95);
    c.restore();
  }

  // Trụ sở UBND: tường vàng, mái ngói đỏ, tháp đồng hồ và cờ
  function cityHall(x, hz, k) {
    const wall = linear(0, -130, 0, 0, [[0, '#f9dc96'], [1, '#d99a5c']]);
    const roof = linear(0, -170, 0, -90, [[0, '#d8634a'], [1, '#86303f']]);
    const trim = '#fff1c6';
    const arches = (x0, x1, y, step, ww, hh) => { for (let ax = x0; ax <= x1; ax += step) warmWindow(ax - ww / 2, y, ww, hh); };
    c.save();
    c.translate(x, hz);
    c.scale(k, k);
    soft(0, -80, 230, '255,190,110', 0.42, 0.6);
    for (const side of [-1, 1]) { // hai cánh và hai chái mái cao
      const wing = side * 140;
      path(`M${wing - 74} 0V-76H${wing + 74}V0Z`, wall);
      path(`M${wing - 80} -74L${wing - 66} -98H${wing + 66}L${wing + 80} -74Z`, roof);
      arches(wing - 52, wing + 52, -66, 26, 11, 22);
      arches(wing - 52, wing + 52, -32, 26, 11, 26);
      line(`M${wing - 76} -76h152M${wing - 76} -38h152`, trim, 3);
      const end = side * 84;
      path(`M${end - 24} 0V-106H${end + 24}V0Z`, wall);
      path(`M${end - 30} -104Q${end - 18} -124 ${end - 13} -150H${end + 13}Q${end + 18} -124 ${end + 30} -104Z`, roof);
      arches(end, end, -94, 20, 14, 24);
      arches(end - 10, end + 10, -54, 20, 10, 22);
      line(`M${end} -150v-12M${end - 28} -106h56`, trim, 3);
    }
    path('M-62 0V-118H62V0Z', wall);
    path('M-68 -116L0 -146L68 -116Z', trim);
    path('M-56 -119L0 -139L56 -119Z', '#d9a05e');
    arches(-40, 40, -104, 20, 11, 28);
    arches(-40, 40, -64, 20, 11, 26);
    path('M-14 0V-26Q0 -44 14 -26V0Z', '#6e3a34');
    line('M-64 -118h128M-64 -70h128M-64 -32h128', trim, 3);
    // tháp đồng hồ
    path('M-20 -138V-200H20V-138Z', wall);
    path('M-15 -198V-232H15V-198Z', wall);
    path('M-19 -230Q-10 -246 0 -266Q10 -246 19 -230Z', roof);
    line('M-24 -200h48M-19 -230h38', trim, 3.5);
    dab(0, -176, 13, 13, 0, '#fff8de');
    line('M0 -176v-9M0 -176l7 4', '#6a3a30', 1.8);
    arches(0, 0, -224, 20, 10, 22);
    line('M0 -264v-42', '#f3dfb8', 2);
    path('M1 -306Q17 -311 33 -304V-284Q17 -291 1 -286Z', '#e02f2f');
    path('M16 -303l2.2 5h5l-4 3.4l1.6 5.4l-4.8 -3.2l-4.8 3.2l1.6 -5.4l-4 -3.4h5z', '#ffd83a');
    c.restore();
  }

  // bờ sông: kè đá, lan can và đèn đường
  function quay(w, hz) {
    c.fillStyle = linear(0, hz - 14, 0, hz, [[0, '#7a6594'], [1, '#3a2d62']]);
    c.fillRect(0, hz - 12, w, 12);
    line(`M0 ${hz - 12}H${w}`, '#f3c7b0', 2, 0.7);
    for (let x = 18; x < w; x += 62) {
      line(`M${x} ${hz - 12}v-20`, '#2c1f4a', 2.6);
      soft(x, hz - 35, 16, '255,200,120', 0.75);
      dab(x, hz - 35, 3.4, 4.2, 0, '#fff0c0');
    }
  }

  function nightCity(w, hz) {
    const k = Math.max(0.58, Math.min(1, w / 1450));
    haze(w / 2, hz - 60, w * 0.75, 110, '214,128,170', 0.4);
    farTowers(w, hz);
    haze(w / 2, hz - 30, w * 0.75, 46, '226,146,168', 0.5);
    nightBitexco(w * (w < 700 ? 0.17 : 0.255), hz, k * 0.86);
    nightLandmark(w * 0.85, hz, k * 0.76);
    cityHall(w * (w < 700 ? 0.5 : 0.62), hz - 8, k);
    // hàng cây xanh bo tròn, được đèn phố hắt sáng
    for (let x = -10; x < w + 40; x += 46) {
      const tx = x + rnd(-14, 14), r = rnd(17, 30) * Math.max(0.75, k);
      foliage(tx, hz - 14 - r * 0.5, r, rnd(150, 185), 38, 30, 1.2, 4.4);
      soft(tx + r * 0.2, hz - 16, r * 0.8, '255,196,110', 0.2, 0.6);
    }
    quay(w, hz);
    haze(w / 2, hz, w * 0.75, 12, '255,170,130', 0.4);
  }

  // sen tiền cảnh dưới ánh đêm
  function nightPond(w, hz) {
    const k = Math.max(0.62, Math.min(1, w / 900));
    const spots = [];
    for (const [x0, x1, n] of [[-30, w * 0.28, 22], [w * 0.72, w + 30, 22], [w * 0.28, w * 0.72, 6]]) {
      for (let i = 0; i < n * Math.max(0.5, w / 1500); i++) {
        const middle = x0 > 0 && x1 < w;
        const y = rnd(middle ? H - 34 : hz + 80, H + 16);
        spots.push([rnd(x0, x1), y, (28 + (y - hz) * 0.24) * k]);
      }
    }
    spots.sort((a, b) => a[1] - b[1]);
    tinted('rgba(30,24,92,.46)', () => {
      for (const [x, y, r] of spots) lotusLeaf(x, y, r * rnd(0.85, 1.2), rnd() > 0.8 ? r * 0.55 : 0);
    });
    const flowers = [[0.235, H - 92, 0.9], [0.31, H - 42, 0.62], [0.69, H - 55, 0.72], [0.8, H - 112, 0.88], [0.93, H - 70, 1.08]];
    for (const [fx, y, s] of flowers) soft(w * fx, y - 22 * s * k, 78 * s * k, '255,150,190', 0.34);
    tinted('rgba(64,30,112,.16)', () => {
      for (const [fx, y, s] of flowers) lotus(w * fx, y, s * k);
      bud(w * 0.86, H - 22, k);
      bud(w * 0.19, H - 16, k * 0.85);
    });
  }

  /* ---------- đưa tranh lên trang ---------- */
  // vẽ một lớp tranh cao `height` đơn vị, rộng theo tỉ lệ khung chứa
  function layer(host, height, width, draw, seedValue = 2027, shown = host) {
    const canvas = document.createElement('canvas');
    const scale = Math.min(2, window.devicePixelRatio || 1) * Math.max(1, shown.offsetHeight) / height;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    canvas.className = 'painting';
    canvas.setAttribute('aria-hidden', 'true');
    c = canvas.getContext('2d');
    c.scale(canvas.width / width, canvas.height / height);
    W = width;
    seed(seedValue);
    draw(canvas, width);
    return canvas;
  }
  const widthFor = host => Math.round(H * (host.offsetWidth || innerWidth) / (host.offsetHeight || innerHeight));
  const birds = w => `<svg class="birds" viewBox="0 0 ${w} 900" preserveAspectRatio="none" aria-hidden="true">${[0, 1, 2, 3, 4].map(i =>
    `<path style="animation-delay:-${i * 0.6}s" d="M${w * 0.4 + i * 34} ${250 + (i % 3) * 22}q8 -9 15 0q7 -9 15 0" fill="none" stroke="#4a3f52" stroke-width="2.5" stroke-linecap="round"/>`).join('')}</svg>`;

  let morning = null;
  window.PAINT = {
    saigon(host) {
      // có ảnh media/saigon.jpg thì dùng ảnh, khỏi vẽ
      if (morning) { host.replaceChildren(morning); return; }
      const w = widthFor(host);
      const sun = document.createElement('div');
      sun.className = 'sun';
      const back = layer(host, H, w, saigonSky, 11);
      const front = layer(host, H, w, saigonFront, 12);
      host.replaceChildren(back, sun, front);
      host.insertAdjacentHTML('beforeend', birds(w));
    },
    dongthap(host) {
      const w = widthFor(host);
      host.replaceChildren(layer(host, H, w, (canvas, width) => {
        if (!custom) { paint(canvas, width); return; }
        const cover = Math.max(width / custom.width, H / custom.height);
        const fit = Math.min(width / custom.width, H / custom.height);
        const put = (ctx, img, f, w = width, h = H) => ctx.drawImage(img, (w - custom.width * f) / 2, h - custom.height * f, custom.width * f, custom.height * f);
        // màn dọc (điện thoại) hoặc ảnh gần cùng tỉ lệ khung thì phủ kín
        if (width / custom.width < H / custom.height * 1.25) { put(c, custom, cover); return; }
        // lệch tỉ lệ nhiều thì hiện trọn ảnh, hai bên lót bản nhoè của chính ảnh (khỏi phóng to)
        const small = document.createElement('canvas');
        small.width = 48;
        small.height = Math.round(48 * H / width);
        put(small.getContext('2d'), custom, cover * 48 / width, small.width, small.height);
        c.imageSmoothingQuality = 'high';
        c.drawImage(small, -20, -20, width + 40, H + 40);
        const soft = document.createElement('canvas');
        soft.width = custom.width;
        soft.height = custom.height;
        const g = soft.getContext('2d');
        g.drawImage(custom, 0, 0);
        const edge = g.createLinearGradient(0, 0, soft.width, 0);
        [[0, 0], [0.08, 1], [0.92, 1], [1, 0]].forEach(([at, alpha]) => edge.addColorStop(at, `rgba(0,0,0,${alpha})`));
        g.globalCompositeOperation = 'destination-in';
        g.fillStyle = edge;
        g.fillRect(0, 0, soft.width, soft.height);
        put(c, soft, fit);
      }));
    },
    album: host => host.replaceChildren(layer(host, H, widthFor(host), album, 31)),
    night: host => host.replaceChildren(layer(host, H, widthFor(host), night, 41)),
    // phố đêm và đầm sen tiền cảnh: vẽ vào canvas của màn 4 (hệ cao 900 đơn vị)
    nightCity(ctx, w, hz) { c = ctx; W = w; seed(57); nightCity(w, hz); },
    nightPond(ctx, w, hz) { c = ctx; W = w; seed(83); nightPond(w, hz); },
  };

  // ảnh vẽ sẵn (nếu có) được ưu tiên
  const photo = new Image();
  photo.alt = '';
  photo.className = 'painting';
  photo.onload = () => {
    morning = photo;
    const host = document.querySelector('#s-saigon.active .art');
    if (host) window.PAINT.saigon(host);
  };
  photo.src = 'media/saigon.jpg';
  const img = new Image();
  img.onload = () => {
    custom = img;
    const host = document.querySelector('#s-dongthap.active .art');
    if (host) window.PAINT.dongthap(host);
  };
  img.src = 'media/dongthap.jpg';
})();
