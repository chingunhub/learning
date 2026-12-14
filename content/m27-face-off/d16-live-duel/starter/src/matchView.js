// VFX and sound consume receipts. Neither function writes to the match.
import { card, time } from './card.js';
import { names } from './desk.js';
import { show, animate } from './show.js';
import { timeLeft } from './charge.js';
import { crystal, ring } from './ice.js';
import { waiting } from './packets.js';
import { surge, flourish } from './surge.js';
import { rates } from './splits.js';
import './match.css';

export function theatre(count) {
  return Array.from({ length: count }, () => ({
    ...show(),
    burstAt: -Infinity,
    released: null,
    receipt: null,
    sentAt: -Infinity,
    riseAt: -Infinity,
  }));
}
export function handle(fx, seat, hit, sound, volume = 1) {
  const z = seat.zone;
  const note = hit.note;
  if (hit.sent) {
    fx.sentAt = fx.time;
    fx.sent = hit.sent;
  }
  if (hit.rise) {
    fx.riseAt = fx.time;
    fx.risen = hit.rise;
  }
  fx.receipt = hit;
  if (note) {
    animate(fx, seat.game, 0, note);
    if (volume) {
      sound.hit(note, volume * (z.quarters ? 0.64 : 1));
      if (z.quarters && note.rows) ring(sound, surge(z), volume * 0.86);
    }
  }
  const burst = seat.lastBurst;
  if (!burst || burst === fx.released || burst.at !== hit.at) return;
  fx.released = burst;
  fx.burstAt = fx.time;
  if (volume && burst.lines) {
    const notes = flourish(burst.tier).map((n) => ({ ...n, peak: n.peak * volume }));
    sound.melody(notes);
  }
}

export function drawSeat(canvas, seat, fx, ms, prefs, display = {}) {
  const game = seat.game,
    zone = seat.zone;
  const active = !!zone.quarters,
    age = fx.time - fx.burstAt;
  const incoming = waiting(seat.pending);
  const level = surge(zone).tier;
  const left = timeLeft(zone, ms);
  const finish = display.result;
  const pps = rates(seat.placed, game.lines, ms).pps;
  const hot = fx.time - fx.sentAt < 800;
  const danger = fx.time - fx.riseAt < 730;
  const released = age < 1350 && fx.released?.lines;
  const profile = seat.program?.pick ?? seat.last;
  const style = profile?.style ?? seat.face;
  const color = display.color ?? '#87faee';
  const header = display.name ?? (seat.human ? 'You' : names[seat.face]);
  const metric = active
    ? zone.bank.length + ' ice'
    : hot
      ? '+' + fx.sent
      : seat.stats.sent + ' sent';
  const normal = seat.human
    ? 'Local player'
    : seat.face === 'adaptive'
      ? names[style]
      : names[seat.face];
  const subtitle = active
    ? zone.bank.length + ' banked'
    : incoming
      ? incoming + ' incoming'
      : seat.face === 'adaptive' && !seat.human
        ? normal
        : (display.detail ?? (ms < 450 ? 'Ready' : pps.toFixed(2) + ' PPS'));
  const compact = active
    ? time(left) + ' · ' + incoming + ' in'
    : incoming
      ? incoming + ' incoming'
      : 'Hold ' + (game.hold ?? '–') + ' · Next ' + (game.queue[0] ?? '–');
  const message =
    finish ||
    (game.over
      ? 'Out'
      : released
        ? 'Zone · ' + fx.released.lines + ' banked'
        : danger
          ? 'Rose ' + fx.risen
          : hot
            ? 'Sent ' + fx.sent
            : '');
  card(canvas, game, fx, {
    ...prefs,
    ...(seat.useZone ? crystal(zone, ms, left, level, fx.released, age, prefs.still) : {}),
    face: seat.face,
    specialist: style,
    heading: header,
    subtitle,
    incoming,
    ...(active ? {} : { color }),
    clock: active ? time(left) : seat.stats.sent + ' sent',
    progress: active ? left / (5000 * zone.quarters) : seat.useZone ? zone.charge / 24 : 0,
    right: [
      ['LINES', game.lines],
      ['BLOCKED', seat.stats.cancelled],
      ['INCOMING', incoming, incoming ? '#ff99a4' : undefined],
    ],
    ...(!seat.useZone
      ? {
          left: [
            ['SCORE', game.score],
            ['PIECES', seat.placed],
          ],
        }
      : {}),
    short: metric,
    detail: compact,
    mood:
      game.over || finish === 'Out' || finish === 'Draw'
        ? 'stun'
        : finish
          ? 'win'
          : released
            ? 'bliss'
            : danger
              ? 'stun'
              : null,
    message,
    hint:
      display.hint ??
      (active
        ? 'Stored power · ' + zone.power
        : seat.human
          ? 'C hold · Space drop'
          : profile?.reason
            ? names[style] + ' · ' + profile.reason
            : 'Planning'),
  });
}

// The two paths are clocks. A dot reaches the receiver after 750 match ms.
// Text is confined to the end caps, so attacks never cover a falling piece.
export function relay(canvas, match, still = false) {
  const ctx = canvas.getContext('2d');
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!w || !h) return;
  const dpr = Math.max(1.5, devicePixelRatio || 1);
  const ww = Math.ceil(w * dpr),
    hh = Math.ceil(h * dpr);
  if (ww !== canvas.width || hh !== canvas.height) {
    canvas.width = ww;
    canvas.height = hh;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const [a, b] = match.seats;
  if (!a || !b) return;
  const x1 = 36,
    x2 = w - 36;
  for (let i = 0; i < 2; i++) {
    const source = i ? b : a;
    const target = i ? a : b;
    const accent = i ? '#ffc889' : '#7fead7';
    const start = i ? x2 : x1,
      end = i ? x1 : x2,
      y = i ? h * 0.69 : h * 0.31;
    ctx.strokeStyle = accent + '47';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(start, y);
    ctx.lineTo(end, y);
    ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(end + (i ? 5 : -5), y - 3);
    ctx.lineTo(end, y);
    ctx.lineTo(end + (i ? 5 : -5), y + 3);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.font = 'bold 12px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(waiting(source.pending)), i ? w - 18 : 18, h * 0.5);
    const visible = new Map();
    for (const p of target.pending) {
      if (p.at <= match.ms) continue;
      visible.set(p.at, (visible.get(p.at) ?? 0) + p.lines);
    }
    for (const [at, lines] of visible) {
      const u = still ? 0.5 : 1 - (at - match.ms) / 750;
      const x = start + (end - start) * u;
      ctx.beginPath();
      ctx.moveTo(x - (i ? -1 : 1) * Math.min(Math.abs(start - x), 12 + lines * 2), y);
      ctx.lineTo(x, y);
      ctx.strokeStyle = accent + '99';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(x, y, Math.min(5, 2 + lines * 0.55), 0, 2 * Math.PI);
      ctx.fill();
    }
  }
  const name = 'Incoming ' + waiting(a.pending) + ' left · ' + waiting(b.pending) + ' right';
  if (canvas.getAttribute('aria-label') !== name) canvas.setAttribute('aria-label', name);
}

export function resultName(match, index) {
  if (!match.outcome) return '';
  if (match.outcome.winner === null) return 'Draw';
  return match.outcome.winner === match.seats[index].id ? 'Winner' : 'Out';
}
