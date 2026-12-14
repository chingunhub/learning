import { drawAvatar } from '@blockfall/art';
import { el } from './wire.js';
import { node, action } from './profiles.js';

export function picker(api) {
  const { cast, suggestion } = api.parts.stickers;
  const buttons = new Map();
  const { panel } = api.chat;
  const film = new Map();
  let round = 0,
    lastTick = -1;
  let screen = [],
    loop = 0;
  function paint(canvas, item, t, still) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawAvatar(
      ctx,
      item.face,
      { mood: item.mood, since: 0, beat: { kind: 'win', power: 0.9, at: 0 } },
      t,
      1,
      still,
    );
  }
  function preview(canvas, item) {
    if (api.ui.prefs().still || !panel.open) return;
    screen = screen.filter((a) => a.canvas !== canvas && a.canvas.isConnected);
    screen.push({ canvas, item, start: performance.now() });
    if (!loop) loop = requestAnimationFrame(frame);
  }
  function frame(now) {
    loop = 0;
    if (!panel.open || api.ui.prefs().still) {
      screen = [];
      return;
    }
    screen = screen.filter(({ canvas, item, start }) => {
      const t = (now - start) / 1000;
      if (!canvas.isConnected) return false;
      paint(canvas, item, t < 1.1 ? t : 0.35, t >= 1.1);
      return t < 1.1;
    });
    if (screen.length) loop = requestAnimationFrame(frame);
  }
  function badge(item) {
    const canvas = node('canvas');
    canvas.width = canvas.height = 150;
    canvas.setAttribute('aria-hidden', 'true');
    paint(canvas, item, 0.35, true);
    return canvas;
  }
  for (const item of cast) {
    const b = action('', () => api.chat.post({ type: 'sticker', id: item.id }));
    b.title = item.label;
    b.setAttribute('aria-label', item.label);
    b.dataset.face = item.id;
    const canvas = badge(item);
    b.append(canvas);
    b.onpointerenter = b.onfocus = () => preview(canvas, item);
    buttons.set(item.id, b);
    el('faces').append(b);
  }
  return {
    renderBody(row, body) {
      if (body.type !== 'sticker') return;
      const item = cast.find((sticker) => sticker.id === body.id);
      if (!item) return;
      const box = node('div', '', 'reaction');
      const canvas = badge(item);
      box.append(canvas, node('span', item.label));
      row.append(box);
      film.set(canvas, item);
      for (const c of film.keys()) if (!c.isConnected && c !== canvas) film.delete(c);
      preview(canvas, item);
    },
    chatOpen() {
      const canvas = el('messages').querySelector('article:last-child canvas');
      if (film.has(canvas)) preview(canvas, film.get(canvas));
    },
    view(data) {
      if (data.round !== round) {
        round = data.round;
        lastTick = -1;
        api.chat.note = null;
      }
      if (data.events)
        for (const { id, hit } of data.events) {
          if (hit.from === data.seat && hit.note && id > lastTick) {
            api.chat.note = hit.note;
            lastTick = id;
          }
        }
      if (!data.chat) return;
      const board = data.boards?.[data.seat];
      const idea = board
        ? suggestion({
            ...api.chat.note,
            pps: (board.placed * 1000) / (data.ms || 1),
            winner: data.winner === data.seat,
          })
        : null;
      for (const [id, b] of buttons) {
        b.classList.toggle('recommended', idea === id);
        b.disabled = !!data.safety?.muted;
      }
    },
    dispose() {
      cancelAnimationFrame(loop);
      screen = [];
      film.clear();
    },
  };
}
