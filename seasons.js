// Màn 2: bốn mùa vẽ bằng SVG, cùng một lối tranh hoạt hình vẽ tay
// Mỗi cảnh là khung 700x700: thẻ mở cắt bớt phía trên, thẻ hẹp chỉ thấy dải giữa (x 250..450).
(() => {
  'use strict';

  let rnd, defs, uid, prefix;

  const seed = n => { let s = n; rnd = (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (s / 2147483647) * (b - a); }; };
  const pick = list => list[Math.floor(rnd(0, list.length))];
  const f = n => Math.round(n * 10) / 10;

  /* ---------- nét vẽ cơ bản ---------- */
  function grad(stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1) {
    const id = `${prefix}g${uid++}`;
    defs.push(`<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`);
    return `url(#${id})`;
  }
  function glow(color, alpha = 1, solid = 0.35) {
    const id = `${prefix}r${uid++}`;
    defs.push(`<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${alpha}"/><stop offset="${solid}" stop-color="${color}" stop-opacity="${alpha * 0.75}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`);
    return `url(#${id})`;
  }
  const P = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
  const L = (d, color, width, extra = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const E = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" ${extra}/>`;
  const R = (x, y, w, h, fill, rx = 0, extra = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${rx}" fill="${fill}" ${extra}/>`;

  // đường cong mềm đi qua các điểm
  function smooth(points, close = true) {
    const n = points.length;
    const at = i => points[close ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
    let d = `M${f(points[0][0])} ${f(points[0][1])}`;
    for (let i = 0; i < (close ? n : n - 1); i++) {
      const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
      d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
    }
    return close ? `${d}Z` : d;
  }
  // khối tròn méo tự nhiên
  function blob(x, y, rx, ry, wob = 0.16, n = 11) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832, k = 1 + rnd(-wob, wob);
      pts.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]);
    }
    return smooth(pts);
  }
  // địa hình: đường sống lưng gồ ghề rồi khép xuống đáy
  function land(points, bottom, rough = 5) {
    const pts = [];
    for (let i = 0; i < points.length - 1; i++) {
      const [x0, y0] = points[i], [x1, y1] = points[i + 1];
      const steps = Math.max(2, Math.round(Math.abs(x1 - x0) / 20));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        pts.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + (s ? rnd(-rough, rough) : 0)]);
      }
    }
    pts.push(points[points.length - 1]);
    return `${smooth(pts, false)}L${pts[pts.length - 1][0]} ${bottom}L${pts[0][0]} ${bottom}Z`;
  }

  // gom nhiều chấm cọ cùng màu vào một path cho nhẹ
  function dabs() {
    const bucket = new Map();
    return {
      add(color, x, y, rx, ry = rx, angle = 0) {
        const dx = Math.cos(angle) * rx, dy = Math.sin(angle) * rx, deg = f(angle * 57.3);
        const d = `M${f(x - dx)} ${f(y - dy)}a${f(rx)} ${f(ry)} ${deg} 1 0 ${f(dx * 2)} ${f(dy * 2)}a${f(rx)} ${f(ry)} ${deg} 1 0 ${f(-dx * 2)} ${f(-dy * 2)}`;
        bucket.set(color, (bucket.get(color) || '') + d);
      },
      svg: (opacity = 1) => [...bucket].map(([c, d]) => `<path d="${d}" fill="${c}" opacity="${opacity}"/>`).join(''),
    };
  }

  // tán lá: khối nền mềm rồi phủ lá, tối ở dưới sáng ở trên
  // colors: [bóng, giữa, sáng, rất sáng]
  function foliage(x, y, rx, ry, colors, size = 5, density = 1) {
    let out = P(blob(x, y + ry * 0.12, rx * 0.86, ry * 0.8, 0.2), colors[0], 'opacity=".85"');
    const d = dabs();
    const n = Math.round(rx * ry / (size * size) * 2.6 * density);
    for (let i = 0; i < n; i++) {
      const a = rnd(0, 6.28), r = Math.sqrt(rnd());
      const dx = Math.cos(a) * r * rx, dy = Math.sin(a) * r * ry;
      const lit = (dx / rx) * 0.35 - (dy / ry) + rnd(-0.45, 0.45);
      const color = colors[lit > 0.7 ? 3 : lit > 0.15 ? 2 : lit > -0.45 ? 1 : 0];
      d.add(color, x + dx, y + dy, rnd(0.75, 1.35) * size, rnd(0.4, 0.62) * size, rnd(-1.1, 1.1));
    }
    return out + d.svg();
  }
  const GREEN = ['#4f8054', '#67995a', '#8bb964', '#b9d77c'];
  const SAGE = ['#7d9a8c', '#93ae9b', '#abc3a8', '#c6d6b8'];
  const GOLD = ['#c96a24', '#e48f2a', '#f6b23a', '#ffd76a'];
  const FAR = ['#93b6b4', '#a6c6bd', '#bcd6c8', '#d3e5d4'];

  // mây vẽ tay: đáy xanh nhạt, đỉnh trắng kem
  function cloud(x, y, s) {
    let low = '', high = '';
    for (let i = 0; i < 13; i++) {
      const t = i / 12 - 0.5, hump = 1 - Math.abs(t) * 1.5;
      const cx = x + t * 190 * s + rnd(-8, 8), cy = y - rnd(0, 34) * hump * s, r = (14 + 30 * hump) * s * rnd(0.8, 1.15);
      low += P(blob(cx, cy + 7 * s, r * 1.08, r * 0.82, 0.12, 9), '#cfe1f4');
      high += P(blob(cx - 2, cy - 3 * s, r * 0.94, r * 0.72, 0.12, 9), '#ffffff');
    }
    return `<g opacity=".95">${low}${high}${E(x, y + 20 * s, 115 * s, 20 * s, glow('#cfe1f4', 0.9))}</g>`;
  }
  const sky = stops => R(0, 0, 700, 700, grad(stops));
  const sun = (x, y, r) => E(x, y, r, r, glow('#fff3c4', 0.95, 0.15));
  const mist = (x, y, rx, ry, alpha, color = '#f4f7fa') => E(x, y, rx, ry, glow(color, alpha, 0.4));

  // bông hoa năm cánh
  function flower(d, x, y, r, petal, heart) {
    const turn = rnd(0, 1.26);
    for (let i = 0; i < 5; i++) {
      const a = turn + i * 1.2566;
      d.add(petal, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.55, r * 0.4, a);
    }
    d.add(heart, x, y, r * 0.24);
  }
  // bụi hoa tiền cảnh
  function bush(x, y, r, petals, heart = '#e98a1c') {
    let out = foliage(x, y, r, r * 0.62, GREEN, r / 7, 0.8);
    const d = dabs();
    for (let i = 0; i < r * 0.75; i++) {
      const a = rnd(0, 6.28), q = Math.sqrt(rnd());
      flower(d, x + Math.cos(a) * q * r, y + Math.sin(a) * q * r * 0.55 - r * 0.1, rnd(3.2, 7.5), pick(petals), heart);
    }
    return out + d.svg();
  }

  // cành cây thuôn dần, có cành con; trả về cả các đầu cành
  function limb(x, y, angle, length, width, depth, tips, color = '#6e4a38') {
    const bend = rnd(-0.28, 0.28);
    const mx = x + Math.cos(angle + bend) * length * 0.52, my = y + Math.sin(angle + bend) * length * 0.52;
    const ex = x + Math.cos(angle) * length, ey = y + Math.sin(angle) * length;
    const nx = -Math.sin(angle) * width / 2, ny = Math.cos(angle) * width / 2;
    let out = P(`M${f(x + nx)} ${f(y + ny)}Q${f(mx + nx * 0.8)} ${f(my + ny * 0.8)} ${f(ex + nx * 0.4)} ${f(ey + ny * 0.4)}L${f(ex - nx * 0.4)} ${f(ey - ny * 0.4)}Q${f(mx - nx * 0.8)} ${f(my - ny * 0.8)} ${f(x - nx)} ${f(y - ny)}Z`, color);
    if (width > 6) out += L(`M${f(x - nx * 0.4)} ${f(y - ny * 0.4)}Q${f(mx - nx * 0.4)} ${f(my - ny * 0.4)} ${f(ex)} ${f(ey)}`, '#b28463', width * 0.18, 'opacity=".7"');
    tips.push([ex, ey], [mx, my]);
    if (depth > 0) {
      out += limb(ex, ey, angle + rnd(0.25, 0.7), length * rnd(0.6, 0.76), width * 0.52, depth - 1, tips, color);
      out += limb(ex, ey, angle - rnd(0.25, 0.7), length * rnd(0.6, 0.76), width * 0.52, depth - 1, tips, color);
      out += limb(mx, my, angle + (rnd() > 0.5 ? 1 : -1) * rnd(0.6, 1.1), length * rnd(0.38, 0.52), width * 0.4, depth - 1, tips, color);
    }
    return out;
  }

  // cành nở hoa (mai vàng, đào hồng)
  function blossomBranch(x, y, angle, length, width, petals, heart, count = 7) {
    const tips = [];
    let out = limb(x, y, angle, length, width, 2, tips, '#6b4a34');
    const d = dabs();
    for (const [tx, ty] of tips) {
      for (let i = 0; i < 3; i++) d.add(pick(['#8fb558', '#b4d06e']), tx + rnd(-16, 16), ty + rnd(-14, 14), rnd(4, 8), 2.6, rnd(-1.5, 1.5));
      for (let i = 0; i < count; i++) flower(d, tx + rnd(-17, 17), ty + rnd(-15, 15), rnd(4, 8.4), pick(petals), heart);
    }
    return out + d.svg();
  }
  const MAI = ['#ffd21f', '#ffc20f', '#ffe35c', '#fff0a0'];
  const DAO = ['#f57fa0', '#fa9db6', '#ec6790', '#ffc6d4'];

  // mặt nước: dải phản chiếu của một nhóm phần tử và vệt sóng ngang
  function reflection(id, y, height, opacity) {
    const clip = `${prefix}c${uid++}`;
    defs.push(`<clipPath id="${clip}"><rect x="0" y="${y}" width="700" height="${height}"/></clipPath>`);
    return `<g clip-path="url(#${clip})" opacity="${opacity}"><use href="#${id}" transform="matrix(1 0 0 -0.85 0 ${f(y * 1.85)})"/></g>`;
  }
  function ripples(n, y0, y1, colors, len = 34, x0 = -20, x1 = 700) {
    const bucket = colors.map(() => '');
    for (let i = 0; i < n; i++) {
      const y = y0 + rnd() * (y1 - y0), k = 0.4 + (y - y0) / (y1 - y0);
      const l = rnd(8, len) * k, j = Math.floor(rnd(0, colors.length));
      bucket[j] += `M${f(rnd(x0, x1))} ${f(y)}q${f(l / 2)} ${f(-2 * k)} ${f(l)} 0`;
    }
    return bucket.map((d, i) => L(d, colors[i], 2.1, 'opacity=".7"')).join('');
  }

  /* ---------- chi tiết kiến trúc, con người ---------- */
  // người đi chơi
  function person(x, y, s, shirt, pants, hat) {
    let out = E(0, 1, 13, 3.5, '#6b4a58', 'opacity=".28"')
      + L('M-3 -17L-5 0M3 -17L5 0', pants, 5)
      + P('M-8 -35Q0 -41 8 -35L9 -15Q0 -12 -9 -15Z', shirt)
      + L('M-8 -32L-11 -19M8 -32L11 -19', shirt, 3.6)
      + E(0, -45, 6, 6.8, '#f1c7a2')
      + P('M-6.5 -45Q-8 -55 1 -53Q9 -54 6.5 -44Q2 -50 -6.5 -45Z', '#3b2a33');
    if (hat) out += P('M-14 -47Q0 -64 14 -47Q0 -43 -14 -47Z', '#f6e2ac', 'stroke="#b98f52" stroke-width="1"');
    return `<g transform="translate(${x} ${y}) scale(${s})">${out}</g>`;
  }
  // cửa sổ vòm
  const arch = (x, y, w, h, fill) => P(`M${f(x)} ${f(y + h)}V${f(y + w / 2)}Q${f(x)} ${f(y)} ${f(x + w / 2)} ${f(y)}Q${f(x + w)} ${f(y)} ${f(x + w)} ${f(y + w / 2)}V${f(y + h)}Z`, fill);

  // cao ốc xa mờ
  function tower(x, base, w, h, tone) {
    let out = R(x, base - h, w, h, grad([[0, tone], [1, '#dbe9f4']]), 2) + R(x - 2, base - h - 5, w + 4, 6, '#f4f8fc', 2);
    let lines = '';
    for (let y = base - h + 8; y < base - 6; y += 9) lines += `M${x + 3} ${y}h${w - 6}`;
    return out + L(lines, '#7f9fc0', 2.4, 'stroke-dasharray="4 3" opacity=".55"');
  }

  /* ---------- MÙA XUÂN: Sài Gòn ---------- */
  function bitexco() {
    const body = 'M300 470C292 388 298 284 322 214L348 168C372 232 384 330 378 470Z';
    let floors = '';
    for (let y = 200; y < 466; y += 10) floors += `M296 ${y}Q338 ${y + 7} 382 ${y}`;
    const clip = `${prefix}c${uid++}`;
    defs.push(`<clipPath id="${clip}"><path d="${body}"/></clipPath>`);
    return P(body, grad([[0, '#4f86bd'], [0.45, '#a8d2ee'], [0.62, '#d8eefa'], [1, '#5e8fc0']], 0, 0, 1, 0))
      + `<g clip-path="url(#${clip})">${L(floors, '#3e6f9f', 1.6, 'opacity=".5"')}${L('M318 470Q306 330 342 180M346 470Q352 320 344 180', '#eef9ff', 2, 'opacity=".65"')}</g>`
      + P('M372 286L408 270L374 260Z', '#5e8fc0') + E(398, 268, 27, 6.5, '#eef6fb', 'stroke="#5e8fc0" stroke-width="2.5"')
      + L(body, '#3d6a96', 1.4, 'opacity=".6"');
  }

  function landmark81() {
    let out = '';
    [150, 196, 238, 282, 252, 214, 168].forEach((h, i) => {
      const x = 152 + i * 11;
      out += R(x, 470 - h, 10, h, grad([[0, i % 2 ? '#9cc0e0' : '#86aed4'], [1, '#d6e7f4']]), 1.5);
    });
    return out + P('M183 190L190 148L197 190Z', '#86aed4') + L('M157 330h66M157 370h66M157 410h66', '#ffffff', 1.4, 'opacity=".6"');
  }

  // Nhà thờ Đức Bà: gạch đỏ, hai tháp chuông chóp nhọn
  function notreDame() {
    const brick = grad([[0, '#e28a66'], [1, '#b45c46']]);
    const slate = grad([[0, '#8fa4b8'], [1, '#566b82']], 0, 0, 1, 0);
    let out = R(386, 408, 92, 62, brick) + P('M398 410L432 372L466 410Z', brick, 'stroke="#f7e1cb" stroke-width="3"');
    for (const x of [376, 454]) {
      out += R(x, 352, 34, 118, brick)
        + P(`M${x - 2} 354L${x + 17} 268L${x + 36} 354Z`, slate)
        + L(`M${x + 17} 268v-12M${x + 12} 262h10`, '#566b82', 2)
        + L(`M${x} 354h34M${x} 396h34M${x} 438h34`, '#f7e1cb', 3)
        + arch(x + 7, 362, 8, 26, '#6b3a34') + arch(x + 19, 362, 8, 26, '#6b3a34')
        + arch(x + 11, 406, 12, 26, '#6b3a34') + arch(x + 10, 444, 14, 26, '#5a302c');
    }
    out += E(432, 415, 12, 12, '#f7e1cb') + E(432, 415, 8, 8, '#7d9ac0');
    for (const x of [414, 427, 440]) out += arch(x, 434, 10, 36, '#6b3a34');
    return out + L('M386 430h92', '#f7e1cb', 2.4);
  }

  function spring() {
    let s = sky([[0, '#79b8ee'], [0.4, '#b5dcf7'], [0.66, '#fdf0e2']]) + sun(600, 180, 190)
      + cloud(140, 225, 1.05) + cloud(520, 205, 0.8) + cloud(660, 345, 0.7) + cloud(40, 380, 0.7);
    s += tower(20, 470, 46, 150, '#a9c6e2') + tower(76, 470, 38, 106, '#bcd3ea') + tower(236, 470, 42, 128, '#b3cde8') + tower(182, 470, 44, 168, '#a9c6e2') + tower(562, 470, 36, 118, '#bcd3ea') + tower(624, 470, 52, 140, '#b3cde8');
    s += `<g transform="translate(366 0)">${landmark81()}</g>` + bitexco() + mist(350, 452, 430, 58, 0.75, '#eaf4fd');
    for (let x = -10; x < 720; x += 46) s += foliage(x + rnd(-10, 10), 466 + rnd(-10, 8), rnd(26, 40), rnd(20, 30), FAR, 4.4, 0.8);
    s += notreDame();
    for (const x of [30, 86, 142, 200, 262, 318, 360, 494, 548, 606, 668]) s += foliage(x + rnd(-10, 10), 478 + rnd(-6, 8), rnd(24, 36), rnd(18, 28), GREEN, 4.2, 0.8);

    // đại lộ hoa
    s += R(0, 486, 700, 214, grad([[0, '#9cc172'], [1, '#6c9a55']]));
    s += P('M392 486C384 540 300 600 190 700H590C520 612 458 548 456 486Z', grad([[0, '#f2ddd0'], [1, '#c7a8b4']]));
    let joints = '';
    for (let y = 500, gap = 11; y < 700; y += gap, gap *= 1.25) joints += `M${f(392 - (y - 486) * 0.95)} ${f(y)}Q420 ${f(y + 5)} ${f(456 + (y - 486) * 0.66)} ${f(y)}`;
    s += L(joints, '#fff4ea', 1.6, 'opacity=".75"');
    s += P('M404 520C380 580 330 640 270 700L330 700C370 640 410 580 420 520Z', '#a98ca8', 'opacity=".2"');

    // cành đào hai bên đường
    s += blossomBranch(214, 545, -1.75, 62, 11, DAO, '#b83a68', 8) + blossomBranch(556, 560, -1.35, 70, 12, DAO, '#b83a68', 8);

    // bụi cây và khóm hoa trên thảm cỏ
    for (const [x, y, r] of [[60, 540, 34], [128, 526, 26], [176, 572, 30], [92, 596, 40], [560, 524, 28], [636, 548, 38], [590, 600, 36], [668, 596, 30], [262, 506, 20], [520, 500, 18]]) {
      s += bush(x, y, r, pick([MAI, DAO, ['#ff8a1e', '#ffb14a'], ['#ffffff', '#ffe56b']]));
    }
    // luống hoa Tết hai bên
    const beds = [['#ffd21f', '#ffe56b'], ['#ff8a1e', '#ffb14a'], ['#f2588a', '#fb9ab8'], ['#e84538', '#ff7a5c']];
    for (let y = 500; y < 712; y += 6 + (y - 490) * 0.085) {
      const k = (y - 486) / 214;
      for (const x of [376 - k * 228, 478 + k * 132]) {
        s += foliage(x, y + 3, 10 + k * 34, 5 + k * 16, GREEN, 2 + k * 3.5, 0.7);
        const d = dabs(), tone = pick(beds);
        for (let i = 0; i < 13; i++) flower(d, x + rnd(-1, 1) * (9 + k * 32), y - rnd(-3, 8 + k * 16), 2.4 + k * 6, pick(tone), '#b5560f');
        s += d.svg();
      }
    }
    // người du xuân
    s += person(404, 522, 0.5, '#5b8cc8', '#3f4a66') + person(421, 524, 0.52, '#f27a8e', '#f6e4d8', true) + person(440, 534, 0.6, '#ffffff', '#55597a')
      + person(376, 552, 0.76, '#e8584a', '#f2d9c8', true) + person(420, 566, 0.84, '#3d6aa8', '#2f3550') + person(447, 568, 0.86, '#fff3e6', '#7a6a72')
      + person(330, 608, 1.12, '#f6b73c', '#4a5578') + person(364, 612, 1.1, '#f08aa6', '#f3dfd4', true)
      + person(462, 632, 1.2, '#7cc0a8', '#3f4a66') + person(488, 636, 0.9, '#ffcf4a', '#a65a48');
    // đèn lồng treo
    s += L('M196 560Q220 552 236 566', '#8a5a44', 1.5);
    for (const [x, y] of [[212, 562], [232, 570], [520, 522], [544, 530]]) {
      s += E(x, y + 8, 16, 16, glow('#ffb43c', 0.8)) + E(x, y + 8, 7.5, 9, '#ffb225', 'stroke="#d97a12" stroke-width="1.5"') + L(`M${x} ${y + 17}v7`, '#e84538', 2.4);
    }
    // bụi hoa tiền cảnh
    s += bush(60, 652, 86, MAI) + bush(190, 680, 66, DAO, '#b83a68') + bush(270, 692, 46, MAI) + bush(640, 660, 82, ['#ff8a1e', '#ffc20f', '#ffe35c']) + bush(530, 690, 54, DAO, '#b83a68');

    // mai vàng rủ trên cao
    s += blossomBranch(-24, 262, -0.12, 104, 15, MAI, '#d9780f', 7) + blossomBranch(-20, 150, 0.3, 112, 13, MAI, '#d9780f', 8)
      + blossomBranch(-24, 420, -0.35, 74, 11, MAI, '#d9780f', 7) + blossomBranch(726, 236, Math.PI + 0.22, 118, 15, MAI, '#d9780f', 8);

    const over = blossomBranch(238, -6, 1.2, 82, 8, MAI, '#d9780f', 6);
    return { base: s, sway: [[over, '238px 0px']] };
  }

  /* ---------- MÙA HẠ: Kỳ Co ---------- */
  function rock(x, y, rx, ry) {
    return P(blob(x, y, rx, ry, 0.22, 9), grad([[0, '#f1d7ae'], [0.5, '#c79c7c'], [1, '#806866']], 0.2, 0, 0.8, 1))
      + L(`M${x - rx * 0.5} ${y - ry * 0.2}q${rx * 0.3} ${ry * 0.1} ${rx * 0.34} ${ry * 0.62}M${x + rx * 0.15} ${y - ry * 0.55}q${-rx * 0.1} ${ry * 0.5} ${rx * 0.3} ${ry * 0.9}`, '#80605c', 1.6, 'opacity=".55"')
      + E(x - rx * 0.2, y - ry * 0.5, rx * 0.46, ry * 0.22, '#fdeccc', 'opacity=".75"');
  }

  function boat(x, y, k) {
    const out = E(0, 16, 58, 7, '#116b84', 'opacity=".4"')
      + P('M-52 -6Q-2 8 50 -14Q42 14 14 17H-28Q-46 11 -52 -6Z', grad([[0, '#b97844'], [1, '#5c3420']]))
      + L('M-50 -5Q-2 9 48 -13', '#f3c58c', 3) + L('M-44 2Q0 13 42 -4', '#6e3f26', 2)
      + R(-22, -17, 24, 14, '#d9b07a', 3) + P('M-26 -16Q-10 -27 6 -16Z', '#8a5636')
      + L('M16 -3V-42M-34 -3V-22', '#6a4630', 2.4) + P('M17 -42Q30 -40 38 -33Q27 -31 17 -28Z', '#e2483a');
    return `<g transform="translate(${x} ${y}) scale(${k})">${out}</g>`;
  }

  // tàu dừa: sống lá cong và hai hàng lá chét
  function frond(x, y, ex, ey, lift) {
    const cx = (x + ex) / 2, cy = Math.min(y, ey) - lift;
    const light = [], dark = [];
    for (let t = 0.08; t < 1; t += 0.043) {
      const px = (1 - t) ** 2 * x + 2 * (1 - t) * t * cx + t * t * ex, py = (1 - t) ** 2 * y + 2 * (1 - t) * t * cy + t * t * ey;
      const tx = 2 * (1 - t) * (cx - x) + 2 * t * (ex - cx), ty = 2 * (1 - t) * (cy - y) + 2 * t * (ey - cy);
      const len = Math.hypot(tx, ty), ux = tx / len, uy = ty / len;
      const size = Math.hypot(ex - x, ey - y) * 0.27 * Math.sin(Math.min(0.92, t + 0.14) * 3.1);
      for (const side of [-1, 1]) {
        const qx = px + ux * size * 0.55 - uy * side * size * 0.55, qy = py + uy * size * 0.55 + ux * side * size * 0.55 + size * 0.42;
        (side > 0 ? dark : light).push(`M${f(px)} ${f(py)}Q${f((px + qx) / 2 + ux * 9)} ${f((py + qy) / 2 - 6)} ${f(qx + rnd(-3, 3))} ${f(qy + rnd(-3, 3))}Q${f((px + qx) / 2 - 3)} ${f((py + qy) / 2 + 3)} ${f(px + ux * 7)} ${f(py + uy * 7)}Z`);
      }
    }
    return P(dark.join(''), grad([[0, '#3d7a44'], [1, '#6fa64c']], 0, 0, 0, 1)) + P(light.join(''), grad([[0, '#a6cf5a'], [1, '#5c9a48']], 0, 0, 0, 1))
      + L(`M${x} ${y}Q${cx} ${cy} ${ex} ${ey}`, '#7d8a3a', 3.4);
  }

  function summer() {
    let s = sky([[0, '#4f9fe8'], [0.36, '#98d0f5'], [0.56, '#eafaf8']]) + sun(560, 150, 200)
      + cloud(255, 318, 1.35) + cloud(470, 280, 1) + cloud(110, 190, 0.7) + cloud(640, 200, 0.75);
    s += P(land([[330, 392], [392, 352], [420, 358], [452, 336], [500, 368], [560, 384], [620, 392]], 396, 3), grad([[0, '#7da6cc'], [1, '#a9c9e0']]));

    // biển nhiều lớp xanh
    s += R(0, 390, 700, 310, grad([[0, '#2a7fbe'], [0.2, '#1e9ec8'], [0.45, '#32c0c6'], [0.68, '#86dccb'], [1, '#d6f4df']]));
    for (let i = 0; i < 26; i++) s += E(rnd(150, 650), rnd(440, 580), rnd(26, 90), rnd(5, 14), glow(pick(['#0f7f9e', '#c5fbe4', '#128aa0']), 0.55));
    s += ripples(220, 394, 590, ['#eafffd', '#a5ecea', '#12719c']);

    // mũi đá xanh cây ôm vịnh
    const headland = (ridge, bottom, id) => {
      let out = P(land(ridge, bottom, 6), grad([[0, '#6f9a58'], [1, '#55794e']]));
      for (let i = 0; i < ridge.length - 1; i++) {
        const [x0, y0] = ridge[i], [x1, y1] = ridge[i + 1];
        for (let t = 0; t < 1; t += 0.34) {
          const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
          out += foliage(x, y + 12, rnd(22, 34), rnd(16, 24), GREEN, 3.8, 0.9);
          if (bottom - y > 60) out += foliage(x + rnd(-14, 14), y + rnd(34, Math.min(70, bottom - y - 20)), rnd(18, 30), rnd(12, 20), GREEN, 3.4, 0.8);
        }
      }
      return `<g id="${id}">${out}</g>`;
    };
    s += headland([[-20, 300], [50, 282], [112, 316], [170, 356], [226, 380], [282, 428], [322, 456]], 474, `${prefix}left`);
    s += headland([[508, 446], [548, 398], [590, 372], [630, 330], [668, 314], [720, 296]], 466, `${prefix}right`);
    for (const [x, y, rx, ry] of [[6, 414, 34, 52], [50, 434, 40, 40], [112, 438, 30, 32], [184, 440, 24, 30], [696, 400, 38, 58], [648, 422, 30, 42], [598, 430, 28, 34], [556, 440, 20, 24]]) s += rock(x, y, rx, ry);
    for (const [x, y, r] of [[38, 392, 20], [128, 412, 18], [668, 366, 22], [600, 402, 16], [222, 436, 14]]) s += foliage(x, y, r, r * 0.6, GREEN, 3.2);
    for (const [x, y, rx, ry] of [[20, 468, 54, 34], [92, 462, 44, 30], [158, 470, 38, 26], [214, 462, 30, 24], [262, 466, 34, 20], [308, 468, 22, 13],
      [520, 456, 26, 18], [566, 448, 40, 30], [630, 454, 48, 34], [692, 446, 40, 40], [338, 478, 12, 7]]) s += rock(x, y, rx, ry);
    s += ripples(60, 484, 520, ['#ffffff'], 22, 0, 330) + ripples(30, 478, 500, ['#ffffff'], 18, 500, 690);

    s += boat(404, 506, 0.92) + boat(300, 420, 0.3) + boat(478, 428, 0.36);
    let glitter = '';
    for (let i = 0; i < 90; i++) glitter += `M${f(470 + rnd(-110, 130))} ${f(rnd(398, 500))}h${f(rnd(3, 10))}`;
    s += L(glitter, '#fffbe0', 2);

    // bãi cát trắng
    const shore = 'M-10 540C90 522 180 574 300 590C430 606 540 566 710 596';
    s += P(`${shore}V710H-10Z`, grad([[0, '#fffaea'], [0.5, '#fbe9c2'], [1, '#e9c995']]));
    s += L(shore, '#d9c79c', 16, 'opacity=".5" transform="translate(0 8)"');
    const grain = dabs();
    for (let i = 0; i < 520; i++) grain.add(pick(['#ffffff', '#dcbd88', '#fff3d2']), rnd(0, 700), rnd(600, 700), rnd(0.7, 2.2), rnd(0.5, 1.4));
    s += grain.svg();

    // thân dừa
    const trunkPath = (x, y, tx, ty, w) => {
      let out = P(`M${x - w} ${y}C${x - w * 0.4} ${y - 130} ${tx - w * 1.6} ${ty + 110} ${tx - w * 0.5} ${ty}L${tx + w * 0.5} ${ty}C${tx - w * 0.2} ${ty + 110} ${x + w * 1.4} ${y - 130} ${x + w} ${y}Z`, grad([[0, '#73482a'], [0.55, '#c2905a'], [1, '#8a5c34']], 0, 0, 1, 0));
      let rings = '';
      for (let t = 0.04; t < 0.95; t += 0.062) {
        const px = x + (tx - x) * t ** 1.7, py = y + (ty - y) * t;
        rings += `M${f(px - w * (1 - t * 0.5) * 0.7)} ${f(py)}q${f(w * 0.7)} 6 ${f(w * 1.4 * (1 - t * 0.5))} -1`;
      }
      return out + L(rings, '#5e381f', 2, 'opacity=".6"');
    };
    s += trunkPath(628, 676, 560, 300, 16);
    const crown = (x, y) => [[-150, 40], [-120, -55], [-40, -95], [62, -80], [125, -6], [105, 80], [-100, 110]]
      .map(([dx, dy]) => frond(x, y, x + dx, y + dy, 46)).join('') + E(x - 9, y + 10, 11, 12, '#9a8a3a') + E(x + 9, y + 13, 11, 12, '#7d6a2c') + E(x, y + 22, 10, 11, '#8a6a2a');

    // hàng rào gỗ
    const rail = grad([[0, '#c89056'], [1, '#7a4a28']]);
    let fence = '';
    for (const [x, y, h] of [[34, 600, 82], [110, 612, 82], [188, 628, 82], [268, 648, 80]]) fence += R(x, y, 13, h, rail, 3) + E(x + 6.5, y, 6.5, 3, '#e4b47a');
    fence += L('M30 616L282 664M30 646L282 694', '#a06a3c', 9) + L('M30 613L282 661M30 643L282 691', '#dfab72', 2.6);
    s += fence;

    for (const [x, y, r, petals] of [[40, 690, 74, ['#f57fa0', '#ffc6d4', '#ffffff']], [148, 700, 56, ['#ffd21f', '#fff0a0']], [222, 706, 44, ['#f57fa0', '#ffc6d4']], [670, 688, 62, ['#f57fa0', '#ffe35c', '#ffffff']]]) {
      s += bush(x, y, r, petals);
    }
    const grass = { d: '' };
    for (let i = 0; i < 150; i++) { const x = rnd() > 0.5 ? rnd(0, 250) : rnd(560, 700), y = rnd(668, 712); grass.d += `M${f(x)} ${f(y)}q${f(rnd(-5, 5))} -18 ${f(rnd(-13, 13))} ${f(-rnd(18, 36))}`; }
    s += L(grass.d, '#6ea04e', 2.6);

    const palmTop = crown(560, 300);
    const hanging = [[330, 74], [352, 150], [262, 178], [150, 150], [110, 66]].map(([ex, ey]) => frond(196, -8, ex + 30, ey + 40, 26)).join('');
    let foam = '';
    for (const [dy, w, a] of [[-24, 2.6, 0.55], [-12, 4.6, 0.8], [0, 10, 0.95]]) foam += `<g class="wave" style="animation-delay:${dy / 12}s">${L(shore, '#ffffff', w, `opacity="${a}" transform="translate(0 ${dy})"`)}</g>`;
    return { base: s, over: foam, sway: [[hanging, '196px 0px'], [palmTop, '560px 300px']] };
  }

  /* ---------- MÙA THU: Hà Giang ---------- */
  // núi đá vôi: khối chính, sườn khuất bóng và rãnh đá
  function karst(points, bottom, light, dark, shade) {
    let out = P(land(points, bottom, 7), grad([[0, light], [1, dark]]));
    for (let i = 1; i < points.length - 1; i++) {
      const [x, y] = points[i];
      if (y > points[i - 1][1] || y > points[i + 1][1]) continue;
      out += P(`M${x} ${y + 3}Q${x + 14} ${y + 44} ${x + 6} ${y + 70}Q${x + 38} ${y + 96} ${x + 26} ${y + 140}L${x + 70} ${y + 138}Q${x + 52} ${y + 70} ${x} ${y + 3}Z`, shade, 'opacity=".45"');
      out += L(`M${x - 4} ${y + 12}q-16 30 -10 58M${x - 18} ${y + 38}q-18 24 -24 54M${x + 10} ${y + 30}q8 20 22 40`, '#f7efe0', 2.4, 'opacity=".5"');
    }
    return out;
  }

  // ruộng bậc thang cong theo sườn đồi
  function terraces(ridge, bottom, curve, id) {
    const clip = `${prefix}c${uid++}`;
    const shape = land(ridge, bottom, 4);
    defs.push(`<clipPath id="${clip}"><path d="${shape}"/></clipPath>`);
    const top = Math.min(...ridge.map(p => p[1]));
    let out = P(shape, grad([[0, '#d9b24a'], [1, '#c08a2c']]));
    const rice = dabs();
    for (let y = top - 30, step = 12; y < bottom + 40; y += step, step *= 1.13) {
      const wave = [];
      for (let x = -40; x <= 760; x += 100) wave.push([x, y + Math.sin(x * 0.011 + curve) * (12 + step * 0.5) + rnd(-4, 4)]);
      const edge = smooth(wave, false);
      out += P(`${edge}V${f(y + step + 60)}H-40Z`, pick(['#f2c94c', '#e9b93e', '#f7d768', '#d9b84a', '#c9ba4e', '#eaa93a']));
      out += L(edge, '#8a7a2e', 3.6, 'opacity=".75"') + L(edge, '#fff0ac', 1.7, 'transform="translate(0 -2.4)"');
      for (let i = 0; i < 26; i++) {
        const x = rnd(0, 700);
        rice.add(pick(['#fbe27e', '#b98e28', '#fff3b8', '#a8a23e']), x, y + Math.sin(x * 0.011 + curve) * (12 + step * 0.5) + rnd(4, step), 1.3, 2.4 + step / 12, rnd(-0.3, 0.3));
      }
    }
    return `<g id="${id}" clip-path="url(#${clip})">${out}${rice.svg(0.85)}</g>`;
  }

  // nhà trình tường người Mông, mái ngói âm dương
  function hmongHouse(x, y, k) {
    let out = E(0, 2, 74, 9, '#6b4a1e', 'opacity=".35"')
      + R(-52, -44, 104, 46, grad([[0, '#c48a42'], [0.5, '#edbd72'], [1, '#b87c36']], 0, 0, 1, 0), 4);
    const d = dabs();
    for (let i = 0; i < 60; i++) d.add(pick(['#a86c2e', '#f8d595', '#c98f46']), rnd(-48, 48), rnd(-40, -2), rnd(1.6, 5), rnd(0.8, 2));
    out += d.svg(0.7) + R(-9, -30, 17, 32, '#5a3620', 2) + L('M-12 -31h23', '#8a5a34', 3) + R(-40, -29, 15, 14, '#5a3620', 2) + R(26, -29, 15, 14, '#5a3620', 2)
      + L('M-33 -29v14M33 -29v14', '#c98f46', 1.4) + R(-6, -27, 5, 12, '#d9402f') + R(-48, -2, 96, 6, '#a89880', 2);
    out += P('M-72 -36C-56 -44 -46 -60 -38 -72Q0 -66 38 -72C46 -60 56 -44 72 -36Q0 -50 -72 -36Z', grad([[0, '#8a7470'], [1, '#4a3a3c']]));
    let tiles = '';
    for (let i = -62; i <= 62; i += 8) tiles += `M${f(i * 0.6)} -68Q${f(i * 0.82)} -54 ${i} -41`;
    out += L(tiles, '#33282c', 2.2, 'opacity=".75"') + L('M-40 -73Q0 -66 40 -73', '#b9a49a', 5) + L('M-72 -36Q0 -50 72 -36', '#6a5654', 3);
    for (const cx of [-30, -22, 20]) out += E(cx, -4, 4, 6, '#f2a83a');
    return `<g transform="translate(${x} ${y}) scale(${k})">${out}</g>`;
  }

  // hàng rào đá
  function stones(points) {
    let out = '';
    for (let i = 0; i < points.length - 1; i++) {
      const [x0, y0] = points[i], [x1, y1] = points[i + 1];
      const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 13);
      for (let j = 0; j < n; j++) {
        const x = x0 + (x1 - x0) * j / n, y = y0 + (y1 - y0) * j / n;
        out += P(blob(x, y, rnd(8, 11), rnd(5.5, 7.5), 0.18, 7), pick(['#a7a091', '#bcb4a0', '#8f897c']), 'stroke="#6d675c" stroke-width="1"')
          + P(blob(x + rnd(-4, 4), y - 8, rnd(6, 9), rnd(4, 5.5), 0.18, 7), pick(['#cbc3ae', '#b0a996']), 'stroke="#6d675c" stroke-width="1"');
      }
    }
    return out;
  }

  // phụ nữ Mông gùi hoa
  function hmong(x, y, k) {
    const out = E(0, 1, 16, 4, '#5a3a1e', 'opacity=".35"')
      + L('M-4 -12L-5 0M4 -12L5 0', '#2e2430', 4.5)
      + P('M-8 -30Q0 -33 8 -30L15 -11Q0 -6 -15 -11Z', '#c8345a')
      + L('M-13 -15Q0 -11 13 -15M-11 -20Q0 -17 11 -20', '#f6d04a', 2) + L('M-14 -12Q0 -8 14 -12', '#3e9a8a', 2.4)
      + P('M-8 -46Q0 -50 8 -46L8 -29Q0 -27 -8 -29Z', '#2f3452') + L('M-8 -42L-12 -28', '#2f3452', 4)
      + P('M6 -46L22 -46L18 -24L9 -24Z', '#b98a46', 'stroke="#7a5426" stroke-width="1.5"') + L('M8 -39h13M9 -32h11', '#7a5426', 1.3)
      + E(10, -49, 4, 4, '#f08ab0') + E(17, -50, 4, 4, '#ffd04a') + E(0, -54, 6, 6.6, '#efc49c')
      + P('M-8 -56Q-2 -68 9 -58Q4 -55 -8 -56Z', '#b0304e');
    return `<g transform="translate(${x} ${y}) scale(${k})">${out}</g>`;
  }

  function autumn() {
    let s = sky([[0, '#93bfe4'], [0.3, '#c9dfe8'], [0.52, '#ffeccb']]) + sun(520, 190, 210) + cloud(150, 232, 0.8) + cloud(420, 172, 0.6) + cloud(640, 250, 0.65);
    // cao nguyên đá nhiều lớp, càng xa càng xanh mờ
    s += karst([[-20, 330], [40, 262], [76, 292], [128, 214], [168, 286], [214, 258], [262, 318], [322, 224], [356, 272], [398, 240], [450, 312], [520, 206], [562, 270], [604, 236], [660, 300], [720, 268]], 470, '#93a9cc', '#d3dbe4', '#6d84ac');
    s += mist(350, 356, 470, 44, 0.9, '#f6ead8');
    s += karst([[-20, 338], [34, 296], [88, 340], [150, 300], [206, 378], [262, 410], [300, 420]], 500, '#7c9a96', '#b9c6ac', '#4f7074');
    s += karst([[396, 420], [442, 394], [492, 320], [532, 352], [594, 276], [640, 330], [720, 292]], 500, '#789490', '#b5c0a4', '#4a6870');
    for (let i = 0; i < 34; i++) {
      const left = rnd() > 0.5;
      s += foliage(left ? rnd(0, 260) : rnd(440, 700), rnd(380, 440), rnd(10, 22), rnd(7, 14), SAGE, 2.8, 0.7);
    }
    s += mist(350, 432, 430, 36, 0.85, '#fbeed2');

    // ruộng bậc thang vàng ba lớp
    s += terraces([[-20, 448], [80, 420], [190, 438], [300, 474], [430, 466], [540, 428], [640, 412], [720, 426]], 700, 0.6, `${prefix}t1`);
    // đường đèo uốn lượn
    const road = 'M720 462C640 470 560 478 566 500S690 512 670 538S512 536 500 562S610 590 590 622S470 660 486 710';
    s += L(road, '#9a7a46', 22) + L(road, '#eedcb2', 15) + L(road, '#fff3d6', 3, 'stroke-dasharray="14 16"');

    // bản làng ở giữa
    s += '<g transform="translate(0 -46)">';
    s += foliage(262, 492, 30, 22, GOLD, 4) + foliage(436, 486, 26, 20, ['#a8461e', '#c9622a', '#e4823a', '#f8ac58'], 4) + foliage(230, 512, 22, 18, GREEN, 3.6);
    s += hmongHouse(452, 520, 0.62) + hmongHouse(268, 522, 0.72) + hmongHouse(358, 540, 1.08);
    s += stones([[282, 556], [330, 566]]) + stones([[394, 566], [452, 552], [486, 534]]) + stones([[196, 540], [262, 556]]);
    s += '</g>';

    s += terraces([[-20, 552], [90, 538], [200, 572], [330, 604], [430, 592], [560, 620], [720, 590]], 720, 2.4, `${prefix}t2`);
    s += hmong(340, 540, 0.9) + hmong(366, 548, 0.72);

    // cánh đồng tam giác mạch
    s += P(land([[-20, 522], [110, 524], [230, 554], [360, 566], [480, 550], [590, 526], [720, 536]], 710, 5), grad([[0, '#9aa86a'], [1, '#5f7444']]));
    const back = dabs(), front = dabs();
    for (let i = 0; i < 1700; i++) {
      const x = rnd(-10, 710), top = 530 + 38 * Math.exp(-(((x - 350) / 150) ** 2)), y = rnd(top, 706), k = 0.5 + (y - 525) / 180;
      back.add(pick(['#7c9a4e', '#a4b866', '#c98a8a']), x, y + 3, 4 * k, 2 * k, rnd(-1, 1));
      for (let j = 0; j < 2; j++) front.add(pick(['#f7b5d0', '#ee8cb8', '#ffe1ec', '#c98ad0', '#e06aa4']), x + rnd(-6, 6) * k, y + rnd(-5, 3) * k, rnd(1.8, 3.4) * k, rnd(1.5, 2.8) * k);
    }
    s += back.svg() + front.svg();
    s += stones([[-10, 668], [70, 676], [150, 704]]) + stones([[556, 704], [636, 676], [712, 668]]);

    // cây lá vàng phía trước
    const tips = [];
    s += limb(34, 640, -1.62, 190, 34, 0, tips) + limb(30, 470, -1.05, 120, 19, 1, tips) + limb(36, 452, -1.9, 100, 14, 1, tips) + limb(32, 520, -0.45, 88, 11, 1, tips);
    for (const [x, y, rx, ry] of [[46, 226, 92, 58], [140, 270, 76, 48], [-10, 306, 70, 58], [96, 340, 70, 44], [206, 240, 56, 36], [22, 160, 66, 44], [178, 328, 44, 30], [118, 196, 58, 38]]) {
      s += foliage(x, y, rx, ry, GOLD, 7, 0.85);
    }
    s += foliage(36, 628, 58, 34, GOLD, 5) + foliage(682, 606, 62, 40, ['#a8461e', '#c9622a', '#e4823a', '#f8ac58'], 5);

    const over = [[298, 44, 44, 26], [254, 22, 52, 30], [212, 60, 34, 22]].map(([x, y, rx, ry]) => foliage(x, y, rx, ry, GOLD, 6, 0.9)).join('');
    return { base: s, sway: [[over, '250px 0px']] };
  }

  /* ---------- MÙA ĐÔNG: Đà Lạt ---------- */
  // thông ở xa: tán răng cưa mềm, gom theo hàng
  function pineRow(y, n, h, fill, wave = 24) {
    let d = '';
    for (let i = 0; i < n; i++) {
      const x = -20 + i * (740 / n) + rnd(-9, 9), tall = rnd(h * 0.65, h * 1.1), base = y + Math.sin(x * 0.012) * wave + rnd(-6, 6);
      const pts = [[x, base - tall]];
      const right = [], left = [];
      for (let k = 1; k <= 5; k++) {
        const w = tall * 0.06 * k, yy = base - tall + tall * 0.19 * k;
        right.push([x + w * rnd(0.85, 1.25), yy], [x + w * 0.45, yy - tall * 0.03]);
        left.unshift([x - w * 0.45, yy - tall * 0.03], [x - w * rnd(0.85, 1.25), yy]);
      }
      d += `M${pts.concat(right, [[x + 2, base], [x - 2, base]], left).map(p => `${f(p[0])} ${f(p[1])}`).join('L')}Z`;
    }
    return P(d, fill);
  }

  // một tầng cành thông: mép dưới tua kim, rủ nhẹ
  function bough(x, y, w, h, fill) {
    const pts = [[x, y - h]];
    const n = Math.max(5, Math.round(w / 7));
    pts.push([x + w * 0.5, y - h * 0.34]);
    for (let i = 0; i <= n * 2; i++) {
      const t = 1 - i / n; // từ mép phải sang mép trái
      pts.push([x + t * w + rnd(-3, 3), y + Math.abs(t) ** 1.6 * h * 0.42 + (i % 2 ? -rnd(5, 11) : rnd(1, 6))]);
    }
    pts.push([x - w * 0.5, y - h * 0.34]);
    return P(`M${pts.map(p => `${f(p[0])} ${f(p[1])}`).join('L')}Z`, fill);
  }

  // thông ba lá cao: thân nâu, nhiều tầng tán, nắng hắt bên phải
  function pine(x, base, h, dark = '#3f625c', mid = '#5a7f70', light = '#8cab8a') {
    let out = P(`M${f(x - h * 0.028)} ${base}L${f(x - h * 0.007)} ${f(base - h * 0.9)}L${f(x + h * 0.007)} ${f(base - h * 0.9)}L${f(x + h * 0.028)} ${base}Z`, grad([[0, '#4e3a32'], [0.6, '#8a6a54'], [1, '#b59274']], 0, 0, 1, 0));
    const tiers = 9;
    const needles = dabs();
    for (let i = 0; i < tiers; i++) {
      const t = i / tiers, y = base - h * 0.9 + t * h * 0.66 + h * 0.03, w = h * (0.05 + t * 0.15) * rnd(0.85, 1.15), tall = h * 0.09;
      out += bough(x + rnd(-3, 3), y, w, tall, dark) + bough(x + w * 0.08, y - tall * 0.16, w * 0.82, tall * 0.9, mid);
      for (let j = 0; j < 7 + i * 2; j++) {
        const u = rnd(-0.25, 0.85);
        needles.add(light, x + u * w * 0.8, y - tall * (0.5 - u * 0.35) + rnd(-4, 6), rnd(3, 8), 1.5, u * 0.7 + rnd(-0.2, 0.2));
      }
    }
    return out + needles.svg(0.85) + bough(x, base - h * 0.9, h * 0.035, h * 0.09, mid);
  }

  // cành thông tiền cảnh với chùm lá kim và quả
  function pineSprig(x, y, angle, length) {
    const ex = x + Math.cos(angle) * length, ey = y + Math.sin(angle) * length;
    let dark = '', light = '';
    for (let t = 0.1; t <= 1.02; t += 0.085) {
      const px = x + (ex - x) * t, py = y + (ey - y) * t + Math.sin(t * 3.14) * 10;
      for (let i = 0; i < 20; i++) {
        const a = angle + rnd(-1.9, 1.9), l = rnd(15, 33);
        const d = `M${f(px)} ${f(py)}q${f(Math.cos(a) * l * 0.5)} ${f(Math.sin(a) * l * 0.5)} ${f(Math.cos(a) * l)} ${f(Math.sin(a) * l + 5)}`;
        if (i % 3) dark += d; else light += d;
      }
    }
    return L(`M${x} ${y}Q${(x + ex) / 2} ${(y + ey) / 2 + 20} ${ex} ${ey}`, '#5e463a', 7)
      + L(dark, '#365a50', 2) + L(light, '#7fa57c', 1.7)
      + E((x + ex) / 2 + 8, (y + ey) / 2 + 22, 7, 10, '#8a5c40', 'stroke="#5e3c2c" stroke-width="2"');
  }

  // biệt thự Pháp: tường vàng ấm, mái ngói dốc nâu đỏ, cửa sổ sáng đèn
  function villa(x, y) {
    const wall = grad([[0, '#d9ac66'], [0.5, '#f8dc9c'], [1, '#d3a25e']], 0, 0, 1, 0);
    const roof = grad([[0, '#c06a50'], [1, '#783a30']]);
    const window_ = (wx, wy, w = 10, h = 17) => E(wx + w / 2, wy + h / 2, w * 1.5, h, glow('#ffd67a', 0.6)) + arch(wx, wy, w, h, '#ffe9a6') + L(`M${wx + w / 2} ${wy + 2}v${h - 2}M${wx} ${wy + h * 0.55}h${w}`, '#9a6a3a', 1.1);
    let out = E(0, 4, 128, 10, '#4c6a54', 'opacity=".45"');
    for (const side of [-1, 1]) {
      const cx = side * 66;
      out += R(cx - 38, -56, 76, 58, wall, 2)
        + P(`M${cx - 47} -52Q${cx - 30} -62 ${cx - 22} -92H${cx + 22}Q${cx + 30} -62 ${cx + 47} -52Z`, roof)
        + R(cx + side * 14 - 4, -106, 8, 18, '#a85a44') + arch(cx - 8, -82, 16, 22, '#fff0c8') + P(`M${cx - 13} -76L${cx} -92L${cx + 13} -76Z`, '#8a4234');
      for (const dx of [-28, -5, 18]) out += window_(cx + dx, -44) + window_(cx + dx, -20, 10, 15);
    }
    out += R(-30, -96, 60, 98, wall, 2) + P('M-40 -92Q-20 -108 -14 -156Q0 -170 14 -156Q20 -108 40 -92Z', roof) + L('M0 -165v-20', '#6a4a3a', 2.4) + E(0, -186, 3, 3, '#e8b84a')
      + E(0, -108, 10, 10, '#fff8e2', 'stroke="#8a4a34" stroke-width="2.5"') + L('M0 -108v-6M0 -108l5 2', '#5a4030', 1.5)
      + window_(-19, -82) + window_(9, -82) + window_(-19, -52) + window_(9, -52)
      + P('M-12 2V-20Q0 -36 12 -20V2Z', '#7a4630') + L('M-34 -56H34M-104 -56h76M28 -56h76', '#fff0cc', 3);
    let tiles = '';
    for (let i = -100; i <= 100; i += 7) if (Math.abs(i) > 34) tiles += `M${i} -55l${i > 0 ? -5 : 5} -30`;
    out += L(tiles, '#6e322a', 1, 'opacity=".45"');
    return `<g transform="translate(${x} ${y})">${out}</g>`;
  }

  // nhà gỗ Đà Lạt nép trong rừng thông
  function cabin(x, y, k) {
    let planks = '';
    for (let i = -34; i <= 34; i += 8) planks += `M${i} -36V0`;
    const out = E(0, 3, 54, 7, '#3e5a48', 'opacity=".45"') + R(-38, -38, 76, 40, grad([[0, '#a9764e'], [1, '#6e4630']]), 2) + L(planks, '#5a3826', 1.4, 'opacity=".7"')
      + P('M-52 -32L0 -76L52 -32Q40 -30 36 -36L0 -64L-36 -36Q-40 -30 -52 -32Z', '#7c3e32') + P('M-36 -36L0 -64L36 -36Z', '#8f5a3c')
      + R(20, -72, 9, 20, '#9a6a52') + E(-18, -18, 20, 18, glow('#ffd06a', 0.75)) + R(-27, -27, 17, 17, '#ffe49a', 2) + L('M-18.5 -27v17M-27 -18.5h17', '#7a4e30', 1.4)
      + R(8, -26, 14, 28, '#4e3022', 2) + E(0, -50, 5, 5, '#ffe49a');
    return `<g transform="translate(${x} ${y}) scale(${k})">${out}</g>`;
  }

  // cẩm tú cầu: chùm hoa bốn cánh nhỏ
  function hydrangea(x, y, r, tones) {
    let out = P(blob(x, y + r * 0.18, r * 1.05, r * 0.8, 0.18), '#5f8a62');
    const leaves = dabs();
    for (let i = 0; i < 14; i++) leaves.add(pick(['#6f9c66', '#93b875', '#4f7c58']), x + rnd(-r, r) * 1.2, y + rnd(r * 0.1, r * 0.9), r * 0.3, r * 0.17, rnd(-1.2, 1.2));
    out += leaves.svg() + P(blob(x, y, r * 0.9, r * 0.74, 0.1), tones[0]);
    const d = dabs();
    for (let i = 0; i < r * 1.7; i++) {
      const a = rnd(0, 6.28), q = Math.sqrt(rnd()), px = x + Math.cos(a) * q * r * 0.92, py = y + Math.sin(a) * q * r * 0.74;
      const tone = tones[py < y - r * 0.2 ? 2 : py < y + r * 0.25 ? 1 : 0];
      for (let p = 0; p < 4; p++) d.add(tone, px + Math.cos(p * 1.571 + 0.6) * 3, py + Math.sin(p * 1.571 + 0.6) * 3, 3.1, 2.3, p * 1.571 + 0.6);
      d.add('#f6f2dc', px, py, 1.2);
    }
    return out + d.svg();
  }

  // dã quỳ: cánh vàng thuôn, nhụy nâu cam
  function daquy(x, y, r) {
    const petals = dabs(), heart = dabs();
    const turn = rnd(0, 0.6);
    for (let i = 0; i < 11; i++) {
      const a = turn + i * 0.571;
      petals.add(i % 2 ? '#ffc51c' : '#ffd93a', x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.55, r * 0.46, r * 0.17, a);
    }
    heart.add('#b76a14', x, y, r * 0.27);
    heart.add('#e99a1e', x - r * 0.06, y - r * 0.08, r * 0.14);
    return petals.svg() + heart.svg();
  }

  // cành mimosa: lá xám xanh và chùm bông vàng tròn
  function mimosa(x, y, angle, length) {
    const tips = [];
    let out = limb(x, y, angle, length, 7, 1, tips, '#6e5a44');
    const leaves = dabs(), puffs = dabs();
    for (const [tx, ty] of tips) {
      for (let i = 0; i < 16; i++) leaves.add(pick(['#8fae8a', '#a9c29c', '#77997c']), tx + rnd(-26, 26), ty + rnd(-18, 24), rnd(6, 11), 1.8, rnd(-1.4, 1.4));
      for (let i = 0; i < 20; i++) {
        const px = tx + rnd(-19, 19), py = ty + rnd(-16, 18), r = rnd(2.6, 4.6);
        puffs.add('#f2c21e', px, py, r);
        puffs.add('#ffe769', px - 1, py - 1.2, r * 0.55);
      }
    }
    return out + leaves.svg() + puffs.svg();
  }

  function winter() {
    let s = sky([[0, '#9db6cc'], [0.34, '#c3d3dc'], [0.56, '#f3e8da']]) + sun(505, 196, 220) + cloud(170, 205, 0.85) + cloud(610, 170, 0.7);
    // núi xa chìm trong sương
    s += P(land([[-20, 300], [90, 238], [190, 296], [300, 244], [410, 300], [530, 232], [620, 286], [720, 258]], 460, 4), grad([[0, '#93abc0'], [1, '#d6dfe2']]));
    s += mist(350, 322, 470, 40, 0.8);
    s += P(land([[-20, 336], [110, 292], [230, 340], [360, 318], [470, 344], [590, 296], [720, 330]], 470, 4), grad([[0, '#7f9c9c'], [1, '#c2d0cc']]));
    s += pineRow(340, 46, 46, '#88a6a2') + mist(350, 356, 470, 30, 0.92);

    // bờ bên kia: đồi thông, biệt thự và nhà gỗ
    let shore = P(land([[-20, 380], [120, 356], [250, 396], [370, 402], [480, 378], [600, 352], [720, 372]], 450, 3), '#7c9a82')
      + pineRow(388, 40, 62, '#6a8c82', 18) + mist(350, 398, 440, 20, 0.65) + pineRow(412, 30, 54, '#55786a', 10);
    shore += pine(236, 438, 150) + pine(205, 442, 112) + pine(490, 436, 140) + pine(648, 442, 176) + pine(48, 440, 160) + pine(94, 446, 118);
    shore += P(land([[-20, 434], [140, 428], [300, 438], [450, 430], [600, 440], [720, 430]], 450, 2), grad([[0, '#93ad74'], [1, '#6c8a5e']]));
    shore += villa(356, 438) + cabin(560, 438, 0.95) + pine(524, 442, 100) + pine(610, 446, 86) + pine(262, 444, 72);
    const shrubs = dabs();
    for (let i = 0; i < 260; i++) shrubs.add(pick(['#5f8460', '#86a870', '#b9c886', '#b88aa8', '#e8c45a']), rnd(0, 700), rnd(436, 448), rnd(3, 8), rnd(2, 5));
    shore += shrubs.svg();
    s += `<g id="${prefix}shore">${shore}</g>`;

    // Hồ Xuân Hương
    s += R(0, 448, 700, 252, grad([[0, '#cbd8dc'], [0.3, '#9fb9c2'], [1, '#5c8088']]));
    s += reflection(`${prefix}shore`, 448, 160, 0.5);
    s += P('M356 456C340 500 372 540 350 600H376C398 540 368 500 362 456Z', grad([[0, '#fff2cc', 0.7], [1, '#fff2cc', 0]]));
    s += ripples(230, 454, 600, ['#f2f8f8', '#c8dadd', '#517580'], 44);
    s += mist(150, 456, 220, 14, 0.9) + mist(520, 462, 240, 13, 0.85) + mist(340, 500, 180, 9, 0.6);

    // thuyền gỗ nhỏ
    s += '<g transform="translate(330 528)">' + E(2, 17, 60, 7, '#2f5560', 'opacity=".45"')
      + P('M-52 -4Q0 8 52 -10Q42 14 16 16H-26Q-44 11 -52 -4Z', grad([[0, '#b98052'], [1, '#63402c']])) + L('M-50 -3Q0 9 50 -9', '#f0c894', 3)
      + L('M-18 1v9M12 1v9', '#6e4630', 3) + L('M-6 -2L34 14', '#8a5c3a', 3) + E(37, 16, 7, 3, '#8a5c3a') + '</g>';

    // bờ gần: thảm cỏ và lối đi uốn lượn
    s += P(land([[-20, 552], [90, 548], [200, 590], [330, 606], [450, 586], [560, 556], [720, 540]], 710, 3), grad([[0, '#a3b87c'], [1, '#55714c']]));
    const path_ = 'M-10 590C110 576 190 636 330 636S520 590 710 578';
    s += L(path_, '#7f7258', 36, 'opacity=".45" transform="translate(0 4)"') + L(path_, '#e6d6b8', 30) + L(path_, '#f6ebd2', 12, 'opacity=".7"');
    const pebbles = dabs();
    for (let i = 0; i < 150; i++) {
      const x = rnd(0, 700), y = x < 330 ? 590 + 46 * Math.max(0, (x - 60) / 270) : 636 - 58 * Math.min(1, (x - 330) / 370);
      pebbles.add(pick(['#c9b596', '#fff6e2', '#b7a385']), x, y + rnd(-11, 11), rnd(1.5, 4), rnd(1, 2.2));
    }
    s += pebbles.svg();
    // cỏ
    let grassDark = '', grassLight = '';
    for (let i = 0; i < 420; i++) {
      const x = rnd(0, 700), y = rnd(648, 712), d = `M${f(x)} ${f(y)}q${f(rnd(-4, 4))} -14 ${f(rnd(-10, 10))} ${f(-rnd(14, 32))}`;
      if (i % 2) grassDark += d; else grassLight += d;
    }
    s += L(grassDark, '#527248', 2.4) + L(grassLight, '#9fbb70', 2);

    // vườn hoa: cẩm tú cầu, dã quỳ và hoa dại
    const blue = ['#7f8fd0', '#9dafe6', '#c9d6f8'], violet = ['#a47fc0', '#c3a0da', '#e6cdf0'], rose = ['#cf7fa8', '#e9a3c4', '#f8d0e0'];
    for (const [x, y, r, tone] of [[42, 590, 30, violet], [96, 606, 24, blue], [612, 590, 28, rose], [662, 572, 34, blue], [566, 616, 22, violet]]) s += hydrangea(x, y, r, tone);
    for (const [x0, y0, spread, n] of [[170, 570, 40, 9], [480, 574, 46, 10], [262, 668, 60, 9], [440, 672, 60, 9]]) {
      s += foliage(x0, y0 + 14, spread, spread * 0.45, GREEN, 5, 0.8);
      let flowers = '';
      for (let i = 0; i < n; i++) flowers += daquy(x0 + rnd(-spread, spread), y0 + rnd(-18, 18), rnd(8, 14));
      s += flowers;
    }
    const wild = dabs();
    for (let i = 0; i < 110; i++) flower(wild, rnd(0, 700), rnd(656, 704), rnd(3, 6), pick(['#ffffff', '#f2b6d0', '#c9b0ea']), '#f0b02a');
    s += wild.svg();
    s += hydrangea(52, 672, 46, blue) + hydrangea(134, 694, 36, violet) + hydrangea(646, 668, 48, violet) + hydrangea(566, 696, 34, rose);

    // tia nắng xuyên rừng thông
    for (const [x, w] of [[470, 44], [540, 26], [600, 54]]) s += P(`M${x} 110h${w}L${x - 230} 560h${-w * 2}Z`, grad([[0, '#fff2c8', 0.36], [1, '#fff2c8', 0]]));

    // thông gần hai bên và mimosa
    s += pine(20, 640, 480, '#2f5049', '#466c5e', '#7fa07c') + pine(694, 628, 420, '#33544c', '#4b7162', '#86a682') + pine(104, 566, 240);
    s += mimosa(712, 300, Math.PI + 0.35, 104) + mimosa(716, 420, Math.PI - 0.1, 78);

    // lớp chuyển động: cành thông đung đưa, sương trôi, sóng lăn tăn và cánh hoa bay
    const over = pineSprig(-14, 150, 0.22, 190) + pineSprig(-14, 262, 0.05, 110);
    const right = mimosa(716, 180, Math.PI - 0.05, 92);
    let moving = `<g class="wave">${ripples(40, 486, 570, ['#ffffff'], 30, 120, 600)}</g>`;
    [[170, 372, 190, 18], [500, 412, 220, 16], [300, 470, 260, 14], [560, 356, 170, 18]].forEach(([x, y, rx, ry], i) => {
      moving += `<g class="drift" style="animation-delay:-${i * 3}s">${mist(x, y, rx, ry, 0.72)}</g>`;
    });
    for (let i = 0; i < 12; i++) {
      moving += `<g transform="translate(${f(rnd(160, 560))} ${f(rnd(190, 470))})"><g class="petal" style="animation-delay:-${f(rnd(0, 9))}s">${E(0, 0, 5.5, 3.2, pick(['#ffd93a', '#f2b6d0', '#ffffff']), `transform="rotate(${Math.round(rnd(0, 180))})"`)}</g></g>`;
    }
    return { base: s, over: moving, sway: [[over, '-14px 200px'], [right, '716px 180px']] };
  }

  /* ---------- ghép thẻ ---------- */
  const SCENES = { spring: [spring, 101], summer: [summer, 202], autumn: [autumn, 303], winter: [winter, 404] };

  function render(key, n, draw, box) {
    prefix = key;
    uid = 0;
    defs = [];
    seed(n);
    const part = draw();
    const svg = (cls, body) => `<svg class="${cls}" viewBox="${box}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${body}</svg>`;
    return { part, svg, defs: () => `<defs>${defs.join('')}</defs>` };
  }

  const PHOTOS = { spring: 'xuan', summer: 'ha', autumn: 'thu', winter: 'dong' };

  window.SEASON_ART = {
    // một thẻ mùa: lớp tranh tĩnh và lớp chuyển động nhẹ
    card(name) {
      const [draw, n] = SCENES[name];
      const { part, svg, defs: d } = render(name, n, draw, '0 0 700 700');
      const moving = (part.over || '') + part.sway.map(([body, origin], i) => `<g class="sway" style="transform-origin:${origin};animation-delay:-${i * 2.3}s">${body}</g>`).join('');
      const box = document.createElement('div');
      box.className = 'season-art';
      box.innerHTML = `<div class="stage">${svg('still', d() + part.base)}${svg('live-layer', moving)}</div>`;
      // có ảnh vẽ sẵn thì dùng ảnh thay cho tranh SVG
      const art = new Image();
      art.alt = '';
      art.onload = () => box.firstElementChild.replaceChildren(art);
      art.src = `media/${PHOTOS[name]}.jpg`;
      return box;
    },

    // nền trang: trời, mây, mai vàng rủ và hoa hai góc
    backdrop(host, width) {
      const w = Math.round(width), draw = () => {
        let s = R(0, 0, w, 900, grad([[0, '#a9d4f6'], [0.45, '#d9eefb'], [0.75, '#fdf3e6'], [1, '#e6efd8']]));
        for (const [x, y, k] of [[w * 0.14, 150, 1.1], [w * 0.86, 130, 1.3], [w * 0.62, 70, 0.8], [w * 0.02, 520, 1.2], [w * 0.98, 480, 1.3]]) s += cloud(x, y, k);
        for (let x = -10; x < w + 40; x += 66) s += foliage(x + rnd(-14, 14), 848 + rnd(-12, 12), rnd(40, 70), rnd(26, 46), FAR, 6, 0.6);
        s += mist(w / 2, 860, w * 0.7, 70, 0.9);
        s += blossomBranch(-30, 40, 0.3, 124, 17, MAI, '#d9780f', 8) + blossomBranch(-30, 150, 0.75, 84, 11, MAI, '#d9780f', 7) + blossomBranch(w + 30, 20, Math.PI - 0.4, 96, 12, MAI, '#d9780f', 5);
        for (const [x, y, r, petals] of [[10, 884, 96, ['#f57fa0', '#ffc6d4', '#ffffff']], [150, 912, 62, ['#ffd21f', '#fff0a0']], [w - 20, 878, 104, ['#f57fa0', '#ffc6d4']], [w - 170, 912, 60, ['#ffd21f', '#fff0a0', '#ffffff']]]) {
          s += bush(x, y, r, petals);
        }
        return { base: s };
      };
      const { part, svg, defs: d } = render('page', 505, draw, `0 0 ${w} 900`);
      host.innerHTML = svg('still', d() + part.base);
    },
  };
})();
