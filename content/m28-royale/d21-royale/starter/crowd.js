// Display and controls for a local arena. Use your jobs and queue to keep
// every bot's strategy intact, even with just one worker.
import { cast } from './rivals/choose.js';
import { desk, $, names, seed } from './src/desk.js';
import { spawn } from './src/spawn.js';
import { modes } from './src/modes.js';
import { letGo } from './src/field.js';
import { animate } from './src/show.js';
import { time } from './src/card.js';
import { theatre, drawSeat, handle } from './src/matchView.js';
import { stands, colour, title } from './src/stands.js';
import './src/stands.css';

const suggested = ['cycle', 'spread', 'cycle', 'leader', 'return', 'cycle', 'return'];

export function open(part, { royale, pool, target, report, results }, arcade) {
  const suggestedCount = pool.poolSize(navigator.hardwareConcurrency);
  const config = cast
    .map(
      (face, i) => `<div><label for="pps${i}">${names[face]}</label>
    <input id="pps${i}" type="number" min=".5" max="5" step=".1" value="2.2" required>
    <select id="aim${i}" aria-label="${names[face]} targeting">${modes}</select></div>`,
    )
    .join('');
  const ui = desk(
    {
      nav: `<select id="join" aria-label="Mode">
      <option value="watch">Watch 7</option><option value="play">7 + me</option></select>
      <div id="race-bar"><b id="alive"></b><span id="clock"></span></div>`,
      boards: '<canvas id="board" class="card" role="img"></canvas><div id="stands"></div>',
      strip: '<button data-input="v" id="zone">Zone</button>',
      extra: `<div id="arena-tools"><button id="grid">All boards</button>
      <button id="owner">Take over</button>
      <button id="target" hidden>Unpin</button>
      <select id="pace" aria-label="Playback speed"><option value=".5">½ speed</option><option value="1" selected>Live</option><option value="2">2×</option></select>
      ${report ? '<button id="stats">Results</button>' : ''}</div>`,
      options: `<label>Allow Zone <input type="checkbox" id="allow" checked></label>
      <label>Workers <select id="count">${[1, 2, 3, 4].map((n) => '<option value="' + n + '">' + n + (n === suggestedCount ? ' · suggested' : '') + '</option>').join('')}</select></label>
      <div class="crew"><b>Rival</b><b>Base PPS</b><b>Target</b>${config}</div>
      <label>Your target<select id="policy">${modes}</select></label>`,
      help: 'Changing the roster, speed, workers, rules or seed restarts the arena. Adaptive plays the extra seat when you hand it back. Watch a small board by clicking it. While playing, click to pin an opponent. V spends or releases the Zone.',
    },
    arcade,
  );
  $('stage').classList.add('crowd');
  $('count').value = String(suggestedCount);
  cast.forEach((_, i) => ($('aim' + i).value = suggested[i]));
  let match, rack, fx, books, engine, started, all, focus, last, ended, error, lastSmall, changed;
  const driver = () => match.seats[match.driver];
  const select = (i) => {
    if (!match || !match.seats[i]) return;
    const me = driver();
    if (me && !match.outcome && i !== match.driver && !match.seats[i].game.over) {
      const id = match.seats[i].id;
      me.pin = me.pin === id ? null : id;
    } else if (!me || match.outcome) focus = i;
    all = false;
    sync();
    draw(0);
    ui.focus();
  };
  function reset() {
    engine?.stop();
    engine = null;
    const teams = cast.map((face, i) => ({
      id: face,
      face,
      pps: Number($('pps' + i).value),
      mode: $('aim' + i).value,
    }));
    if ($('join').value === 'play')
      teams.push({ id: 'guest', face: 'adaptive', pps: 2.2, human: true, mode: $('policy').value });
    match = royale.arena(teams, seed(), $('allow').checked);
    if (!match?.seats?.length) {
      match = null;
      ui.notice('Return the live match from arena() to seat the rivals.');
      for (const id of ['owner', 'pause', 'grid', 'stats']) if ($(id)) $(id).disabled = true;
      $('strip').hidden = true;
      return;
    }
    match.paused = true;
    started = false;
    error = '';
    ended = -1;
    last = performance.now();
    focus = match.driver !== -1 ? match.driver : 0;
    all = innerWidth <= 720 && !driver();
    lastSmall = -Infinity;
    rack = stands(match.seats, select);
    fx = theatre(teams.length);
    books = report && teams.map(() => report.ledger());
    $('stands').classList.toggle('eight', teams.length === 8);
    sync();
    draw(0);
  }
  function sync() {
    changed = true;
    const me = driver(),
      over = match.outcome;
    $('pause').textContent = over
      ? 'Again'
      : match.paused
        ? started
          ? 'Resume'
          : 'Start'
        : 'Pause';
    $('pause').disabled = !!error;
    $('strip').hidden = !me || !!over;
    $('zone').hidden = !me?.useZone;
    $('grid').textContent = all ? (me ? 'My board' : 'Spotlight') : 'All boards';
    $('grid').setAttribute('aria-pressed', String(all));
    $('stage').classList.toggle('grid-only', all);
    $('owner').textContent = me ? 'Hand back' : 'Take over';
    $('owner').disabled = !!over || !!error || match.seats[focus].game.over;
    $('target').hidden = !me?.pin || !!over;
    $('pace').disabled = !!over;
    $('alive').textContent = match.seats.filter((s) => !s.game.over).length + ' left';
  }
  function pause(on) {
    if (!match || match.outcome || error) return;
    if (on && driver()) {
      letGo(driver().game);
      driver().commandQueue = [];
    }
    if (!on) {
      started = true;
      ui.enable();
      if (!engine)
        engine = pool.createPool(Number($('count').value), spawn, (failure) => {
          error = 'Worker stopped · ' + (failure?.message || 'Check the planner.');
          match.paused = true;
          sync();
          draw(0);
        });
    }
    match.paused = on || !!error;
    last = performance.now();
    sync();
    draw(0);
  }
  function advance(now, key) {
    if (!match || match.paused || match.outcome) return;
    const dt = Math.min(100, Math.max(0, now - last)) * Number($('pace').value);
    last = Math.max(last, now);
    const ms = match.ms;
    const old = match.driver;
    const hits = royale.tick(match, dt, key, engine.ask);
    if (!Array.isArray(hits)) return;
    for (const h of hits) {
      const seat = match.seats[h.from];
      const sound = h.from === focus ? 1 : h.to === focus && h.sent ? 0.24 : 0;
      handle(fx[h.from], seat, h, ui.sound, sound);
      if (books) report.log(books[h.from], h, seat.lastBurst);
    }
    for (const s of match.seats) {
      if (s.ended !== null && s.ended >= ms && s.ended === match.ms) {
        changed = true;
        if (s.game.over && match.seats[focus] === s)
          focus = Math.max(
            0,
            match.seats.findIndex((x) => !x.game.over),
          );
      }
    }
    if (
      !match.outcome &&
      driver()?.pin &&
      !match.seats.some((s) => s.id === driver().pin && !s.game.over)
    ) {
      driver().pin = null;
      changed = true;
    }
    if (match.outcome) {
      ended = performance.now();
      engine.stop();
      engine = null;
      changed = true;
    }
    if (old !== match.driver || changed) sync();
    draw(dt);
  }
  function draw(dt) {
    if (!match) return;
    const { seats, ms, outcome } = match;
    const pref = ui.prefs();
    const s = seats[focus];
    const mark = outcome ? -1 : target.aim(seats, focus);
    const rival = seats[mark];
    const alive = seats.filter((s) => !s.game.over);
    for (const [i, seat] of seats.entries()) animate(fx[i], seat.game, dt);
    if (!all) {
      const result = s.rank
        ? outcome?.winner === null && s.rank === 1
          ? 'Draw'
          : s.rank === 1
            ? 'Winner'
            : '#' + s.rank
        : '';
      drawSeat($('board'), s, fx[focus], ms, pref, {
        result,
        color: colour(focus),
        name: title(s),
      });
    }
    const now = performance.now();
    if ((all || innerWidth > 720) && (changed || now - lastSmall > 58)) {
      lastSmall = now;
      for (let i = 0; i < seats.length; i++)
        rack(seats[i], i, focus, all, mark, fx[i], ms, pref.still, !!driver() && !outcome);
    }
    changed = false;
    const leader = seats.find((b) => b.id === outcome?.winner);
    const wording = outcome
      ? leader
        ? title(leader) + ' wins · ' + leader.stats.sent + ' sent'
        : 'Draw · simultaneous top-out'
      : !started
        ? 'Setup for speeds and targets · ' +
          $('count').value +
          ($('count').value === '1' ? ' worker · seed ' : ' workers · seed ') +
          seed()
        : match.paused
          ? 'Paused · ' + alive.length + ' in play'
          : all
            ? (driver() ? 'Choose a target' : 'Choose a board') +
              ' · ' +
              title(s) +
              (rival ? ' → ' + title(rival) : '')
            : title(s) +
              (rival ? ' → ' + title(rival) : '') +
              (s.pin ? ' · pinned' : ' · ' + s.mode);
    ui.notice(error || wording);
    const clock = time(ms);
    if ($('clock').textContent !== clock) $('clock').textContent = clock;
    if (driver()) {
      const label = driver().zone.quarters ? 'Release' : 'Zone';
      if ($('zone').textContent !== label) $('zone').textContent = label;
    }
    ui.sky(fx[focus].time, s.zone.quarters ? 0.85 : fx[focus].heat, pref.still);
  }
  function input(key) {
    if (!match || match.outcome || !driver()) return;
    if (all && !key.startsWith('up:')) {
      all = false;
      sync();
    }
    if (!started) pause(false);
    advance(performance.now(), key);
  }
  ui.press = input;
  ui.release = (key) => input('up:' + key);
  ui.hidden = ui.setup = () => pause(true);
  ui.blur = () => {
    if (match && driver()) letGo(driver().game);
  };
  ui.close = () => engine?.stop();
  $('pause').onclick = () => {
    if (match?.outcome) reset();
    if (match) pause(!match.paused);
    ui.focus();
  };
  $('reset').onclick = () => {
    reset();
    ui.focus();
  };
  $('owner').onclick = () => {
    const index = driver() ? -1 : focus;
    if (!royale.steer(match, index)) return;
    all = false;
    if (!started) pause(false);
    sync();
    draw(0);
    ui.focus();
  };
  $('target').onclick = () => {
    driver().pin = null;
    sync();
    draw(0);
    ui.focus();
  };
  $('grid').onclick = () => {
    all = !all;
    sync();
    draw(0);
    ui.focus();
  };
  if (report)
    $('stats').onclick = () => {
      pause(true);
      const rows = match.seats.map((s, i) => report.report(s, books[i], match.ms));
      if (rows.every((row) => row?.clears)) results.open(rows, match.seats, focus);
      else ui.notice('Return a scorecard from report() to compare players.');
    };
  for (const id of [
    'count',
    'join',
    'seed',
    'allow',
    'policy',
    ...cast.flatMap((_, i) => ['pps' + i, 'aim' + i]),
  ])
    $(id).onchange = reset;
  let idle = -1;
  function loop(now) {
    if (!match) return;
    if (!match.paused && !match.outcome) advance(now);
    else if (now - idle > 70) {
      draw(ended >= 0 && now - ended < 1800 ? Math.min(now - idle, 100) : 0);
      idle = now;
    }
  }
  reset();
  ui.frame(loop);
}
