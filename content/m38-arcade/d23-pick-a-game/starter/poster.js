// Illustration for the selected game. No physics or decisions happen here.
import { drawAvatar } from '@blockfall/art';

const symbols = {
  sprint: 'M12 6a7.5 7.5 0 1 0 .02 0M10 2h4m-2 0v3m5 2 2-2m-7 9 3-4M3 10H1m2 5H1',
  blitz: 'M14 2 4 14h7l-1 8L21 9h-8Z',
  dig: 'M4 4c9-2 15 4 16 14M16 4 3 19m8-11 4 4',
  survival: 'M3 20h18M3 15l4-4 4 4m2 0 4-4 4 4M6 8l6-6 6 6',
  marathon: 'M2 19 10 5l5 8 3-5 5 11ZM7 10l3 1 2-2',
  free: 'M12 12C8 5 2 6 2 12s6 7 10 0 10-6 10 0-6 7-10 0Z',
  zone: 'M12 2a10 10 0 1 0 .01 0M9 8v8m6-8v8',
  duel: 'M3 6h14l-3-3m3 3-3 4M21 18H7l3-3m-3 3 3 3',
  royale: 'M3 6l4 5 5-8 5 8 4-5-2 11H5ZM6 21h12',
};

export function decorate(list, games) {
  for (const b of list.querySelectorAll('button[data-mode]')) {
    const game = games.find((g) => g.id === b.dataset.mode);
    if (!game) continue;
    b.style.setProperty('--tone', game.color);
    const art = document.createElement('span');
    art.className = 'stamp';
    art.setAttribute('aria-hidden', 'true');
    art.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.85"><path d="' +
      symbols[game.id] +
      '"/></svg>';
    const small = document.createElement('small');
    small.textContent = game.detail;
    b.prepend(art);
    b.append(small);
  }
}

function path(c, points, fill, stroke, line = 1) {
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.closePath();
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.lineWidth = line;
    c.strokeStyle = stroke;
    c.stroke();
  }
}

function orb(c, x, y, r, fill) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
}

function block(c, x, y, w, shade, hue) {
  c.save();
  c.translate(x, y);
  c.scale(w / 50, w / 50);
  c.lineJoin = 'round';
  const sky = c.createLinearGradient(0, -18, 0, 23);
  sky.addColorStop(0, '#fff');
  sky.addColorStop(0.22, hue);
  sky.addColorStop(1, shade);
  path(
    c,
    [
      [0, -18],
      [25, -9],
      [0, 0],
      [-25, -9],
    ],
    sky,
    hue,
  );
  path(
    c,
    [
      [-25, -9],
      [0, 0],
      [0, 28],
      [-25, 19],
    ],
    shade,
    '#eed9ff9c',
  );
  path(
    c,
    [
      [0, 0],
      [25, -9],
      [25, 19],
      [0, 28],
    ],
    '#121e4d',
    hue + 'bd',
  );
  c.globalAlpha = 0.34;
  path(
    c,
    [
      [1, 1],
      [24, -7],
      [24, 16],
      [2, 25],
    ],
    shade,
  );
  c.globalAlpha = 0.58;
  path(
    c,
    [
      [-23, -6],
      [-2, 2],
      [-2, 5],
      [-23, -3],
    ],
    hue,
  );
  path(
    c,
    [
      [0, 0],
      [24, -9],
      [18, -4],
      [0, 2],
    ],
    '#fff',
  );
  c.restore();
}

const cast = [
  ['counter', 'focus', 60, 128, 95, -0.34],
  ['stacker', 'smug', 165, 65, 91, -0.16],
  ['adaptive', 'laugh', 350, 64, 96, 0.21],
  ['perfect', 'bliss', 458, 130, 111, 0.28],
  ['speed', 'hype', 118, 184, 128, -0.25],
  ['master', 'smug', 405, 187, 127, 0.18],
  ['wide', 'win', 259, 149, 202, -0.06],
];
const palette = [
  ['#8751db', '#ecaaff'],
  ['#e8635e', '#ffe991'],
  ['#3973dd', '#6fe6ff'],
];
export function poster(canvas) {
  const c = canvas.getContext('2d');
  const portrait = document.createElement('canvas');
  portrait.width = portrait.height = 300;
  const pen = portrait.getContext('2d');
  const w = 520,
    h = 276;
  const backdrop = document.createElement('canvas');
  canvas.width = backdrop.width = w * 2;
  canvas.height = backdrop.height = h * 2;
  c.scale(2, 2);
  let last = null;

  // Cache the expensive light and distant geometry until the mode changes.
  function horizon({ id, sky, color }) {
    const b = backdrop.getContext('2d');
    b.setTransform(2, 0, 0, 2, 0, 0);
    const light = b.createRadialGradient(w * 0.5, 120, 10, w * 0.5, 126, 307);
    light.addColorStop(0, sky);
    light.addColorStop(0.41, sky);
    light.addColorStop(1, '#0a1230');
    b.fillStyle = light;
    b.fillRect(0, 0, w, h);
    const dusk = b.createLinearGradient(0, 0, 0, h);
    dusk.addColorStop(0, '#110e3a7d');
    dusk.addColorStop(0.57, '#0b123600');
    dusk.addColorStop(1, '#020b2ccc');
    b.fillStyle = dusk;
    b.fillRect(0, 0, w, h);
    b.save();
    b.translate(w / 2, 140);
    b.rotate(-0.32);
    for (let i = 0; i < 38; i++) {
      b.rotate(Math.PI / 19);
      path(
        b,
        [
          [0, 0],
          [360, -2],
          [360, ((i * 17) % 7) + 1],
        ],
        i % 6 === 0 ? '#fffae520' : '#fff4ef0d',
      );
    }
    b.restore();
    const sun = b.createLinearGradient(0, 27, 0, 231);
    sun.addColorStop(0, '#fffdf7');
    sun.addColorStop(0.5, color);
    sun.addColorStop(1, sky + '33');
    b.shadowColor = color;
    b.shadowBlur = 34;
    orb(b, 260, 132, 98, sun);
    b.shadowBlur = 0;
    for (let i = 0; i < 3; i++) {
      b.beginPath();
      b.arc(260, 132, 103 + i * 12, 0, Math.PI * 2);
      b.strokeStyle = [color + 'a5', color + '5a', color + '2c'][i];
      b.lineWidth = i === 1 ? 3 : 1;
      b.stroke();
    }
    for (let i = 0; i < 57; i++) {
      const x = (i * 59) % w,
        y = (i * i * 13 + 17) % 261;
      orb(b, x, y, i % 16 === 0 ? 1.7 : 0.85, '#e6faff82');
    }
    if (id === 'duel' || id === 'royale') return;
    for (let dir of [-1, 1]) {
      b.save();
      b.translate(dir === 1 ? 0 : w, 0);
      b.scale(dir, 1);
      for (let i = 0; i < 4; i++) {
        let rows = 1 + ((13 * i + (dir === 1 ? 2 : 0)) % 4);
        if (id === 'marathon') rows = dir === 1 ? 5 - i : i + 1;
        if (id === 'dig') rows = 2;
        if (id === 'survival') rows = 5 - (i % 2);
        for (let j = rows - 1; j >= 0; j--) {
          const colors =
            id === 'dig' && j < 1
              ? ['#4d5982', '#b1daf9']
              : j % 3
                ? palette[(i + j + 4 + dir) % 3]
                : [sky, color];
          block(b, 5 + 44 * i, 258 + i * 13 - j * 48, 88, ...colors);
        }
      }
      b.restore();
    }
  }
  function head(id, mood, x, y, size, angle, time, at, still) {
    drawAvatar(pen, id, { mood, since: at, level: 0.74 }, time, x > w / 2 + 10 ? -1 : 1, still);
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.drawImage(portrait, -size / 2, -size / 2, size, size);
    c.restore();
  }
  return (game, time, start, still) => {
    if (last !== game.id) {
      horizon(game);
      last = game.id;
    }
    const phase = still ? 4 : time / 1000;
    const t = still ? 1 : Math.min(1, (time - start) / 380);
    const jump = 1 - (1 - t) ** 3;
    const lift = still ? 0 : Math.sin(phase * 2.45) * 4.8;
    c.drawImage(backdrop, 0, 0, w, h);
    if (game.id === 'royale') {
      for (const [id, mood, x, y, r, angle] of cast) {
        head(
          id,
          mood,
          x,
          y + lift * Math.cos(x) + (1 - jump) * 17,
          r * (0.85 + 0.15 * jump),
          angle,
          phase,
          still ? 1 : start / 1000,
          still,
        );
      }
    } else if (game.id === 'duel') {
      head('master', 'smug', 133, 140 + lift, 235, -0.09, phase, still ? 1 : start / 1000, still);
      head('perfect', 'focus', 388, 131 - lift, 216, 0.11, phase, still ? 1 : start / 1000, still);
      path(
        c,
        [
          [293, 38],
          [239, 143],
          [263, 143],
          [230, 234],
          [291, 122],
          [269, 122],
        ],
        '#fff6c9',
        '#f9b255',
        2,
      );
    } else {
      head(
        game.face,
        game.mood,
        260,
        136 + lift + (1 - jump) * 25,
        257 * (0.86 + 0.14 * jump),
        -0.055 + lift * 0.006,
        phase,
        still ? 1 : start / 1000,
        still,
      );
    }
    if (game.id !== 'royale') {
      for (let i = 0; i < 6; i++) {
        const side = i % 2 ? 1 : -1;
        const x = 260 + side * [123, 139, 188, 201, 249, 245][i];
        const y = [57, 193, 122, 58, 53, 126][i] + (still ? 0 : 7 * Math.sin(i * 5 + phase * 2));
        c.save();
        c.translate(x, y);
        c.rotate(side * 0.32 + (still ? 0 : Math.sin(i + phase) * 0.22));
        block(
          c,
          0,
          0,
          [25, 34, 18, 39, 24, 15][i],
          ...(i % 2 === 0 ? [game.sky, game.color] : palette[i % 3]),
        );
        c.restore();
      }
    }
  };
}
