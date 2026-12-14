// Follow an actual decision one command at a time. The old turn viewer
// is enough until the live driver is introduced in drill 15.
import { cast, choose } from './rivals/choose.js';
import { roster } from './src/roster.js';
import { snapshot } from './src/snapshot.js';
import { scene, positions } from './src/choices.js';
import { desk, $, names, seed } from './src/desk.js';
import { act, command, letGo } from './src/field.js';
import { press, resolveZone } from './src/zone.js';
import { card, time } from './src/card.js';
import { animate, show } from './src/show.js';
import { waiting } from './src/packets.js';
import { crystal } from './src/ice.js';
import { surge, flourish } from './src/surge.js';
import { timeLeft } from './src/charge.js';

export function open(step, { tactics, rhythm, pilot }) {
  const controls = desk({
    nav: `<select id="scene" aria-label="Scenario">${positions.map((s) => '<option>' + s + '</option>').join('')}</select>`,
    extra: `<div id="rehearse">
      <select id="cpu" aria-label="CPU">${cast.map((s) => '<option value="' + s + '">' + names[s] + '</option>').join('')}</select>
      ${pilot ? '<button id="owner">Take over</button>' : '<button id="advance">Step</button>'}
      <button id="tactics" aria-pressed="true">Coach on</button>
    </div><div id="trackline"><meter id="route" min="0" max="1" value="0"></meter><span id="command"></span></div>`,
    strip: pilot ? '<button data-input="v" id="zone">Zone</button>' : '',
    options: rhythm
      ? '<label>Base PPS<input type="number" min="0.5" max="5" step="0.1" id="pps" value="2"></label><label>Quarter speed<input type="checkbox" id="slow" checked></label>'
      : '',
    training: !pilot,
    help:
      'A choice is ready before the first input. Change the coach to replay the same start. ' +
      (pilot
        ? 'Take over mid-route, then return the changed pose.'
        : 'Step advances to the next recorded input.'),
  });
  $('cpu').value = 'wide';
  $('strip').hidden = true;
  let seat,
    fx,
    ms,
    last,
    playing,
    useCoach = true,
    preview,
    burstAt,
    previous,
    description,
    done;
  function reset() {
    seat = roster(
      [{ id: 'Practice', face: $('cpu').value, pps: Number($('pps')?.value ?? 2) }],
      seed(),
    ).seats[0];
    scene(seat, $('scene').value);
    ms = 0;
    fx = show();
    preview = null;
    burstAt = -Infinity;
    last = performance.now();
    playing = false;
    previous = 'Ready';
    description = '';
    done = false;
    request();
    draw(0);
  }
  function request() {
    if (seat.game.over || seat.human || seat.program || preview) return;
    const view = snapshot(seat);
    const plan = (useCoach ? tactics.coach : choose)(view, seat.face);
    if (!plan) {
      description = 'No route yet';
      playing = false;
      return;
    }
    if (pilot) {
      if (!pilot.arm(seat, plan, ms, 0.5)) {
        description = 'Arm a route first';
        playing = false;
        return;
      }
    } else {
      const duration = rhythm?.tempo(seat.pps, plan.style, 0.5);
      const steps = rhythm
        ? rhythm.schedule(plan.moves, ms, duration)
        : plan.moves.map((key, i) => ({ key, at: ms + 160 * (i + 1) }));
      if (steps.length) preview = { pick: plan, steps, index: 0 };
      else {
        description = 'Waiting for a schedule';
        playing = false;
        return;
      }
    }
    description = plan.reason;
  }
  function apply(note) {
    const old = seat.lastBurst;
    const result = resolveZone(seat, note, ms);
    seat.stats.sent += result.outgoing;
    if (old !== seat.lastBurst) {
      burstAt = fx.time;
      if (seat.lastBurst.lines) controls.sound.melody(flourish(seat.lastBurst.tier));
    }
    if (note) {
      seat.placed++;
      animate(fx, seat.game, 0, note);
      controls.sound.hit(note);
    }
    if (seat.game.over || !pilot) {
      playing = false;
      done = true;
    }
  }
  function demo(at) {
    if (!preview) return;
    while (
      preview &&
      preview.index < preview.steps.length &&
      preview.steps[preview.index].at <= at
    ) {
      const { key } = preview.steps[preview.index++];
      previous = key;
      if (key === 'activate') press(seat, ms);
      else if (key === 'release') {
        press(seat, ms);
        apply(null);
        preview = null;
      } else {
        const result = command(seat.game, key);
        if (key === 'drop') {
          apply(result);
          preview = null;
        }
      }
    }
  }
  function tick(dt) {
    ms += dt;
    if (seat.zone.quarters && !timeLeft(seat.zone, ms)) {
      if (pilot) pilot.forget(seat);
      preview = null;
      apply(null);
      if (done) return;
    }
    if (seat.human) {
      const note = act(seat.game, null, dt, !!seat.zone.quarters);
      if (note || seat.game.over) apply(note);
    } else if (pilot) {
      request();
      const p = seat.program;
      const note = pilot.drive(seat, ms);
      if (p && p.index) previous = p.steps[p.index - 1].key;
      if (note !== undefined) apply(note);
    } else demo(ms);
  }
  function draw(dt) {
    const g = seat.game;
    animate(fx, g, dt);
    const pref = controls.prefs(),
      p = seat.program ?? preview;
    const z = seat.zone;
    const style = p?.pick.style ?? seat.last?.style ?? seat.face;
    const remaining = timeLeft(z, ms);
    const tier = surge(z).tier;
    const reason =
      {
        borrow: 'Borrow T-spin',
        protect: 'Protect streak',
        clear: 'Clear',
        build: 'Build',
        stack: 'Stack',
        empty: 'Perfect clear',
        guard: 'Defend',
        finish: 'PC route',
        blueprint: 'Spin opening',
        setup: 'Setup',
        spin: 'Spin',
        escape: 'Escape',
      }[description] ?? description;
    const tag = seat.human ? 'Your turn' : names[seat.face];
    controls.sky(fx.time, fx.heat, pref.still);
    card($('board'), g, fx, {
      ...pref,
      ...crystal(z, ms, remaining, tier, seat.lastBurst, fx.time - burstAt, pref.still),
      face: seat.face,
      heading: tag,
      subtitle: seat.human ? 'Manual' : style === seat.face ? reason : names[style],
      clock: time(ms, 2),
      incoming: waiting(seat.pending),
      right: [
        ['LINES', g.lines],
        ['SPINS', g.spins],
        ['SENT', seat.stats.sent],
      ],
      hint: g.over
        ? 'Top out'
        : description === 'make room'
          ? 'Protect a streak'
          : description === 'borrow'
            ? 'Take the open spin'
            : 'Follow the next input',
    });
    $('pause').textContent = done ? 'Replay' : playing ? 'Pause' : ms === 0 ? 'Start' : 'Resume';
    if (pilot) {
      $('owner').textContent = seat.human ? 'Hand back' : 'Take over';
      $('owner').disabled = done;
      $('strip').hidden = !seat.human;
      $('zone').textContent = z.quarters ? 'Release' : 'Zone';
    } else $('advance').disabled = done || !p;
    $('route').value = p ? p.index / p.steps.length : done ? 1 : 0;
    const next = p?.steps[p.index];
    $('command').textContent = next
      ? p.index +
        '/' +
        p.steps.length +
        ' · ' +
        next.key +
        ' at ' +
        (next.at / 1000).toFixed(2) +
        's'
      : previous;
    controls.notice(
      seat.human
        ? 'Your keyboard controls this piece.'
        : done
          ? g.over
            ? 'No room left'
            : g.lines + ' lines · ' + g.spins + ' spins'
          : p
            ? 'Last input · ' + previous + (seat.face !== style ? ' · ' + reason : '')
            : description || 'Waiting for a decision',
    );
  }
  function focus() {
    last = performance.now();
    controls.enable();
    controls.focus();
  }
  $('pause').onclick = () => {
    if (done) reset();
    playing = !playing;
    focus();
    draw(0);
  };
  $('reset').onclick = () => {
    reset();
    controls.focus();
  };
  $('cpu').onchange = $('scene').onchange = $('seed').onchange = reset;
  if ($('pps')) $('pps').onchange = reset;
  $('tactics').onclick = () => {
    useCoach = !useCoach;
    $('tactics').setAttribute('aria-pressed', String(useCoach));
    $('tactics').textContent = useCoach ? 'Coach on' : 'Coach off';
    reset();
    controls.focus();
  };
  if ($('advance'))
    $('advance').onclick = () => {
      if (!preview) return;
      focus();
      playing = false;
      tick(Math.max(0, preview.steps[preview.index].at - ms));
      draw(0);
    };
  if (pilot)
    $('owner').onclick = () => {
      pilot.control(seat, !seat.human);
      focus();
      request();
      playing = true;
      draw(0);
    };
  controls.press = (key) => {
    if (!pilot) {
      if (key === ' ') $('advance').click();
      return;
    }
    if (!seat.human || !playing || done) return;
    previous = key === ' ' ? 'drop' : key;
    if (key === 'v') {
      press(seat, ms);
      if (seat.release) apply(null);
      return;
    }
    const note = act(seat.game, key);
    if (note || seat.game.over) apply(note);
  };
  controls.release = (key) => act(seat.game, 'up:' + key);
  controls.setup = controls.hidden = () => {
    playing = false;
    letGo(seat.game);
  };
  controls.blur = () => letGo(seat.game);
  function loop(now) {
    if ((playing || now - last >= 38) && now >= last) {
      const dt = Math.min(90, now - last) * ($('slow')?.checked ? 0.25 : 1);
      last = now;
      if (playing && !done) tick(dt);
      draw(playing || done ? dt : 0);
    }
    requestAnimationFrame(loop);
  }
  reset();
  requestAnimationFrame(loop);
}
