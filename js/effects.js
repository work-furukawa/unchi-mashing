// うんちの絵と、弾け飛ぶ演出。画面全体を覆う1枚の canvas に描く。
window.Effects = (function () {
  'use strict';

  const MAX_ITEMS = 240;
  const GRAVITY = 1500;
  const SPRITE_SIZE = 256;
  // tier ごとの見た目（通常 / 10の倍数 / 100の倍数）
  const TIERS = [
    { size: 92, pieces: 6, speed: 430, body: '#9a5a2c', shade: '#7c4420', light: '#c98a55' },
    { size: 150, pieces: 11, speed: 580, body: '#ff7fa3', shade: '#e95a85', light: '#ffc2d3' },
    { size: 250, pieces: 24, speed: 820, body: '#ffc928', shade: '#eda400', light: '#fff0a8' },
  ];
  const INK = '#43200f';
  const NUMBER_SIZE = [0, 76, 140];
  const NUMBER_RISE = 40;

  const canvas = document.getElementById('effects');
  const g = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const sprites = TIERS.map((_, tier) => {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = SPRITE_SIZE;
    paintPoop(sprite.getContext('2d'), SPRITE_SIZE, tier);
    return sprite;
  });

  let items = [];
  let running = false;
  let last = 0;

  // 100x100 の座標で描いて size に拡大する
  function paintPoop(c, size, tier) {
    const { body, shade, light } = TIERS[tier];
    c.save();
    c.scale(size / 100, size / 100);
    c.lineJoin = c.lineCap = 'round';

    const shape = new Path2D();
    shape.moveTo(20, 91);
    shape.bezierCurveTo(1, 91, 1, 66, 18, 65);
    shape.bezierCurveTo(9, 53, 17, 43, 29, 43);
    shape.bezierCurveTo(23, 31, 33, 26, 43, 24);
    shape.bezierCurveTo(52, 22, 54, 15, 48, 7);
    shape.bezierCurveTo(67, 9, 76, 25, 69, 42);
    shape.bezierCurveTo(84, 43, 90, 54, 82, 65);
    shape.bezierCurveTo(99, 66, 99, 91, 80, 91);
    shape.closePath();

    c.fillStyle = body;
    c.fill(shape);

    c.save();
    c.clip(shape);
    c.strokeStyle = shade;
    c.lineWidth = 5;
    for (const [x1, y1, cy, x2, y2] of [[27, 43, 52, 71, 41], [16, 65, 76, 84, 64]]) {
      c.beginPath();
      c.moveTo(x1, y1);
      c.quadraticCurveTo(50, cy, x2, y2);
      c.stroke();
    }
    c.strokeStyle = light;
    c.lineWidth = 4.5;
    for (const [x1, y1, x2, y2] of [[36, 32, 42, 30], [21, 53, 25, 49], [12, 77, 17, 72]]) {
      c.beginPath();
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
      c.stroke();
    }
    c.restore();

    c.strokeStyle = INK;
    c.lineWidth = 4;
    c.stroke(shape);

    for (const x of [38, 62]) {
      c.fillStyle = '#fff';
      c.beginPath();
      c.ellipse(x, 58, 7.5, 9, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = INK;
      c.beginPath();
      c.ellipse(x, 59, 4.4, 5.8, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(x + 1.6, 56.5, 1.7, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = INK;
    c.beginPath();
    c.moveTo(42, 72);
    c.quadraticCurveTo(50, 74, 58, 72);
    c.quadraticCurveTo(57, 84, 50, 84);
    c.quadraticCurveTo(43, 84, 42, 72);
    c.fill();
    c.restore();
  }

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  // number を渡すと、10・100の倍数の大きい数字も一緒に飛び出す。
  // 数字は回数表示と重ならないよう、numberTop より下に出す
  function burst(x, y, tier, number, numberTop = 0) {
    const look = TIERS[tier];
    const calm = reducedMotion.matches;
    items.push({ kind: 'pop', tier, x, y, size: look.size, age: 0, life: calm ? 0.3 : 0.26 + tier * 0.14 });

    const pieces = calm ? 0 : look.pieces;
    for (let i = 0; i < pieces; i++) {
      const angle = ((i + Math.random()) / pieces) * Math.PI * 2;
      const speed = look.speed * (0.5 + Math.random() * 0.7);
      items.push({
        kind: 'piece', tier, x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 320,
        size: look.size * (0.2 + Math.random() * 0.2),
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 16,
        age: 0,
        life: 0.7 + Math.random() * 0.35 + tier * 0.15,
      });
    }

    if (tier > 0 && number !== undefined) {
      const text = String(number);
      const size = Math.min(NUMBER_SIZE[tier], window.innerWidth * 0.34);
      // 端をタップしても数字が画面からはみ出さないようにする
      const half = Math.min(size * text.length * 0.38, window.innerWidth / 2);
      items.push({
        kind: 'number', tier, text, size,
        x: Math.min(Math.max(x, half), window.innerWidth - half),
        y: Math.max(y - look.size * 0.5, numberTop + size * 0.6 + NUMBER_RISE),
        age: 0, life: 0.8 + tier * 0.3,
      });
    }

    if (items.length > MAX_ITEMS) {
      let excess = items.length - MAX_ITEMS;
      items = items.filter((item) => item.kind !== 'piece' || excess-- <= 0);
    }
    if (!running) {
      running = true;
      last = performance.now();
      requestAnimationFrame(frame);
    }
  }

  function drawItem(item) {
    const t = item.age / item.life;
    g.save();
    g.translate(item.x, item.y);
    if (item.kind === 'pop') {
      // ふくらんで消える
      const scale = 0.75 + 0.55 * (1 - (1 - t) ** 3);
      g.globalAlpha = 1 - t ** 3;
      g.scale(scale, scale);
      g.drawImage(sprites[item.tier], -item.size / 2, -item.size / 2, item.size, item.size);
    } else if (item.kind === 'piece') {
      g.globalAlpha = Math.min(1, (1 - t) * 3);
      g.rotate(item.angle);
      g.drawImage(sprites[item.tier], -item.size / 2, -item.size / 2, item.size, item.size);
    } else {
      const grow = Math.min(1, t * 6);
      const scale = reducedMotion.matches ? 1 : 0.5 + 0.5 * grow + 0.2 * Math.sin(grow * Math.PI);
      g.globalAlpha = Math.min(1, (1 - t) * 3);
      g.translate(0, reducedMotion.matches ? 0 : -NUMBER_RISE * t);
      g.scale(scale, scale);
      g.font = `${item.size}px ${getComputedStyle(document.body).fontFamily}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      g.lineWidth = item.size * 0.2;
      g.strokeStyle = INK;
      g.strokeText(item.text, 0, 0);
      g.fillStyle = item.tier === 2 ? '#ffe04a' : '#ffd1de';
      g.fillText(item.text, 0, 0);
    }
    g.restore();
  }

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    g.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (const item of items) {
      item.age += dt;
      if (item.kind === 'piece') {
        item.vy += GRAVITY * dt;
        item.x += item.vx * dt;
        item.y += item.vy * dt;
        item.angle += item.spin * dt;
      }
    }
    items = items.filter((item) => item.age < item.life);
    // 数字がうんちに隠れないよう最後に描く
    for (const item of items) if (item.kind !== 'number') drawItem(item);
    for (const item of items) if (item.kind === 'number') drawItem(item);

    running = items.length > 0;
    if (running) requestAnimationFrame(frame);
  }

  function clear() {
    items = [];
  }

  // 画面に置く静止画のうんち
  function drawPoop(target, tier) {
    const c = target.getContext('2d');
    c.clearRect(0, 0, target.width, target.height);
    paintPoop(c, target.width, tier);
  }

  window.addEventListener('resize', resize);
  resize();

  return { burst, clear, drawPoop };
})();
