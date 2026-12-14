// One browser, two independent clocks for the rivals. step() is the only
// place in this build that advances gameplay or resolves attacks.
import { cast } from './rivals/choose.js';
import { roster } from './src/roster.js';
import { desk, $, names, seed } from './src/desk.js';
import { prepare } from './src/rehearse.js';
import { stageZone } from './src/zoneStarts.js';
import { letGo } from './src/field.js';
import { animate } from './src/show.js';
import { time } from './src/card.js';
import { theatre, drawSeat, handle, relay, resultName } from './src/matchView.js';

export function open(step, { duel, pilot }, arcade) {
  const profiles = cast
    .map((name) => '<option value="' + name + '">' + names[name] + '</option>')
    .join('');
  const side = (i, face) => `<section class="group"><strong>${i ? 'Right' : 'Left'} seat</strong>
    <div class="pair-grid">
      <select id="profile${i}" aria-label="${i ? 'Right' : 'Left'} CPU">${profiles}</select>
      <input type="number" min=".5" max="5" step=".1" id="pps${i}" value="${i ? 2.1 : 2.3}" aria-label="${i ? 'Right' : 'Left'} base PPS" required>
    </div></section>`;
  const controls = desk(
    {
      nav: '<select id="mode" aria-label="Seat"><option value="watch">Watch duel</option><option value="join">Play CPU</option></select>',
      boards:
        '<canvas id="left" class="card" role="img"></canvas><canvas id="right" class="card" role="img"></canvas>',
      strip: '<button data-input="v" id="zone">Zone</button>',
      extra: `<canvas id="relay" role="img"></canvas>
      <div id="match-actions"><button id="owner">Take over</button>
        <button id="step">+50 ms</button>
        <select id="pace" aria-label="Playback speed"><option value=".25">¼ speed</option><option value="1" selected>Live</option><option value="2">2×</option></select>
        <button id="focus" aria-pressed="false">Left only</button>
      </div>`,
      options:
        side(0) +
        side(1) +
        `
      <label>Allow Zone <input id="allow" type="checkbox" checked></label>
      <label>Start <select id="start"><option>Empty</option><option>Crossfire</option><option>Reach 25</option><option>Reach 26</option></select></label>
      <label>Right skin<select id="other"><option value="tiles">Crystal</option><option value="film">Bubbles</option></select></label>`,
      help: 'Set base PPS beside each rival. Changing seats, seed, starting position or Zone restarts. The two paths track packet flight. End numbers are pending rows. V activates or releases the Zone.',
    },
    arcade,
  );
  $('profile0').value = 'master';
  $('profile1').value = 'perfect';
  const boards = [$('left'), $('right')];
  let match,
    fx,
    last,
    started,
    leftOnly = false,
    overAt = -1,
    upNext = [];
  const options = () =>
    [0, 1].map((i) => ({
      id: i ? 'right' : 'left',
      face: $('profile' + i).value,
      human: !i && $('mode').value === 'join',
      pps: Number($('pps' + i).value),
    }));
  function reset() {
    const enabled = $('allow').checked;
    for (const el of $('start').options) if (el.value.startsWith('Reach')) el.disabled = !enabled;
    if (!enabled && $('start').value.startsWith('Reach')) $('start').value = 'Empty';
    match = roster(options(), seed(), enabled);
    match.paused = true;
    fx = theatre(2);
    last = performance.now();
    started = false;
    overAt = -1;
    upNext = [];
    const start = $('start').value;
    if (start === 'Crossfire') {
      prepare(match.seats[0].game, 'Four');
      prepare(match.seats[1].game, 'T triple');
    }
    if (start.startsWith('Reach')) stageZone(match.seats[0], start);
    const cramped = innerWidth < 570 || innerHeight < 540;
    leftOnly = cramped && match.seats[0].human;
    sync();
    draw(0);
  }
  function sync() {
    const { paused, outcome } = match;
    const human = match.seats[0].human;
    $('mode').value = human ? 'join' : 'watch';
    $('pause').textContent = outcome ? 'Again' : paused ? (started ? 'Resume' : 'Start') : 'Pause';
    $('strip').hidden = !human || !!outcome;
    $('zone').hidden = !match.seats[0].useZone;
    $('owner').textContent = human ? 'Hand back' : 'Take over';
    $('owner').disabled = !!outcome;
    $('step').disabled = !!outcome;
    $('pace').disabled = !!outcome;
    $('focus').textContent = leftOnly ? 'Show both' : 'Left only';
    $('focus').setAttribute('aria-pressed', String(leftOnly));
    $('stage').classList.toggle('pair', !leftOnly);
    $('right').hidden = leftOnly;
  }
  function pause(on) {
    if (match.outcome) return;
    match.paused = on;
    if (!on) {
      started = true;
      controls.enable();
    }
    if (on) {
      letGo(match.seats[0].game);
      match.seats[0].commandQueue = [];
      upNext = [];
    }
    last = performance.now();
    sync();
  }
  function draw(dt) {
    const pref = controls.prefs();
    for (let i = 0; i < 2; i++) {
      const seat = match.seats[i],
        g = seat.game;
      animate(fx[i], g, dt);
      if (i && leftOnly) continue;
      drawSeat(
        boards[i],
        seat,
        fx[i],
        match.ms,
        { ...pref, soap: i ? $('other').value === 'film' : pref.soap },
        {
          result: resultName(match, i),
          color: i ? '#ffc889' : '#8cefd2',
        },
      );
    }
    const label = match.seats[0].zone.quarters ? 'Release' : 'Zone';
    if ($('zone').textContent !== label) $('zone').textContent = label;
    const [left, right] = match.seats;
    const title = (s) => (s.human ? 'You' : names[s.face]);
    const summary = match.outcome
      ? (match.outcome.winner === null
          ? 'Draw'
          : title(match.outcome.winner === 'left' ? left : right) + ' won') +
        ' · ' +
        time(match.ms) +
        ' · ' +
        left.stats.sent +
        ' / ' +
        right.stats.sent +
        ' sent'
      : !started
        ? 'Set both speeds in Setup · seed ' + seed()
        : match.paused
          ? 'Paused · +50 ms steps both clocks'
          : time(match.ms) +
            ' · ' +
            title(left) +
            ' vs ' +
            title(right) +
            (leftOnly ? ' · opponent sent ' + right.stats.sent : '');
    controls.notice(summary);
    const heat = Math.max(...fx.map((f, i) => (match.seats[i].zone.quarters ? 0.8 : f.heat)));
    controls.sky(fx[0].time, heat, pref.still);
    relay($('relay'), match, pref.still);
  }
  function advance(dt, keys = []) {
    const hits = duel.step(match, dt, keys);
    for (const h of hits)
      handle(fx[h.from], match.seats[h.from], h, controls.sound, h.from ? 0.47 : 0.83);
    if (match.outcome && overAt < 0) {
      overAt = performance.now();
      sync();
    }
  }
  function pump(now) {
    if (match.paused || match.outcome || now < last) return;
    const dt = Math.min(120, now - last) * Number($('pace').value);
    last = now;
    advance(dt, upNext);
    upNext = [];
    draw(dt);
  }
  function input(key) {
    if (match.outcome || !match.seats[0].human) return;
    if (!started) pause(false);
    if (match.paused) return;
    upNext[0] = key;
    pump(performance.now());
  }
  controls.press = input;
  controls.release = (key) => input('up:' + key);
  controls.hidden = controls.setup = () => pause(true);
  controls.blur = () => {
    letGo(match.seats[0].game);
  };
  $('pause').onclick = () => {
    if (match.outcome) reset();
    pause(!match.paused);
    controls.focus();
  };
  $('reset').onclick = () => {
    reset();
    controls.focus();
  };
  $('step').onclick = () => {
    if (match.outcome) return;
    controls.enable();
    started = true;
    match.paused = false;
    advance(50);
    pause(true);
    draw(50);
    controls.focus();
  };
  $('owner').onclick = () => {
    const s = match.seats[0];
    pilot.control(s, !s.human);
    upNext = [];
    if (innerWidth < 570 || innerHeight < 540) leftOnly = s.human;
    if (!started) pause(false);
    sync();
    draw(0);
    controls.focus();
  };
  $('focus').onclick = () => {
    leftOnly = !leftOnly;
    sync();
    draw(0);
    controls.focus();
  };
  for (const id of ['allow', 'mode', 'profile0', 'profile1', 'pps0', 'pps1', 'seed', 'start'])
    $(id).onchange = reset;
  let idle = -1;
  function loop(now) {
    if (match.paused || match.outcome) {
      if (now - idle > 42) {
        draw(match.outcome && now - overAt < 2200 ? Math.min(90, now - idle) : 0);
        idle = now;
      }
    } else pump(now);
  }
  reset();
  controls.frame(loop);
}
