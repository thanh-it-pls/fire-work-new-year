// Cảnh phía trước pháo hoa: thành phố ban đêm, chữ kim tuyến và bóng nước
(() => {
  'use strict';

  const canvas = document.getElementById('scene');
  const sky = document.getElementById('sky');
  const ctx = canvas.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const art = document.createElement('canvas'); // phần tĩnh, chỉ vẽ lại khi đổi cỡ
  const a = art.getContext('2d');

  let width = 0;
  let height = 0;
  let dpr = 1;
  let horizon = 0;
  let twinkles = [];

  const rand = (min, max) => min + Math.random() * (max - min);
  const FONT = 'Lobster, "Dancing Script", cursive';

  // Một dòng chữ phủ kim tuyến
  function glitterText(text, size, centerY, colors) {
    a.font = `${size}px ${FONT}`;
    const fit = Math.min(1, width * 0.92 / a.measureText(text).width);
    const fontSize = size * fit;
    a.font = `${fontSize}px ${FONT}`;
    const w = Math.ceil(a.measureText(text).width + fontSize * 0.4);
    const h = Math.ceil(fontSize * 1.6);

    const layer = document.createElement('canvas');
    layer.width = Math.ceil(w * dpr);
    layer.height = Math.ceil(h * dpr);
    const g = layer.getContext('2d', { willReadFrequently: true });
    g.scale(dpr, dpr);
    g.font = a.font;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = colors[0];
    g.fillText(text, w / 2, h / 2);

    // rắc hạt sáng tối chỉ lên phần có chữ
    g.globalCompositeOperation = 'source-atop';
    const grains = Math.round(w * h / 7);
    for (let i = 0; i < grains; i++) {
      g.fillStyle = colors[Math.floor(Math.random() * colors.length)];
      const r = rand(0.8, 2.6);
      g.fillRect(Math.random() * w, Math.random() * h, r, r);
    }

    const x = (width - w) / 2;
    const y = centerY - h / 2;
    a.save();
    a.shadowColor = colors[1];
    a.shadowBlur = fontSize * 0.18 * dpr;
    a.drawImage(layer, x, y, w, h);
    a.restore();

    // lấy các điểm nằm trên chữ để lấp lánh
    const data = g.getImageData(0, 0, layer.width, layer.height).data;
    let found = 0;
    for (let tries = 0; tries < 3000 && found < 45; tries++) {
      const px = Math.floor(Math.random() * layer.width);
      const py = Math.floor(Math.random() * layer.height);
      if (data[(py * layer.width + px) * 4 + 3] > 200) {
        twinkles.push({ x: x + px / dpr, y: y + py / dpr, phase: rand(0, 6.28), speed: rand(1.5, 4) });
        found++;
      }
    }
  }

  function windows(x, y, w, h, gap, chance) {
    for (let wy = y + gap; wy < y + h - 2; wy += gap) {
      for (let wx = x + 2; wx < x + w - 2; wx += gap) {
        if (Math.random() < chance) a.fillRect(wx, wy, 1.6, 1.6);
      }
    }
  }

  function skyline() {
    for (let x = 0; x < width;) {
      const w = rand(14, 40);
      const h = rand(height * 0.015, height * 0.07);
      a.fillStyle = '#10143a';
      a.fillRect(x, horizon - h, w, h);
      a.fillStyle = 'rgba(255, 214, 130, .7)';
      windows(x, horizon - h, w, h, 6, 0.22);
      x += w + rand(0, 4);
    }
  }

  // Tòa tháp hình cánh buồm
  function sailTower(cx, h) {
    const w = h * 0.36;
    const top = horizon - h;
    const shape = new Path2D();
    shape.moveTo(cx - w / 2, horizon);
    shape.bezierCurveTo(cx - w / 2, top + h * 0.45, cx - w * 0.2, top + h * 0.1, cx + w * 0.15, top);
    shape.bezierCurveTo(cx + w * 0.45, top + h * 0.3, cx + w / 2, top + h * 0.65, cx + w / 2, horizon);
    shape.closePath();
    a.fillStyle = '#34507f';
    a.fill(shape);
    a.save();
    a.clip(shape);
    a.fillStyle = 'rgba(190, 225, 255, .45)';
    for (let y = top; y < horizon; y += 5) a.fillRect(cx - w, y, w * 2, 1);
    a.restore();
    a.strokeStyle = '#cfe4ff';
    a.lineWidth = 1.5;
    a.stroke(shape);
    a.fillStyle = '#cfe4ff';
    a.fillRect(cx + w * 0.3, top + h * 0.3, w * 0.45, 3);
  }

  // Tòa tháp nhọn nhiều tầng
  function spireTower(cx, h) {
    const tiers = [[0.34, 0.34], [0.27, 0.5], [0.2, 0.63], [0.13, 0.74], [0.07, 0.83]];
    for (const [wr, hr] of tiers) {
      const w = h * wr;
      const th = h * hr;
      a.fillStyle = '#414a78';
      a.fillRect(cx - w / 2, horizon - th, w, th);
      a.fillStyle = '#c9d3ff';
      a.fillRect(cx - w / 2, horizon - th, w, 1.5);
      a.fillStyle = 'rgba(255, 232, 170, .75)';
      windows(cx - w / 2, horizon - th, w, th * 0.35, 5, 0.4);
    }
    a.fillStyle = '#c9d3ff';
    a.fillRect(cx - 1, horizon - h, 2, h * 0.18);
  }

  function build() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    horizon = Math.round(height * 0.76);
    for (const c of [canvas, art]) {
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
    a.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    twinkles = [];

    const narrow = width < height * 0.8;
    const titleSize = narrow ? Math.min(width * 0.19, height * 0.1) : Math.min(width * 0.11, height * 0.17);
    const yearSize = Math.min(width * 0.38, height * 0.37);
    const titles = narrow ? ['Chúc Mừng', 'Năm Mới'] : ['Chúc Mừng Năm Mới'];
    const top = height * (narrow ? 0.14 : 0.19);
    const yearY = top + (titles.length - 1) * titleSize * 1.15 + titleSize * 0.55 + yearSize * 0.56;
    const yearBottom = yearY + yearSize * 0.45;

    // màn ngang: hai tháp đứng hai bên số năm; màn dọc: thu thấp xuống dưới chữ
    const tower = narrow
      ? Math.max(height * 0.1, Math.min(height * 0.24, horizon - yearBottom))
      : height * 0.32;

    skyline();
    sailTower(width * (narrow ? 0.14 : 0.1), tower);
    spireTower(width * (narrow ? 0.84 : 0.89), tower * 1.15);

    titles.forEach((t, i) => glitterText(t, titleSize, top + i * titleSize * 1.15,
      ['#eef0ff', '#aab4ff', '#ffffff', '#c3c9ee', '#ffffff']));
    glitterText('2027', yearSize, yearY, ['#eebb33', '#ffb521', '#fff3b0', '#9a6205', '#ffdf6b', '#c8880d']);
  }

  // Mặt nước: phản chiếu pháo hoa, thành phố và chữ, gợn sóng theo từng dải
  function water(time) {
    const depth = height - horizon;
    const grad = ctx.createLinearGradient(0, horizon, 0, height);
    grad.addColorStop(0, '#141747');
    grad.addColorStop(1, '#05061a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, horizon, width, depth);

    const squash = 0.32; // bóng bị nén lại cho giống nhìn xiên
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, horizon, width, depth);
    ctx.clip();

    ctx.globalAlpha = 0.25;
    ctx.translate(0, horizon);
    ctx.scale(1, -squash);
    ctx.drawImage(sky, 0, -horizon, width, height);
    ctx.restore();

    const band = 4;
    for (let d = 0; d < depth; d += band) {
      const srcY = horizon - (d + band) / squash;
      if (srcY < 0) break;
      const wobble = calm ? 0 : Math.sin(d * 0.35 - time * 2.2) * (1 + d * 0.05);
      ctx.save();
      ctx.globalAlpha = 0.55 * (1 - d / depth);
      ctx.translate(wobble, horizon + d + band);
      ctx.scale(1, -1);
      ctx.drawImage(art,
        0, srcY * dpr, art.width, band / squash * dpr,
        0, 0, width, band);
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(160, 175, 255, .35)';
    ctx.fillRect(0, horizon, width, 1);
  }

  function frame(now) {
    const time = now / 1000;
    if (width && height) {
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(art, 0, 0, width, height);

      ctx.fillStyle = '#fff';
      for (const t of twinkles) {
        const k = calm ? 0 : Math.max(0, Math.sin(time * t.speed + t.phase)) ** 8;
        if (k < 0.05) continue;
        const r = 1 + k * 4;
        ctx.globalAlpha = k;
        ctx.fillRect(t.x - r, t.y - 0.5, r * 2, 1);
        ctx.fillRect(t.x - 0.5, t.y - r, 1, r * 2);
      }
      ctx.globalAlpha = 1;
      water(time);
    }
    requestAnimationFrame(frame);
  }

  addEventListener('resize', build);
  build();
  // vẽ lại khi font tải xong (không có mạng thì dùng font dự phòng)
  document.fonts.load(`80px Lobster`, 'Chúc Mừng Năm Mới 2027').then(build, () => {});
  requestAnimationFrame(frame);

  const letter = document.getElementById('letter');
  document.getElementById('open-letter').addEventListener('click', () => letter.showModal());
})();
