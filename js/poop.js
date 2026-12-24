// うんちの絵。100x100 の座標で描き、canvas の大きさに合わせて拡大する。
window.Poop = (function () {
  'use strict';

  const INK = '#43200f';
  const HAIR = '#ffe49a';
  // tier ごとの色（通常 / 10の倍数 / 100の倍数）
  const COLORS = [
    { body: '#9a5a2c', shade: '#7c4420', light: '#c98a55' },
    { body: '#ff7fa3', shade: '#e95a85', light: '#ffc2d3' },
    { body: '#ffc928', shade: '#eda400', light: '#fff0a8' },
  ];

  const BODY = new Path2D(
    'M20 91C1 91 1 66 18 65C9 53 17 43 29 43C23 31 33 26 43 24C52 22 54 15 48 7' +
    'C67 9 76 25 69 42C84 43 90 54 82 65C99 66 99 91 80 91Z',
  );

  // --- 描画の部品 ---

  function fill(c, path, color) {
    c.fillStyle = color;
    c.fill(typeof path === 'string' ? new Path2D(path) : path);
  }

  function stroke(c, path, color, width) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke(typeof path === 'string' ? new Path2D(path) : path);
  }

  function outlined(c, path, color, width = 3) {
    fill(c, path, color);
    stroke(c, path, INK, width);
  }

  function oval(x, y, rx, ry = rx) {
    const path = new Path2D();
    path.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    return path;
  }

  function eyes(c) {
    for (const x of [38, 62]) {
      fill(c, oval(x, 58, 7.5, 9), '#fff');
      fill(c, oval(x, 59, 4.4, 5.8), INK);
      fill(c, oval(x + 1.6, 56.5, 1.7), '#fff');
    }
  }

  function smile(c) {
    fill(c, 'M42 72Q50 74 58 72Q57 84 50 84Q43 84 42 72Z', INK);
  }

  function body(c, { body: base, shade, light }) {
    fill(c, BODY, base);
    c.save();
    c.clip(BODY);
    stroke(c, 'M27 43Q50 52 71 41M16 65Q50 76 84 64', shade, 5);
    stroke(c, 'M36 32L42 30M21 53L25 49M12 77L17 72', light, 4.5);
    c.restore();
    stroke(c, BODY, INK, 4);
  }

  // --- デザイン。back は体の後ろ、front は体の手前に描く ---

  const DESIGNS = {
    normal: {
      front(c) {
        eyes(c);
        smile(c);
      },
    },

    // はちまき、黒ぶちメガネ、ペンライト
    otaku: {
      back(c) {
        outlined(c, 'M70 33L90 25L87 34L94 41L71 40Z', '#e8364f');
      },
      front(c) {
        c.save();
        c.clip(BODY);
        outlined(c, 'M20 31Q50 41 80 28L80 39Q50 52 20 42Z', '#e8364f');
        c.restore();
        fill(c, oval(49, 40.5, 4), '#fff');
        stroke(c, BODY, INK, 4);

        eyes(c);
        const frames = new Path2D();
        frames.roundRect(26, 48, 21, 20, 4);
        frames.roundRect(53, 48, 21, 20, 4);
        fill(c, frames, 'rgba(190, 235, 255, 0.35)');
        stroke(c, frames, '#15151c', 4);
        stroke(c, 'M47 55H53M26 54L15 51M74 54L85 51', '#15151c', 4);
        stroke(c, 'M30 58L36 52M57 58L63 52', '#fff', 2.5);
        fill(c, oval(24, 73, 5, 3), 'rgba(255, 90, 110, 0.55)');
        fill(c, oval(76, 73, 5, 3), 'rgba(255, 90, 110, 0.55)');
        smile(c);

        stroke(c, 'M89 84L93 53', INK, 11);
        stroke(c, 'M90 76L93 53', '#4df0ff', 6);
        stroke(c, 'M91.2 70L93 56', '#e9feff', 2);
        stroke(c, 'M89 84L89.6 79', '#fff', 6);
      },
    },

    // 明るいツインテール、つけまつげ、ハイビスカス
    gal: {
      back(c) {
        for (const side of [1, -1]) {
          c.save();
          if (side < 0) {
            c.translate(100, 0);
            c.scale(-1, 1);
          }
          outlined(c, 'M34 27C22 14 5 21 6 35C7 44 1 48 3 57C5 64 1 68 5 76C12 74 17 68 15 60C22 55 18 49 22 44C27 42 32 38 34 27Z', HAIR);
          fill(c, 'M4.2 66C3 69 4 72 5.8 74C11 72 14.5 68 14 63Z', '#ff8fc0');
          stroke(c, 'M26 25C16 24 13 31 14 38C14 45 9 49 10 56', '#e8bd5c', 2);
          c.restore();
        }
      },
      front(c) {
        // うんちの巻きを隠さないよう、前髪は上の段だけにかける
        c.save();
        c.clip(BODY);
        outlined(c, 'M20 24L45 22Q60 22 80 20L80 44Q68 42 62 31Q50 46 20 46Z', HAIR);
        stroke(c, 'M34 39Q46 36 54 28M70 36Q67 32 65 28', '#e8bd5c', 2);
        c.restore();
        stroke(c, BODY, INK, 4);

        for (const [x, side] of [[38, -1], [62, 1]]) {
          fill(c, oval(x, 53, 10, 7), '#c79bff');
          fill(c, oval(x, 58, 8, 9.5), '#fff');
          fill(c, oval(x, 59, 5.6, 7), '#3f8fd0');
          fill(c, oval(x, 59.5, 3.2, 4.4), INK);
          fill(c, oval(x + 2, 56, 2.1), '#fff');
          fill(c, oval(x - 2, 62, 1.2), '#fff');
          stroke(c, `M${x - side * 8} 55Q${x} 45 ${x + side * 9} 55`, INK, 3.4);
          stroke(c, `M${x + side * 8} 53L${x + side * 13} 49M${x + side * 5} 50L${x + side * 9} 45`, INK, 2.2);
        }
        fill(c, oval(27, 71, 6, 3.4), 'rgba(255, 70, 140, 0.55)');
        fill(c, oval(73, 71, 6, 3.4), 'rgba(255, 70, 140, 0.55)');
        outlined(c, 'M41 75Q46 71 50 74Q54 71 59 75Q50 87 41 75Z', '#ff3f86', 2);
        stroke(c, 'M44 76Q50 78 56 76', '#fff', 1.6);

        for (let i = 0; i < 5; i++) {
          const angle = (i / 5) * Math.PI * 2 - Math.PI / 2;
          outlined(c, oval(73 + Math.cos(angle) * 6, 29 + Math.sin(angle) * 6, 4.8), '#ff4f9a', 2);
        }
        fill(c, oval(73, 29, 6), '#ff4f9a');
        fill(c, oval(73, 29, 2.8), '#ffe14a');
      },
    },

    // 白髪、丸メガネ、ひげ、つえ
    elder: {
      front(c) {
        for (const [x, y, r] of [[27, 38, 6.5], [23, 45, 6], [73, 36, 6.5], [77, 44, 6]]) {
          stroke(c, oval(x, y, r), INK, 5);
        }
        for (const [x, y, r] of [[27, 38, 6.5], [23, 45, 6], [73, 36, 6.5], [77, 44, 6]]) {
          fill(c, oval(x, y, r), '#f4f4f0');
        }
        stroke(c, 'M40 32Q49 35 58 31M42 38Q50 41 59 37', 'rgba(67, 32, 15, 0.6)', 2);

        // 細めた目と、下がった太い眉
        stroke(c, 'M31 61Q38 54 45 61M55 61Q62 54 69 61', INK, 3.4);
        for (const color of [INK, '#f4f4f0']) {
          stroke(c, 'M28 53Q34 46 43 48M72 53Q66 46 57 48', color, color === INK ? 9 : 5);
        }
        const glasses = new Path2D(oval(38, 62, 9.5));
        glasses.addPath(oval(62, 62, 9.5));
        fill(c, glasses, 'rgba(255, 255, 255, 0.25)');
        stroke(c, glasses, '#c9a227', 2.4);
        stroke(c, 'M47.5 61Q50 58 52.5 61', '#c9a227', 2.4);

        outlined(c, 'M40 80Q50 84 60 80Q59 95 50 98Q41 95 40 80Z', '#f4f4f0', 2.6);
        fill(c, 'M44 78Q50 80 56 78Q55 84 50 84Q45 84 44 78Z', INK);
        outlined(c, 'M50 72Q41 70 31 80Q42 83 50 77Q58 83 69 80Q59 70 50 72Z', '#f4f4f0', 2.6);

        const cane = 'M91 96V63Q91 55 84 55Q78 55 78 61';
        stroke(c, cane, INK, 8);
        stroke(c, cane, '#d79a55', 4);
      },
    },
  };

  function draw(canvas, tier, design) {
    const c = canvas.getContext('2d');
    const { back, front } = DESIGNS[design];
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.save();
    c.scale(canvas.width / 100, canvas.height / 100);
    c.lineJoin = c.lineCap = 'round';
    back?.(c);
    body(c, COLORS[tier]);
    front(c);
    c.restore();
  }

  return { draw };
})();
