// Điều khiển 5 màn và hẹn giờ chuyển màn
(() => {
  'use strict';

  /* ✏️ CHỈNH THỜI GIAN VÀ NỘI DUNG Ở ĐÂY (đơn vị: giây) */
  const CONFIG = {
    storyReadSeconds: 5,     // màn 1: gõ xong mỗi câu thì dừng chừng này để đọc
    seasonSeconds: 6,        // màn 2: mỗi mùa mở ra
    newYearSeconds: 15,      // màn 4
    story: [
      '4 mùa đã trôi qua, chúng ta đã cùng nhau trải qua biết bao kỷ niệm.',
      'Nhớ lại những ngày đầu gặp gỡ còn xa lạ.',
      'Từ nhầm lẫn, bối rối ngày hôm ấy, chúng ta đã làm quen và trở nên thân thiết hơn qua những chuyến đi.',
      'Và 4 mùa chúng ta cùng nhau đi qua, đều để lại những kỷ niệm thật đẹp, khó quên.',
    ],
    photoSeconds: 5,         // màn 3: mỗi lượt ảnh
    // màn 3 chiếu lần lượt: nhóm ảnh (tối đa 4 tấm trong media/photos) hoặc video
    album: [
      { photos: [32, 1, 2], caption: 'Sinh nhật thật vui' },
      { photos: [3, 7, 6, 14], caption: 'Phố núi se lạnh' },
      { photos: [4, 5], caption: 'Tuyết rơi, nắng cũng rơi' },
      { photos: [37, 36, 30], caption: 'Rong ruổi miền núi cao' },
      { photos: [29, 9, 11, 13], caption: 'Băng rừng lội suối' },
      { photos: [38, 39, 40, 41], caption: 'Cát Tiên xanh mát' },
      { video: 'media/clip-1.mp4', caption: 'Những buổi chơi cười không ngớt' },
      { photos: [16, 18, 22, 34], caption: 'Biển gọi tên tụi mình' },
      { photos: [19, 8, 15, 23], caption: 'Đi đâu cũng có nhau' },
      { video: 'media/clip-2.mp4', caption: 'Những chuyến đi cùng nhau' },
      { photos: [25, 26, 27, 28], caption: 'Ăn cùng nhau là vui nhất' },
      { photos: [20, 21, 24], caption: 'Mái nhà thứ hai' },
      { photos: [35, 10, 12], caption: 'Nắng xinh, hoa cũng xinh' },
      { photos: [17, 33, 42, 43], caption: 'Và còn thật nhiều kỷ niệm nữa…' },
    ],
  };

  const $ = (sel, root = document) => root.querySelector(sel);

  /* ---------- Màn 1 ---------- */
  const saigon = {
    el: $('#s-saigon'),
    duration: CONFIG.story.reduce((sum, line) => sum + line.length / 30 + CONFIG.storyReadSeconds, 0),
    draw() { PAINT.saigon($('.art', this.el)); },
    enter() { this.draw(); FX.set('hoa'); },
    tick(t) {
      let i = 0, start = 0; // câu dài được thời gian dài hơn
      const lasts = n => CONFIG.story[n].length / 30 + CONFIG.storyReadSeconds;
      while (i < CONFIG.story.length - 1 && t >= start + lasts(i)) start += lasts(i++);
      const chars = Math.floor((t - start) * 30); // hiệu ứng gõ chữ
      const text = CONFIG.story[i].slice(0, chars);
      const box = $('.story', this.el);
      if (box.textContent !== text) box.textContent = text;
    },
  };

  /* ---------- Màn 2 ---------- */
  const SEASONS = [
    { name: 'Xuân', desc: 'Sài Gòn vào xuân, phố hoa rực rỡ, cũng là lần đầu gặp gỡ.', art: 'spring', fx: 'dao' },
    { name: 'Hạ', desc: 'Hè về Kỳ Co, biển xanh cát trắng, lòng dập dìu cơn sóng vỗ.', art: 'summer', fx: 'sun' },
    { name: 'Thu', desc: 'Thu về Hà Giang, nỗi nhớ chìm trong sương khói mơ màng.', art: 'autumn', fx: 'leaves' },
    { name: 'Đông', desc: 'Đà Lạt se lạnh, nhưng thật ấm áp vì được ở bên cạnh nhau.', art: 'winter', fx: 'mist' },
  ];
  const cards = SEASONS.map((s, i) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'card';
    card.innerHTML = `<span class="name">${s.name}</span><span class="desc">${s.desc}</span>`;
    card.addEventListener('click', () => { elapsed = i * CONFIG.seasonSeconds; });
    $('.cards').append(card);
    return card;
  });
  const seasons = {
    el: $('#s-seasons'),
    duration: SEASONS.length * CONFIG.seasonSeconds,
    open: -1,
    // tranh SVG tự co giãn nên thẻ chỉ vẽ một lần; nền trang vẽ lại khi đổi cỡ
    draw() {
      SEASON_ART.backdrop($('.art', this.el), 900 * innerWidth / innerHeight);
      cards.forEach((card, i) => {
        if (!card.querySelector('.season-art')) card.prepend(SEASON_ART.card(SEASONS[i].art));
      });
    },
    enter() { this.open = -1; this.draw(); },
    tick(t) {
      const i = Math.min(SEASONS.length - 1, Math.floor(t / CONFIG.seasonSeconds));
      if (i === this.open) return;
      this.open = i;
      cards.forEach((c, j) => {
        c.classList.toggle('open', j === i);
        c.setAttribute('aria-pressed', j === i);
      });
      FX.set(SEASONS[i].fx);
    },
  };

  /* ---------- Màn 3: ảnh xen video ---------- */
  const player = $('#s-video video');
  const board = $('#s-video .board');
  const photosEl = $('#s-video .photos');
  const playButton = $('#play-video');
  const soundButton = $('#sound');
  const photoSrc = n => `media/photos/p${String(n).padStart(2, '0')}.jpg`;
  let item = 0;
  let itemStart = 0;

  const showing = () => current === SCENES.indexOf(album);

  function play() {
    player.play().then(() => { playButton.hidden = true; }, () => {
      // trình duyệt chặn tự phát: đưa nút để người xem bấm
      if (showing() && !paused && CONFIG.album[item].video) playButton.hidden = false;
    });
  }
  function show(i) {
    item = i;
    itemStart = elapsed;
    const entry = CONFIG.album[i];
    player.pause();
    player.hidden = !entry.video;
    photosEl.hidden = !!entry.video;
    soundButton.hidden = !entry.video;
    playButton.hidden = true;
    $('#s-video .caption').textContent = entry.caption;
    board.classList.remove('enter');
    void board.offsetWidth; // chạy lại hiệu ứng
    board.classList.add('enter');
    if (entry.video) {
      photosEl.innerHTML = '';
      player.src = entry.video;
      if (!paused) play();
    } else {
      photosEl.dataset.count = entry.photos.length;
      photosEl.innerHTML = entry.photos.map((n, j) =>
        `<figure style="--tilt:${[-3, 2.5, -1.5, 3][j % 4]}deg;animation-delay:${j * .25}s"><img src="${photoSrc(n)}" alt="Ảnh kỷ niệm: ${entry.caption}"></figure>`).join('');
    }
    // tải trước lượt kế tiếp
    CONFIG.album[i + 1]?.photos?.forEach(n => { new Image().src = photoSrc(n); });
  }
  function nextItem() {
    if (!showing()) return;
    if (item + 1 < CONFIG.album.length) show(item + 1);
    else go(current + 1);
  }
  player.addEventListener('ended', nextItem);
  player.addEventListener('error', () => {
    $('#s-video .caption').textContent = 'Không mở được video này';
    const failed = item;
    setTimeout(() => { if (item === failed) nextItem(); }, 2500);
  });
  playButton.addEventListener('click', play);
  soundButton.addEventListener('click', () => {
    player.muted = !player.muted;
    soundButton.textContent = player.muted ? '🔇 Bật tiếng' : '🔊 Tắt tiếng';
  });
  const album = {
    el: $('#s-video'),
    duration: null, // theo số lượt ảnh và độ dài video
    draw() { PAINT.album($('.art', this.el)); },
    enter() { this.draw(); FX.set('petals'); show(0); },
    leave() { player.pause(); },
    tick(t) {
      if (!CONFIG.album[item].video && t - itemStart >= CONFIG.photoSeconds) nextItem();
    },
    progress() {
      const part = CONFIG.album[item].video
        ? (player.duration ? player.currentTime / player.duration : 0)
        : (elapsed - itemStart) / CONFIG.photoSeconds;
      return (item + Math.min(1, part)) / CONFIG.album.length;
    },
  };

  /* ---------- Màn 4 (xem newyear.js) ---------- */
  const newyear = {
    el: $('#s-newyear'),
    duration: CONFIG.newYearSeconds,
    draw: () => NEWYEAR.build(),
    enter() { FX.set(null); NEWYEAR.start(); },
    tick: t => NEWYEAR.frame(t),
  };

  /* ---------- Màn 5 ---------- */
  const wishDialog = $('#wish');
  const getButton = $('#get-lixi');
  let wishes = [];
  let opened = new Set();

  function drawEnvelopes() {
    $('.envelopes').innerHTML = wishes
      .map((_, i) => `<span class="env${opened.has(i) ? ' opened' : ''}" style="animation-delay:-${i * .35}s">${i + 1}</span>`)
      .join('');
    const left = wishes.length - opened.size;
    $('.count').textContent = left ? `Còn ${left}/${wishes.length} bao lì xì` : `Bạn đã nhận đủ ${wishes.length} bao lì xì!`;
    getButton.textContent = left ? '🧧 Nhận lì xì' : '↻ Nhận lại từ đầu';
    getButton.disabled = !wishes.length;
  }
  getButton.addEventListener('click', () => {
    if (opened.size === wishes.length) { opened = new Set(); drawEnvelopes(); return; }
    const remaining = wishes.map((_, i) => i).filter(i => !opened.has(i));
    const i = remaining[Math.floor(Math.random() * remaining.length)];
    opened.add(i);
    drawEnvelopes();
    $('#wish-title').textContent = `Lì xì số ${i + 1}`;
    $('#wish-text').textContent = wishes[i].content;
    wishDialog.showModal();
    FX.burst(innerWidth * .3, innerHeight * .3);
    FX.burst(innerWidth * .7, innerHeight * .25);
  });

  // Mỗi object trong lixi.js là một bao lì xì (nạp bằng thẻ script nên mở file trực tiếp vẫn được)
  wishes = (window.LIXI || []).filter(w => w && w.content);
  drawEnvelopes();
  if (!wishes.length) $('.count').textContent = 'Chưa đọc được lời chúc trong lixi.js.';

  const dongthap = {
    el: $('#s-dongthap'),
    duration: null, // màn cuối, không tự chuyển
    draw() { PAINT.dongthap($('.art', this.el)); },
    enter() { this.draw(); FX.set('lotus'); },
    progress: () => 1,
  };

  /* ---------- Bộ chuyển màn ---------- */
  const intro = $('#intro');
  const SCENES = [saigon, seasons, album, newyear, dongthap];
  const pauseButton = $('#pause');
  const bar = $('.progress i');
  let current = -1;
  let elapsed = 0;
  let paused = false;
  let last = performance.now();

  const dots = SCENES.map((s, i) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.setAttribute('aria-label', `Màn ${i + 1}: ${s.el.getAttribute('aria-label')}`);
    dot.addEventListener('click', () => go(i));
    $('.dots').append(dot);
    return dot;
  });

  function go(i) {
    const next = (i + SCENES.length) % SCENES.length;
    const old = SCENES[current];
    if (old) { old.el.classList.remove('active'); old.leave?.(); }
    current = next;
    elapsed = 0;
    const scene = SCENES[current];
    scene.el.classList.add('active');
    scene.enter?.();
    scene.tick?.(0);
    dots.forEach((d, j) => d.toggleAttribute('aria-current', j === current));
  }

  function setPaused(value) {
    paused = value;
    pauseButton.textContent = paused ? '▶' : '❚❚';
    pauseButton.setAttribute('aria-label', paused ? 'Tiếp tục' : 'Tạm dừng');
    if (SCENES[current] === album && CONFIG.album[item].video) paused ? player.pause() : play();
  }

  function loop(now) {
    const dt = Math.min(Math.max((now - last) / 1000, 0), .25);
    last = now;
    const scene = SCENES[current];
    if (!paused) elapsed += dt;
    scene.tick?.(elapsed);
    const part = scene.progress ? scene.progress() : elapsed / scene.duration;
    bar.style.width = `${Math.min(1, part) * 100}%`;
    if (scene.duration && elapsed >= scene.duration) go(current + 1);
    requestAnimationFrame(loop);
  }

  $('#prev').addEventListener('click', () => go(current - 1));
  $('#next').addEventListener('click', () => go(current + 1));
  pauseButton.addEventListener('click', () => setPaused(!paused));
  addEventListener('keydown', e => {
    if (wishDialog.open || intro.open) return;
    if (e.key === 'ArrowRight') go(current + 1);
    if (e.key === 'ArrowLeft') go(current - 1);
  });
  let resizeTimer = 0;
  addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => SCENES[current].draw?.(), 150);
  });

  /* ---------- Nhạc nền (media/nhac.mp3) ---------- */
  const music = $('#music');
  const musicButton = $('#music-toggle');
  let musicOff = false; // người xem đã tự tắt
  const startMusic = () => { if (!musicOff && music.paused) music.play().catch(() => {}); };
  const syncMusicButton = () => {
    const on = !music.paused;
    musicButton.textContent = on ? '🔊' : '🔇';
    musicButton.setAttribute('aria-label', on ? 'Tắt nhạc' : 'Bật nhạc');
    musicButton.setAttribute('aria-pressed', on);
  };
  // video màn 3 có tiếng thì nhạc nhỏ lại
  const duck = () => { music.volume = !player.paused && !player.muted ? .12 : .7; };
  ['play', 'pause', 'volumechange', 'emptied'].forEach(type => player.addEventListener(type, duck));
  music.addEventListener('play', syncMusicButton);
  music.addEventListener('pause', syncMusicButton);
  musicButton.addEventListener('click', () => {
    musicOff = !music.paused;
    if (musicOff) music.pause(); else startMusic();
  });
  // trình duyệt chặn tự phát: bắt đầu ở lần bấm / gõ phím đầu tiên
  ['click', 'keydown'].forEach(type => addEventListener(type, e => { if (!musicButton.contains(e.target)) startMusic(); }));
  duck();
  startMusic();

  // có thể mở thẳng một màn: index.html#5
  go(Math.min(SCENES.length, Math.max(1, parseInt(location.hash.slice(1), 10) || 1)) - 1);
  requestAnimationFrame(loop);

  // màn chào: một lần bấm để trình duyệt cho phát nhạc, rồi trình chiếu từ đầu
  setPaused(true);
  intro.showModal();
  intro.addEventListener('cancel', e => e.preventDefault());
  $('#start').addEventListener('click', () => {
    if (intro.classList.contains('opening')) return;
    startMusic(); // phải gọi ngay trong lần bấm thì trình duyệt mới cho phát
    const open = () => {
      intro.close();
      setPaused(false);
      go(current);
      FX.burst(innerWidth * .3, innerHeight * .35);
      FX.burst(innerWidth * .7, innerHeight * .3);
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { open(); return; }
    intro.classList.add('opening');
    setTimeout(open, 2600); // khớp với thời lượng hiệu ứng mở trong style.css
  });
})();
