// A playable practice room. Rules and statistics live in your src/ files.
import { field, act, install, letGo } from './src/field.js';
import { card, time } from './src/card.js';
import { show, animate } from './src/show.js';
import { desk, $, seed } from './src/desk.js';
import { createRandom } from './engine/random.js';
import { createPiece } from './engine/pieces.js';
import { COLORS } from './engine/config.js';
import { levelFor, dropIntervalFor } from './engine/levels.js';
import { GARBAGE } from './rivals/counter.js';

const labels = {
  sprint: 'Sprint',
  blitz: 'Blitz',
  marathon: 'Marathon',
  free: 'Free play',
  dig: 'Dig',
  survival: 'Survival',
};
const faces = {
  sprint: 'speed',
  blitz: 'master',
  marathon: 'stacker',
  free: 'adaptive',
  dig: 'perfect',
  survival: 'counter',
};
const messages = { time: 'Time up', goal: 'Complete', out: 'Top out' };
function compare(a, b) {
  if (a == null) return 'First split at ' + b + ' lines';
  if (a === 0) return 'Dead even';
  return (Math.abs(a) / 1000).toFixed(2) + 's ' + (a > 0 ? 'behind' : 'ahead');
}

export function open(step, { goals, splits, garbage, climb }, arcade) {
  const modes = step < 4 ? Object.keys(labels).slice(0, 4) : Object.keys(labels);
  const controls = desk(
    {
      nav: `<select id="mode" aria-label="Game mode">${modes.map((k) => '<option value="' + k + '">' + labels[k] + '</option>').join('')}</select>`,
      extra: `<div id="rehearse">
       <button id="example">Near finish</button>
       ${step >= 2 ? '<button id="splits">Splits</button>' : ''}
       ${step >= 3 ? '<button id="rise">Add 3 rows</button>' : ''}
       <div role="status" id="report" hidden></div>
     </div>`,
      options:
        step >= 2
          ? `<label>Split every<select id="stride"><option value="10">10 lines</option><option value="4">4 lines</option><option value="1">1 line</option></select></label>`
          : '',
      help: 'Change the seed to reset the board. Rehearsals and manually added garbage are practice runs. Only a full Sprint can set the local pace.',
    },
    arcade,
  );
  $('mode').value = arcade?.id ?? (step === 4 ? 'dig' : step === 3 ? 'free' : 'sprint');
  let mode, game, fx, rule, ms, placed, tape, ghost, stride, ground, random, lastGap, practice;
  let running,
    example,
    done,
    raceKey,
    brief = '',
    last;
  const state = () => ({ lines: game.lines, over: game.over, ms, score: game.score });
  const isGround = () => mode === 'dig' || mode === 'survival';

  function send(count) {
    if (!count) return;
    const columns = garbage.gaps(count, random, lastGap);
    if (!columns.length) {
      brief = 'Waiting for gaps()';
      return;
    }
    lastGap = columns.at(-1);
    const change = garbage.raise(game.grid, columns);
    if (change?.grid) install(game, change);
    brief = 'Gaps · ' + columns.join('   ');
  }
  function reset(rehearse = false) {
    running = false;
    done = null;
    brief = '';
    last = performance.now();
    mode = $('mode').value;
    rule = goals.goals[mode] ?? {};
    game = field(seed());
    fx = show();
    ms = placed = 0;
    example = practice = rehearse;
    tape = [];
    ghost = [];
    ground = null;
    random = createRandom(seed() + 709);
    lastGap = null;
    stride = Number($('stride')?.value ?? 10);
    raceKey = 'blockfall.sprint.' + __BLOCKFALL_PROFILE__ + '.' + seed() + '.' + stride;
    if (isGround()) {
      ground = climb.start(mode);
      send(ground.rise);
    }
    if (mode === 'sprint' && splits) {
      try {
        const saved = JSON.parse(localStorage.getItem(raceKey) ?? 'null');
        if (
          Array.isArray(saved) &&
          saved.length &&
          saved.length <= 40 &&
          saved.every((s) => Number.isFinite(s?.ms) && Number.isFinite(s?.lines))
        )
          ghost = saved;
      } catch {}
      if (!ghost.length)
        for (let n = stride; n <= 40; n += stride) ghost.push({ lines: n, ms: n * 2250 });
    }
    if (rehearse) {
      if (rule.lines) {
        game.lines = Math.max(0, rule.lines - 2);
        game.level = levelFor(game.lines);
        game.dropInterval = dropIntervalFor(game.level);
      }
      if (rule.ms) ms = Math.max(0, rule.ms - 3000);
      if (mode === 'survival') ms = 15300;
      else {
        if (mode === 'dig') {
          game = field(seed());
          ground = { ...ground, dug: 18, sent: 20 };
        }
        game.piece = { ...createPiece('O'), col: 0, row: 2 };
        for (let y = 18; y <= 19; y++) {
          for (let x = 2; x < 10; x++)
            game.grid[y][x] = mode === 'dig' ? GARBAGE : COLORS['ILTOSZJ'[(x + y) % 7]];
        }
      }
    }
    $('report').hidden = true;
    $('example').textContent =
      mode === 'survival'
        ? 'Late wave'
        : rule.ms
          ? 'Last 3s'
          : mode === 'free'
            ? 'Perfect clear'
            : 'Near finish';
    if ($('rise')) $('rise').hidden = isGround();
    $('pause').textContent = 'Start';
    controls.notice(
      rehearse ? 'Rehearsal · starts on input' : 'Seed ' + seed() + ' · play starts on input',
    );
    draw();
  }
  function stop(result) {
    if (done) return;
    running = false;
    done = result;
    letGo(game);
    $('pause').textContent = 'Again';
    if (!practice && mode === 'sprint' && splits && result === 'goal' && tape.length) {
      try {
        const old = JSON.parse(localStorage.getItem(raceKey) ?? 'null');
        if (!old?.length || ms < old.at(-1).ms) {
          localStorage.setItem(raceKey, JSON.stringify(tape));
          brief = 'Personal best';
        }
      } catch {}
    }
    controls.notice(
      [
        brief,
        placed + (placed === 1 ? ' piece' : ' pieces'),
        game.lines + (game.lines === 1 ? ' line' : ' lines'),
        game.score + ' points',
      ]
        .filter(Boolean)
        .join(' · '),
    );
  }
  function toggle(on) {
    running = on;
    $('pause').textContent = running ? 'Pause' : 'Resume';
    if (!running) letGo(game);
    else $('report').hidden = true;
    last = performance.now();
    controls.notice(
      !on
        ? 'Paused · resume with P'
        : practice
          ? 'Rehearsal · practice only'
          : 'P pause · R restart',
    );
  }
  function stepGame(key, dt = 0) {
    if (!running || done) return;
    ms += dt;
    const end = goals.finish(rule, state());
    if (end) {
      stop(end);
      return;
    }
    const before = game.lines;
    const note = act(game, key, Math.min(dt, 100));
    if (note) {
      brief = '';
      placed++;
      if (splits) tape = splits.record(tape, before, game.lines, ms, stride);
      if (ground) {
        ground = climb.climb(mode, ground, note, ms);
        send(ground.rise);
      }
      animate(fx, game, 0, note);
      controls.sound.hit(note);
    }
    const result = ground?.done ? 'goal' : goals.finish(rule, state());
    if (result || game.over) stop(result ?? 'out');
  }
  function updateClock(now) {
    const dt = Math.max(0, now - last);
    last = now;
    if (running) stepGame(null, dt);
    if (running || done || (!ms && !placed)) animate(fx, game, Math.min(dt, 100));
  }
  function draw() {
    const prefs = controls.prefs();
    controls.sky(fx.time, fx.heat, prefs.still);
    const clock = rule.ms ? Math.max(0, rule.ms - ms) : ms;
    const rates = splits?.rates(placed, game.lines, ms);
    const delta = splits && mode === 'sprint' ? splits.difference(tape, ghost) : null;
    const subtitle =
      mode === 'dig'
        ? ground.dug + ' / 20 dug'
        : mode === 'survival'
          ? 'Rise ' + ground.sent + ' · due ' + ground.waiting
          : rule.lines
            ? game.lines + ' / ' + rule.lines + ' lines'
            : rule.ms
              ? 'Time remaining'
              : 'Open practice';
    const metrics = rates
      ? [
          ['POINTS', game.score],
          ['PPS', ms < 500 ? '—' : rates.pps.toFixed(2)],
          ['LPM', ms < 500 ? '—' : Math.round(rates.lpm)],
        ]
      : [
          ['POINTS', game.score],
          ['LINES', game.lines],
          ['LEVEL', game.level],
        ];
    let message = done
      ? (fx.title && done !== 'out' ? fx.title + ' · ' : '') +
        messages[done] +
        (brief === 'Personal best' ? ' · New best' : '')
      : '';
    if (!running && !done && $('pause').textContent === 'Resume') message = 'Paused';
    const intro = example
      ? 'Drop to test the finish'
      : brief || (arcade?.hint ?? 'Space to drop · C to hold');
    const hint =
      (!running && ms === 0 && !placed) || (practice && !placed)
        ? mode === 'survival'
          ? 'Drop to meet the overdue wave'
          : intro
        : brief ||
          (mode === 'sprint' && splits
            ? compare(delta, stride)
            : ground
              ? 'Dug ' + ground.dug + ' · Raised ' + ground.sent
              : placed + ' pieces');
    card($('board'), game, fx, {
      ...prefs,
      heading: labels[mode],
      face: faces[mode],
      subtitle,
      message,
      hint,
      clock: time(clock, 2),
      progress: mode === 'dig' ? ground.dug / 20 : goals.progress(rule, state()),
      left: rates
        ? [
            ['LINES', game.lines],
            ['LEVEL', game.level],
          ]
        : [
            ['PIECES', placed],
            ['NEXT LV', 10 - (game.lines % 10)],
          ],
      right: metrics,
      mood: done && done !== 'out' ? 'win' : null,
      color: mode === 'survival' ? '#ffa777' : '#80f3da',
    });
  }
  function start() {
    if (done) reset();
    toggle(true);
    controls.enable();
    controls.focus();
  }
  $('mode').onchange = $('seed').onchange = () => reset();
  if ($('stride')) $('stride').onchange = () => reset();
  $('example').onclick = () => {
    reset(true);
    controls.focus();
  };
  $('reset').onclick = () => {
    reset();
    controls.focus();
  };
  $('pause').onclick = () => {
    if (!running) start();
    else {
      updateClock(performance.now());
      if (!done) toggle(false);
    }
    controls.focus();
  };
  if ($('rise'))
    $('rise').onclick = () => {
      if (done) reset();
      // The manual rise is a separate experiment, only at a fresh piece.
      if (game.piece.row !== 0) {
        controls.notice('Drop first, then add rows at spawn.');
        return;
      }
      practice = true;
      example = false;
      send(3);
      if (game.over) {
        stop('out');
        return;
      }
      controls.focus();
      controls.notice(brief || 'Practice rise');
    };
  if ($('splits'))
    $('splits').onclick = () => {
      if (running) toggle(false);
      const box = $('report');
      box.hidden = !box.hidden;
      box.textContent = tape.length
        ? tape
            .slice(-8)
            .map((s) => s.lines + ' lines  ·  ' + time(s.ms, 2))
            .join('\n')
        : 'No splits yet.';
      if (mode === 'sprint' && ghost.length)
        box.textContent += '\nSprint pace  ·  ' + time(ghost.at(-1).ms, 2);
    };
  controls.press = (key) => {
    if (done || key === 'v') return;
    if (!running) {
      if ($('pause').textContent === 'Resume') return;
      start();
    }
    updateClock(performance.now());
    stepGame(key);
    draw();
  };
  controls.release = (key) => act(game, 'up:' + key);
  controls.blur = () => letGo(game);
  controls.setup = controls.hidden = () => {
    if (running) toggle(false);
  };
  let painted = -1;
  function loop(now) {
    now = Math.max(last, now);
    updateClock(now);
    if (running || (done && fx.age < 1900) || now - painted > 47) {
      draw();
      painted = now;
    }
  }
  reset();
  controls.frame(loop);
}
