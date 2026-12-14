// Browser presentation shared across the menu chapter.
// Your functions choose, wire, customise and eventually switch the rooms.
import './arcade.css';
import { games, openGame } from './games.js';
import { $ } from './src/desk.js';
import { valley } from './src/valley.js';
import { poster, decorate } from './poster.js';

function frontPage({ directory, navigation, style, prefs, save, life, play, returning }) {
  const root = $('root');
  root.className = 'night lobby';
  root.innerHTML = `
    <canvas id="valley" aria-hidden="true"></canvas>
    <main class="cabinet">
      <header class="mast">
        <h1><span class="arcade-mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span>Blockfall <small>Arcade</small></h1>
        ${style ? '<button id="options"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 7h4m5 0h9M3 17h9m5 0h4"/><circle cx="9" cy="7" r="2.5"/><circle cx="15" cy="17" r="2.5"/></svg> Options</button>' : ''}
      </header>
      <div class="cabinet-main">
        <section class="shelves">
          <div class="categories" role="group" aria-label="Category">
            <button data-shelf="solo">Solo</button><button data-shelf="battle">Battle</button>
          </div>
          <div id="choices" aria-label="Game modes" role="group"></div>
          <p id="menu-help" role="status"></p>
        </section>
        <section class="feature">
          <div class="feature-art"><canvas id="poster" aria-hidden="true"></canvas></div>
          <div class="feature-detail">
            <div aria-live="polite"><h2 id="game-name"></h2><p id="game-info"></p></div>
            <button id="play-mode" disabled><span>Play</span><svg aria-hidden="true" viewBox="0 0 20 20"><path fill="currentColor" d="M5 3 17 10 5 17Z"/></svg></button>
          </div>
        </section>
      </div>
      <div id="save-notice" role="status"></div>
    </main>`;

  const list = $('choices');
  const draw = poster($('poster'));
  const scene = valley($('valley'));
  const launch = $('play-mode');
  let shelf = games.find((g) => g.id === prefs.last)?.group ?? 'solo';
  let selected,
    started = 0,
    painted = -1,
    dirty = true;
  function select(id) {
    const game = games.find((g) => g.id === id && g.group === shelf);
    if (selected !== game) {
      selected = game;
      dirty = true;
      started = performance.now();
    }
    if (game) prefs.last = game.id;
    for (const b of list.querySelectorAll('button[data-mode]'))
      b.setAttribute('aria-pressed', String(b.dataset.mode === game?.id));
    const title = game?.title ?? 'Choose a game';
    $('game-name').textContent = title;
    $('game-info').textContent = game?.caption ?? 'Build your first shelf in src/directory.js.';
    launch.querySelector('span').textContent = game ? 'Play ' + title : 'Play';
    launch.disabled = !game;
    root.style.setProperty('--tint', game?.color ?? '#85f6d8');
  }

  function populate(group) {
    shelf = group;
    list.dataset.shelfId = group;
    const { rows, selected } = directory.choices(games, shelf, prefs.last);
    for (const b of document.querySelectorAll('[data-shelf]'))
      b.setAttribute('aria-pressed', String(b.dataset.shelf === shelf));
    directory.render(list, rows, selected);
    decorate(list, games);
    if (!navigation) for (const b of list.children) b.disabled = b.dataset.mode !== selected;
    $('menu-help').textContent = !list.children.length
      ? 'Return the visible rows and draw their buttons.'
      : !navigation
        ? 'Shelf preview · wire the other buttons in the next drill.'
        : '';
    select(selected);
  }
  for (const b of document.querySelectorAll('[data-shelf]'))
    b.onclick = () => populate(b.dataset.shelf);
  const off = navigation?.connect(list, select);
  populate(shelf);
  if (style)
    style.options(root, save, () => {
      dirty = true;
    });
  if (returning) list.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true });
  let ticket;
  function paint(now) {
    if (!dirty && now - painted < (prefs.still ? 180 : 32)) return;
    scene(now, 0.36, prefs.still);
    if (selected && (!prefs.still || dirty)) draw(selected, now, started, prefs.still);
    painted = now;
    dirty = false;
  }
  paint(performance.now());
  if (life) {
    if (off) life.own(off);
    life.frame(paint);
  } else {
    function show(now) {
      paint(now);
      ticket = requestAnimationFrame(show);
    }
    ticket = requestAnimationFrame(show);
  }

  launch.onclick = () => {
    if (!selected) return;
    save();
    if (!life) {
      off?.();
      cancelAnimationFrame(ticket);
    }
    play(selected.id);
  };
}

export function cabinet({
  directory,
  navigation,
  sight,
  bindings,
  preferences,
  lifetime,
  router,
  customise,
  probe,
}) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const storage = () => window.localStorage;
  const key = 'blockfall.arcade.' + __BLOCKFALL_PROFILE__;
  const prefs = preferences?.read(storage, key, reduced) ?? {
    scene: 'valley',
    skin: 'tiles',
    sound: true,
    still: reduced,
    last: 'sprint',
    board: 'night',
    guide: 'outline',
    garbage: 'stripes',
    layout: bindings?.defaults,
  };
  const style = customise?.(prefs, sight, bindings);
  let returning = false,
    temporary = false;
  function save() {
    if (!preferences) return;
    temporary = !preferences.write(storage, key, prefs);
    const output = $('save-notice');
    if (output)
      output.textContent = temporary
        ? 'Browser storage unavailable. Choices last for this visit.'
        : '';
  }
  function home(life, play) {
    frontPage({ directory, navigation, style, prefs, save, life, play, returning });
    if (temporary) $('save-notice').textContent = 'Choices last for this visit.';
    returning = true;
  }

  function room(id, life, leave, measure) {
    openGame({
      id,
      life,
      measure,
      ...style?.screen(),
      install(controller) {
        const back = $('return-menu');
        back.textContent = router ? '‹ Menu' : probe ? 'Exit' : '‹ Reload menu';
        back.onclick = leave;
        const hold = $('strip').querySelector('[data-input=c]');
        hold.textContent = 'Hold';
        hold.id = 'hold-piece';
        if ($('mode') && id !== 'duel')
          $('mode').addEventListener('change', () => {
            prefs.last = $('mode').value;
            save();
          });
        for (const name of ['scene', 'skin', 'still', 'sound']) {
          const el = $(name);
          if (el.type === 'checkbox') el.checked = prefs[name];
          else el.value = prefs[name];
          el.addEventListener('change', () => {
            prefs[name] = el.type === 'checkbox' ? el.checked : el.value;
            save();
          });
        }
        if (prefs.scene !== 'valley') $('scene').onchange();
        controller.focus();
      },
    });
  }

  if (router) {
    const screens = Object.fromEntries(
      games.map(({ id }) => [id, (life, leave) => room(id, life, leave)]),
    );
    const stop = router.arcade(() => lifetime.lifetime(window), home, screens);
    if (!$('choices')) {
      home(null, () => {});
      $('menu-help').textContent =
        'Layout preview · open menu(scene, play) from arcade() to wire the games.';
      $('play-mode').disabled = true;
    }
    window.addEventListener('pagehide', (e) => {
      if (!e.persisted) stop?.();
    });
  } else if (probe) {
    probe(lifetime.lifetime, home, room);
  } else {
    // The first menu costs a reload to return to. The final two exercises
    // let every screen live and end inside the very same document.
    home(null, (id) => room(id, null, () => location.reload()));
  }
}
