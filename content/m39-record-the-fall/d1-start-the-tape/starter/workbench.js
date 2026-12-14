import './workbench.css';
import { challengeHere, matchSample, openDuel, packDuel, profile, savedDuel } from './handoff.js';
import { STEP, LIMIT, KEYS, makeWorld, finished, inspect, validPuzzle } from './src/rules.js';
import { examples, commands, demonstration, study } from './fixtures.js';
import { drawQueue, drawWell, drawStrip } from './fields.js';
import { workshop } from './workshop.js';
import {
  el,
  on,
  pressed,
  say,
  time,
  clamp,
  visible,
  surface,
  feedback,
  copy,
  displayTape,
} from './surface.js';

// The supplied controls call the same functions as Trace. Each drill adds one module to api.
export function openDesk(level, api) {
  surface(level);
  const tick = feedback();
  const note = (text) => say('message', text);
  const manual = level < 3;
  const fresh = (puzzle = null) => api.tape.newTape({ seed: 42, puzzle });
  let mode = 'replay';
  let name = '';
  let pair = null;
  let current, original, seek, reference;
  let frame = 0,
    changed = false,
    showingOriginal = false,
    compare = false;
  let playing = false,
    recording = false,
    anchor = 0,
    origin = 0;
  let pending = 0,
    priorLocks = 0;
  let at, opponent, target, finish, personal, opponentLabel;
  let personalOnlyHere = false;
  const memory = new Map();
  const shown = () => (showingOriginal ? original : current);
  const end = () =>
    compare ? Math.max(current.frames, original.frames) : Math.max(shown().frames, pair?.tape.frames ?? 0);
  const clock = () => Math.floor((performance.now() - anchor) / STEP);
  const field = () => (showingOriginal ? reference : seek)(frame);
  const inPractice = () => mode === 'race' || mode === 'trial';
  const shop =
    api.brush &&
    workshop(api, practice, (tape) => {
      load(tape, 'Route proof');
      play();
    });

  let fileRequest = 0;
  function open(modeName) {
    fileRequest++;
    if (mode === 'workshop') shop.cancel();
    mode = modeName;
    el('desk').dataset.mode = mode;
    for (const tab of ['replay', 'workshop', 'race'])
      pressed(tab, tab === (mode === 'trial' ? 'workshop' : mode));
    visible('archive', false);
    pressed('file', false);
    visible('drawing', mode === 'workshop');
    visible('builder', mode === 'workshop');
    visible('screen', mode !== 'workshop' && level > 1);
    visible('frame-log', level === 1);
    visible('scenario', mode !== 'replay');
    visible('timeline', mode !== 'workshop');
    visible('practice', inPractice());
  }

  function setReaders() {
    if (!manual) {
      seek = api.player.player(current);
      reference = api.player.player(original);
    } else {
      const live = makeWorld(current.start);
      seek = () => live;
    }
  }
  function load(tape, label, start = 0) {
    stop();
    pair = null;
    current = tape;
    original = structuredClone(current);
    frame = clamp(start, 0, tape.frames);
    name = label;
    changed = showingOriginal = compare = false;
    finish = opponent = target = at = null;
    setReaders();
    open('replay');
    note(
      manual
        ? level === 1
          ? 'Press Left, wait 10 frames, then Drop. Look for frame 12.'
          : 'Watch gravity as you wait. Switch to Puzzle for a board that waits for you.'
        : 'Pick a mark to inspect a command. Use the arrows to step one frame.',
    );
    render();
  }

  function result(world) {
    const n = world.last;
    if (world.game.over) return 'Top out';
    if (!n) return world.puzzle ? world.puzzle.queue.slice(world.locks).split('').join('  ') : 'Ready';
    const what = n.perfect
      ? 'Perfect clear'
      : n.spin === 'full'
        ? 'T-spin'
        : n.spin === 'mini'
          ? 'Mini'
          : n.type + ' locked';
    return what + (n.rows ? ' · ' + n.rows + (n.rows === 1 ? ' line' : ' lines') : '');
  }
  function board(id, label, world, other) {
    const g = world.game;
    say(id + '-tag', label);
    say(id + '-score', world.rounds ? g.lines + (g.lines === 1 ? ' line' : ' lines') : g.score + ' pt');
    say(id + '-result', result(world));
    const board = el(id + '-field');
    board.setAttribute(
      'aria-label',
      label +
        ' at frame ' +
        frame +
        '. ' +
        g.lines +
        ' lines. ' +
        g.score +
        ' points. ' +
        (finished(world) ? 'Finished' : g.piece.type + ' row ' + g.piece.row + ', column ' + g.piece.col) +
        '. ' +
        result(world),
    );
    drawWell(board, world, other, id === 'rival' && mode === 'race');
  }

  // Keep enough marks to step through a dense recording without creating thousands of buttons.
  let stripId = '';
  function marks(tape, other, length) {
    const editable = mode === 'replay' && !manual && !recording;
    el('frame').max = Math.max(1, length);
    el('frame').value = frame;
    el('frame').disabled = !editable || !length;
    drawStrip(el('marks'), tape, other, length, frame);
    const events = tape.events;
    let index = events.findLastIndex((e) => e.frame <= frame);
    const offset = clamp(index - 3, 0, Math.max(0, events.length - 7));
    const view = events.slice(offset, offset + 7);
    const sig = JSON.stringify([editable, view]);
    if (stripId !== sig) {
      const row = el('events');
      row.replaceChildren();
      for (const event of view) {
        const button = document.createElement('button');
        const title = commands[event.key] + ' at frame ' + event.frame;
        button.type = 'button';
        button.dataset.frame = event.frame;
        button.dataset.input = event.key;
        button.title = title;
        button.setAttribute('aria-label', title);
        button.disabled = !editable;
        button.append(event.key);
        const n = document.createElement('small');
        n.textContent = event.frame;
        button.append(n);
        button.addEventListener('click', () => go(event.frame));
        row.append(button);
      }
      if (!view.length) row.textContent = recording ? 'Listening for the first input…' : 'No inputs yet';
      stripId = sig;
    }
    for (const b of el('events').children)
      b.setAttribute('aria-current', Number(b.dataset.frame) === frame ? 'true' : 'false');
    const key = events[index]?.frame === frame ? events[index].key : null;
    say('pressed', key ? commands[key] + ' · ' + key : frame ? 'No input' : 'Start');
    el('delete').disabled = !key;
    el('replace').disabled = frame < 1 || frame > current.frames;
  }
  function render() {
    const workshopOpen = mode === 'workshop';
    el('desk').classList.toggle('hands', manual || recording || inPractice());
    visible('entry', !workshopOpen && (manual || recording || inPractice()));
    if (workshopOpen) return;
    const tape = shown();
    const world = field();
    const racing = mode === 'race';
    const raceView = racing && at ? at(frame, finish) : null;
    const other = compare ? reference(frame) : (pair?.seek(frame) ?? raceView?.ghost ?? null);
    const length = racing ? Math.max(tape.frames, target || 0) : end();
    const live = recording || playing;
    const g = world.game;
    visible('data', !other);
    visible('rival', !!other);
    el('screen').classList.toggle('twin', !!other);
    if (level === 1) displayTape(tape);
    else
      board(
        'primary',
        showingOriginal
          ? 'Original'
          : inPractice()
            ? 'You'
            : changed || compare
              ? 'My take'
              : (pair?.primary ?? 'Player'),
        world,
        compare && other,
      );
    if (other) board('rival', compare ? 'Original' : (pair?.label ?? opponentLabel), other, compare && world);
    else if (level > 1) {
      const next = world.puzzle ? [...world.puzzle.queue.slice(world.locks + 1)] : g.queue;
      drawQueue(el('next'), next.slice(0, 3));
      visible('held', !world.puzzle);
      drawQueue(el('pocket'), g.hold ? [g.hold] : []);
      visible('empty', !g.hold);
      say('lines', g.lines);
      say('locks', world.locks);
      say('pose', finished(world) ? '—' : g.piece.row + ' · ' + g.piece.col);
      say('gravity', world.autoFall ? g.dropTimer + ' ms' : 'Off');
    }
    if (recording && world.locks > priorLocks && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el('primary-field').animate(
        [{ transform: 'translateY(3px)' }, { transform: 'translateY(-1px)' }, { transform: 'none' }],
        160,
      );
    }
    priorLocks = world.locks;
    visible('transport', !manual && !recording && mode === 'replay');
    visible('manual', manual);
    visible('stopping', !manual && mode === 'replay' && recording);
    visible('opponent', racing);
    visible('edit-row', !showingOriginal);
    visible('diff', compare);
    visible('editing', !!api.edit && el('archive').hidden);
    visible('swap', !!pair?.duel && !compare);
    el('swap').disabled = changed;
    el('swap').title = changed ? 'Reload the duel to switch lanes after editing.' : 'Study the other player';
    el('snapshot').disabled = finished(world);
    el('snapshot').title = finished(world)
      ? 'Rewind to an active piece.'
      : 'Make a new puzzle from this stack';
    for (const b of el('keypad').children)
      b.disabled = finished(world) || tape.frames >= LIMIT || (b.dataset.key === 'H' && !!world.puzzle);
    el('review').disabled = current.frames === 0;
    say('switch', world.puzzle ? 'Free play' : 'Puzzle');
    say('play', playing ? 'Pause' : frame === length && length ? 'Replay' : 'Play');
    say('run', inPractice() ? (racing ? 'Race clock' : 'Practice') : name);
    say('state', recording ? 'REC' : playing ? 'Playing' : inPractice() && !current.frames ? 'Ready' : '');
    el('state').classList.toggle('rec', recording);
    say('position', 'Frame ' + frame + (!manual && !inPractice() && !recording ? ' / ' + length : ''));
    say('time', time(frame));
    el('play').disabled = !length;
    el('take').disabled = finished(world) || frame >= LIMIT || frame > tape.frames;
    el('prev').disabled = frame <= 0;
    el('next-frame').disabled = frame >= length;
    pressed('compare', compare);
    pressed('original', showingOriginal);
    pressed('current', !showingOriginal);
    marks(tape, compare ? original : (pair?.tape ?? opponent), length);
    if (racing) {
      const won = raceView?.winner;
      const line =
        won === 'tie'
          ? 'Dead heat'
          : won === 'ghost'
            ? opponentLabel + ' wins'
            : won === 'you'
              ? 'You win'
              : opponentLabel;
      say('race-vs', line);
      say('target', target !== null ? time(target) : 'Set a time');
      el('race-fill').style.width = Math.min(100, (frame / (target || LIMIT)) * 100) + '%';
    }
    if (live && !pending) pending = requestAnimationFrame(update);
  }

  function stop() {
    playing = recording = false;
    if (pending) cancelAnimationFrame(pending);
    pending = 0;
  }
  function go(n) {
    stop();
    frame = clamp(Math.floor(n), 0, end());
    render();
  }
  function play() {
    if (playing) return go(frame);
    if (!end()) return;
    if (frame >= end()) frame = 0;
    anchor = performance.now();
    origin = frame;
    playing = true;
    render();
  }
  function update() {
    pending = 0;
    if (playing) {
      const to = Math.min(
        end(),
        origin + Math.floor(((performance.now() - anchor) * Number(el('rate').value)) / STEP),
      );
      if (to !== frame) {
        const key = shown().events.find((e) => e.frame > frame && e.frame <= to)?.key;
        if (key) tick(key === 'X' ? 'drop' : 'key');
      }
      frame = to;
      if (frame >= end()) {
        stop();
        if (api.judge && current.start.puzzle) {
          const win = api.judge.judge(shown());
          note(
            win !== null
              ? 'Goal verified at frame ' + win + ' · ' + time(win)
              : 'End of recording. No winning lock.',
          );
        }
      }
    } else if (recording) {
      advance(Math.min(LIMIT, origin + clock()), null);
    }
    render();
  }
  function capture() {
    origin = current.frames;
    anchor = performance.now();
    frame = origin;
    recording = true;
    note(
      inPractice() ? 'Finish the queue. Your clock is running.' : 'Recording · Stop to inspect your inputs.',
    );
  }
  function advance(to, lastKey) {
    for (let n = current.frames + 1; n <= to; n++) {
      const key = n === to ? lastKey : null;
      api.tape.write(current, key);
      frame = current.frames;
      if (manual && api.drive) api.drive.drive(field(), key);
      if (key) tick(key === 'X' ? 'drop' : 'key');
      if (finished(field())) {
        stop();
        if (inPractice()) finishTrial();
        else {
          if (!manual && !changed) original = structuredClone(current);
          note(
            field().game.over
              ? 'Top out. Rewind to try a new route.'
              : 'Queue finished. ' + result(field()) + '.',
          );
          if (!manual) setReaders();
        }
        break;
      }
      if (frame >= LIMIT) {
        stop();
        note('Two minutes recorded. Replay or start a fresh run.');
        break;
      }
    }
  }
  function input(key, count = 1) {
    if (
      mode === 'workshop' ||
      (!manual && !recording && !inPractice()) ||
      finished(field()) ||
      frame >= LIMIT
    )
      return;
    if (key === 'H' && current.start.puzzle) return;
    if (inPractice() && !recording) capture();
    const before = frame;
    const to = manual ? frame + count : Math.max(frame + 1, origin + clock() + 1);
    advance(Math.min(LIMIT, to), key);
    if (manual && before === frame) note('No time elapsed. Check write in tape.js.');
    else if (manual && !finished(field()))
      note(
        level === 1
          ? frame === 12 &&
            current.events.length === 2 &&
            current.events[0].frame === 1 &&
            current.events[1].frame === 12
            ? 'Two inputs, ten quiet frames. The next drill brings the board to life.'
            : key
              ? 'The mark keeps its frame number. Try adding a pause.'
              : 'Time advances. Look at the last event. Did it change?'
          : 'Row ' +
              field().game.piece.row +
              ' · ' +
              (current.start.puzzle ? 'Gravity off' : 'Gravity ' + field().game.dropTimer + ' ms'),
      );
    render();
  }
  function replay() {
    stop();
    if (inPractice()) {
      original = structuredClone(current);
      setReaders();
      changed = false;
      if (opponent)
        pair = { primary: 'You', label: opponentLabel, tape: opponent, seek: api.player.player(opponent) };
      opponent = at = null;
    }
    open('replay');
    note(
      pair
        ? 'Rewind both lanes together. Compare switches to your original run.'
        : 'Use the strip to rewind. Select a mark to edit an input.',
    );
    render();
  }
  function toggleView(originalView, compareView) {
    stop();
    showingOriginal = originalView;
    compare = compareView;
    go(frame);
    if (compare) {
      say('delta', changed ? 'Find the first mismatch.' : 'Erase or replace a key.');
      note('My take is on the left. Gold outlines show changed cells.');
    } else
      note(
        originalView
          ? 'The original is read-only. Take over to create a new ending.'
          : 'Editing your take leaves the original alone.',
      );
  }
  function edit(key) {
    stop();
    current = api.edit.replaceKey(current, frame, key);
    changed = true;
    setReaders();
    if (compare) say('delta', 'Check this change.');
    note((key ? commands[key] + ' set' : 'Key erased') + ' at frame ' + frame + '.');
    render();
  }
  function difference() {
    const read = (tape) => {
      const play = api.player.player(tape);
      return (n) => inspect(play(n));
    };
    const diff = api.difference.firstChange(0, end(), read(original), read(current));
    if (!diff) {
      say('delta', 'No difference found.');
      note('Compared frame 0 through ' + end() + '.');
      return;
    }
    const value = (v) => (v === null ? 'empty' : String(v).slice(0, 12));
    go(diff.frame);
    say('delta', 'Frame ' + diff.frame + ' · ' + diff.field);
    note(
      diff.field === 'stack'
        ? 'The first changed cells are outlined in gold.'
        : 'Original ' +
            value(diff.before) +
            ' → my take ' +
            value(diff.after) +
            '. Step back one frame to check.',
    );
  }

  // Best times are local. Only a replay checked against this exact puzzle can take a lane.
  function bestFor(puzzle, attempt = null) {
    if (!api.race) return null;
    const id = 'blockfall:ghost:' + profile + ':' + api.code.share(puzzle);
    let stored = memory.get(id);
    if (!stored) {
      try {
        stored = api.archive.unpack(localStorage.getItem(id));
      } catch {
        personalOnlyHere = true;
      }
    }
    const best = api.race.bestRun(puzzle, stored, attempt);
    if (best && attempt) {
      const packed = api.archive.pack(best);
      memory.set(id, best);
      try {
        localStorage.setItem(id, packed);
      } catch {
        personalOnlyHere = true;
      }
    }
    return best;
  }
  function showBest() {
    const best = personal && api.judge.judge(personal);
    say(
      'pb',
      best != null ? 'Best ' + time(best) + (personalOnlyHere ? ' · this visit' : '') : 'No best yet',
    );
    el('best').disabled = !personal;
    el('demo').disabled = !shop.route();
  }
  function practice(versus, choice = 'demo', imported = null) {
    const puzzle = shop.puzzle();
    if (!validPuzzle(puzzle)) return note('Finish the board and queue before playing.');
    load(fresh(puzzle), shop.name());
    open(versus ? 'race' : 'trial');
    personal = bestFor(puzzle);
    if (versus) {
      const preferBest = choice === 'best' || !shop.route();
      opponent =
        imported ||
        (preferBest && personal) ||
        (shop.route() ? demonstration(api.tape, puzzle, shop.route()) : null);
      opponentLabel = imported
        ? 'Tape'
        : opponent === personal && personal
          ? 'Your best'
          : opponent
            ? 'Demo'
            : 'Solo';
      target = opponent ? api.judge.judge(opponent) : null;
      at = target !== null ? api.race.race(opponent) : null;
      showBest();
    }
    note(
      versus && !opponent
        ? 'Finish once to set your ghost. The first input starts the clock.'
        : shop.route() === 'CSCX'
          ? 'Try Turn → Slide → Turn → Drop. The first input starts the clock.'
          : 'The first input starts the clock. Finish the queue in one run.',
    );
    render();
  }
  function finishTrial() {
    if (!api.judge) return note(result(field()) + '. Restart or adjust the puzzle in Workshop.');
    finish = api.judge.judge(current);
    if (finish === null)
      return note('Goal missed · ' + result(field()) + '. Replay to inspect the last turn.');
    tick('win');
    const prior = personal && api.judge.judge(personal);
    personal = bestFor(shop.puzzle(), current);
    showBest();
    const record = personal && (prior == null || finish < prior);
    note((record ? 'Personal best' : 'Goal verified') + ' · ' + time(finish) + ' · frame ' + finish + '.');
  }

  on('replay', replay);
  on('workshop', () => {
    if (inPractice()) replay();
    stop();
    open('workshop');
    note('Drag to draw. Each stroke counts as one edit.');
    render();
  });
  on('race', () => practice(true));
  el('preset').addEventListener('change', () => {
    shop.select(Number(el('preset').value));
    if (inPractice()) {
      practice(mode === 'race');
      el('again').focus({ preventScroll: true });
    }
  });
  on('again', () =>
    practice(
      mode === 'race',
      opponentLabel === 'Your best' ? 'best' : 'demo',
      opponentLabel === 'Tape' ? opponent : null,
    ),
  );
  on('demo', () => practice(true));
  on('best', () => practice(true, 'best'));
  on('review', replay);
  on('reset', () => load(fresh(current.start.puzzle), name));
  on('switch', () =>
    current.start.puzzle ? load(fresh(), 'Free play') : load(fresh(examples[4].puzzle), 'Square'),
  );
  on('wait10', () => input(null, 10));
  on('wait25', () => input(null, 25));
  on('prev', () => go(frame - 1));
  on('next-frame', () => go(frame + 1));
  on('play', play);
  el('rate').addEventListener('change', () => {
    origin = frame;
    anchor = performance.now();
  });
  el('frame').addEventListener('input', () => go(Number(el('frame').value)));
  function viewDuel(lanes, label, start = 0, reverse = false) {
    const [left, right] = lanes;
    load(left, label, start);
    pair = {
      duel: true,
      reverse,
      tape: right,
      seek: api.player.player(right),
      primary: reverse ? 'Seat B' : 'Seat A',
      label: reverse ? 'Seat A' : 'Seat B',
    };
    note(
      'Aligned drops · ' +
        left.start.rounds +
        (left.start.rounds === 1 ? ' round.' : ' rounds.') +
        ' The CPU duel records turn order only.',
    );
    render();
  }
  on('match', () => {
    const saved = openDuel(savedDuel(), api.tape);
    const lanes = saved ?? openDuel(JSON.stringify(matchSample), api.tape);
    viewDuel(lanes, saved ? 'Saved duel' : 'Demo duel');
  });
  on('swap', () => viewDuel([pair.tape, original], name, frame, !pair.reverse));
  on('snapshot', () => {
    stop();
    const puzzle = challengeHere(field());
    if (!puzzle) {
      note('The editor fits eight rows. Rewind to a lower stack. No cells were cut off.');
      render();
      return;
    }
    shop.select(-1, puzzle);
    open('workshop');
    note('Stack from frame ' + frame + '. The piece starts at spawn. Adjust the queue and goal.');
    render();
  });
  on('study', () => load(study(api.tape), 'Stack study'));
  on('record', () => {
    load(fresh(), 'Free play');
    capture();
    render();
  });
  on('stop', () => {
    stop();
    if (!changed) {
      original = structuredClone(current);
      setReaders();
    }
    note('Stopped at frame ' + frame + '. Step back or play from the start.');
    render();
  });
  on('take', () => {
    if (!el('archive').hidden) file(false);
    stop();
    current = api.edit.branch(shown(), frame);
    changed = true;
    showingOriginal = compare = false;
    setReaders();
    capture();
    render();
  });
  on('original', () => toggleView(true, false));
  on('current', () => toggleView(false, false));
  on('compare', () => toggleView(false, !compare));
  on('replace', () => edit(el('command').value));
  on('delete', () => edit(null));
  on('jump', difference);
  function exportText() {
    fileRequest++;
    const both = el('lanes').value === 'both' && pair?.duel && !changed;
    const seats = both && (pair.reverse ? [pair.tape, original] : [original, pair.tape]);
    el('file-text').value = both ? packDuel(seats) : api.archive.pack(shown());
  }
  el('lanes').addEventListener('change', exportText);
  el('file-text').addEventListener('input', () => {
    fileRequest++;
  });
  function file(openFile) {
    fileRequest++;
    stop();
    visible('archive', openFile);
    pressed('file', openFile);
    if (openFile) {
      visible('lanes', !!pair?.duel && !changed);
      el('lanes').value = 'one';
      exportText();
    }
    note(openFile ? 'Open a JSON file or paste a recording, then choose Load tape.' : '');
    render();
  }
  on('file', () => file(el('archive').hidden));
  on('close-file', () => file(false));
  on('copy-file', () => copy('file-text'));
  // A file is local data. Preview a checked recording before replacing either lane.
  function checked(text) {
    const tape = api.archive.unpack(text);
    if (tape) return { text: api.archive.pack(tape), name: 'replay' };
    const lanes = openDuel(text, api.tape);
    return lanes ? { text: packDuel(lanes), name: 'duel' } : null;
  }
  on('open-file', () => el('pick-file').click());
  el('pick-file').addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = '';
    const id = ++fileRequest;
    if (file.size > 400000) return note('File too large. A recording can hold up to 100,000 characters.');
    try {
      const text = await file.text();
      if (id !== fileRequest) return;
      const safe = checked(text);
      if (!safe) return note('Invalid tape. Your recording is unchanged.');
      visible('lanes', false);
      el('file-text').value = safe.text;
      note('File checked. Choose Load tape to replace the current run.');
    } catch {
      if (id === fileRequest) note('Could not read this file. Your recording is unchanged.');
    }
  });
  on('save-file', () => {
    const safe = checked(el('file-text').value);
    if (!safe) return note('Invalid tape. Check the recording before saving.');
    const blob = new Blob([safe.text], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'blockfall-' + safe.name + '.json';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1500);
    note('Download requested. Use Open JSON on the other computer.');
  });
  on('load-file', () => {
    const tape = api.archive.unpack(el('file-text').value);
    if (!tape) {
      const match = openDuel(el('file-text').value, api.tape);
      if (match) return viewDuel(match, 'Imported duel');
      return note('Invalid tape. Your recording is unchanged.');
    }
    load(tape, 'Imported run');
  });
  on('use-ghost', () => {
    const tape = api.archive.unpack(el('file-text').value);
    if (!tape?.start.puzzle || api.judge.judge(tape) === null)
      return note('Paste a winning puzzle recording to race it.');
    shop.select(-1, tape.start.puzzle);
    practice(true, 'import', tape);
  });
  for (const button of el('keypad').children)
    button.addEventListener('click', () => input(button.dataset.key));
  document.addEventListener('keydown', (event) => {
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.isComposing ||
      event.target.closest('textarea, input:not([type=range]), select') ||
      mode === 'workshop'
    )
      return;
    const key = event.key;
    if (manual || recording || inPractice()) {
      const code =
        { ArrowLeft: 'L', ArrowRight: 'R', ArrowDown: 'D', ArrowUp: 'C', ' ': 'X' }[key] || key.toUpperCase();
      if (!KEYS.includes(code)) return;
      event.preventDefault();
      if (!event.repeat || 'LRD'.includes(code)) input(code);
    } else if (key === 'ArrowLeft' || key === 'ArrowRight') {
      event.preventDefault();
      go(frame + (key === 'ArrowLeft' ? -1 : 1));
    } else if (key === ' ' && !event.target.closest('button')) {
      event.preventDefault();
      if (!event.repeat) play();
    }
  });

  if (manual) load(fresh(), level === 1 ? 'Input recorder' : 'Free play');
  else {
    load(study(api.tape), 'Stack study', 209);
    if (api.race && location.hash === '#replay') return;
    if (api.race && location.hash === '#workshop') {
      shop.select(3);
      el('workshop').click();
    } else if (api.race) practice(true);
    else if (shop) el('workshop').click();
  }
}
