// Only installed in a Frame lab iframe. Ordinary previews and the editor keep their native clocks.
(() => {
  let seed = 427;
  Math.random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  // Rehearsals of the score-storage exercise never write a real high score.
  const values = new Map();
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem(key) {
        return values.get(String(key)) ?? null;
      },
      setItem(key, value) {
        values.set(String(key), String(value));
      },
      removeItem(key) {
        values.delete(String(key));
      },
      clear() {
        values.clear();
      },
      get length() {
        return values.size;
      },
      key(i) {
        return Array.from(values.keys())[i] ?? null;
      },
    },
  });

  let next = 0;
  const waiting = new Map();
  window.requestAnimationFrame = (fn) => {
    waiting.set(++next, fn);
    return next;
  };
  window.cancelAnimationFrame = (id) => waiting.delete(id);
  const down = new Set();
  let record = () => {};
  const keys = new Set([
    'ArrowLeft',
    'ArrowRight',
    'ArrowUp',
    'ArrowDown',
    'Shift',
    'Enter',
    'Escape',
    ' ',
    'a',
    'c',
    'p',
    'r',
    'x',
    'z',
  ]);
  function input(e) {
    if (!e.isTrusted || e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    // Sound is always off while seeking. Leave Tab and browser shortcuts alone.
    if (!keys.has(key) && key !== 'm') return;
    if (e.target?.matches?.('button') && (key === ' ' || key === 'Enter')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat || key === 'm') return;
    if (e.type === 'keydown') down.add(key);
    else down.delete(key);
    record({ type: e.type, key });
  }
  window.addEventListener('keydown', input, true);
  window.addEventListener('keyup', input, true);
  window.addEventListener(
    'blur',
    (e) => {
      // Both wells must see the same key releases on focus changes.
      e.stopImmediatePropagation();
      for (const key of down) record({ type: 'keyup', key });
      down.clear();
    },
    true,
  );
  const buttons = () => [...document.querySelectorAll('.stage-bar button')];
  window.addEventListener(
    'click',
    (event) => {
      if (!event.isTrusted) return;
      // Store fractions of the play surface. Pinned and current builds can be
      // different sizes, or one can be hidden while its sibling is visible.
      if (event.target.matches?.('.stage-canvas')) {
        const box = event.target.getBoundingClientRect();
        if (box.width && box.height) {
          event.preventDefault();
          event.stopImmediatePropagation();
          record({
            type: 'cell',
            x: Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)),
            y: Math.min(1, Math.max(0, (event.clientY - box.top) / box.height)),
          });
        }
        return;
      }
      const button = event.target.closest?.('.stage-bar button');
      if (!button) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      button.blur();
      record({ type: 'button', index: buttons().indexOf(button), label: button.textContent });
    },
    true,
  );

  let current = () => null;
  window.blockfallClock = {
    observe(read) {
      current = read;
    },
    read() {
      return current();
    },
    connect(listener) {
      record = listener;
    },
    frame(number, actions) {
      for (const action of actions) {
        if (action.type === 'button') {
          const list = buttons();
          const button =
            list[action.index]?.textContent === action.label
              ? list[action.index]
              : list.find((el) => el.textContent === action.label);
          button?.click();
        } else if (action.type === 'cell') {
          const click = new MouseEvent('click', { bubbles: true });
          Object.defineProperty(click, 'rehearsalPoint', { value: { x: action.x, y: action.y } });
          document.querySelector('.stage-canvas')?.dispatchEvent(click);
        } else
          window.dispatchEvent(
            new KeyboardEvent(action.type, { key: action.key, bubbles: true, cancelable: true }),
          );
      }
      // A callback requested during a frame belongs to the next frame.
      for (const id of [...waiting.keys()]) {
        const fn = waiting.get(id);
        waiting.delete(id);
        if (fn) fn((number * 1000) / 60);
      }
    },
    state() {
      return document.querySelector('.stage-status')?.textContent?.trim().slice(0, 240) ?? '';
    },
  };
})();
