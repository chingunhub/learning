import { desk, $, seed } from './src/desk.js';
import { card, time } from './src/card.js';
import { act, letGo } from './src/field.js';
import { show, animate } from './src/show.js';
import { crystal, ring } from './src/ice.js';
import { player, receive } from './src/settle.js';
import { waiting } from './src/packets.js';
import { frame } from './src/frame.js';
import { stageZone, depths } from './src/zoneStarts.js';

export function open(step, { charge, bank, surge, zone }, arcade) {
  const trigger = arcade?.zone ?? 'V';
  const poses = ['One short', 'One quarter', 'Full charge', 'Free play'];
  if (bank) poses.push(...Object.keys(depths));
  const controls = desk(
    {
      nav: `<select id="pose" aria-label="Starting position">${poses.map((p) => '<option>' + p + '</option>').join('')}</select>`,
      strip: '<button data-input="v" id="zone">Zone</button>',
      extra: `<div id="rehearse">
      <button id="skip">+1 second</button>
      ${zone ? '<button id="send">Queue 5</button>' : ''}
    </div>`,
      help: 'V starts the Zone or releases it early. Each filled quarter buys five seconds. The deep banks are practice starts.',
    },
    arcade,
  );
  const solo = $('board');
  let seat, target, fx, ms, previous, started, running, receipt, lastAt, lastSummary;
  $('pose').value =
    step === 9
      ? 'One short'
      : step === 10
        ? 'Lift the floor'
        : step === 11
          ? 'Reach 20'
          : 'Reach 25';
  function reset() {
    seat = player('You', seed());
    target = player('Target', seed());
    stageZone(seat, $('pose').value);
    fx = show();
    ms = 0;
    previous = performance.now();
    running = started = false;
    receipt = null;
    lastAt = -Infinity;
    lastSummary = null;
    $('pause').textContent = 'Start';
    controls.notice(
      trigger +
        ' to activate or release · ' +
        ($('pose').value === 'Free play' ? 'live board' : 'rehearsal'),
    );
    draw();
  }
  function toggle(to) {
    running = to;
    if (!to) letGo(seat.game);
    else {
      started = true;
      controls.enable();
    }
    previous = performance.now();
    $('pause').textContent = to ? 'Pause' : 'Resume';
    controls.notice(to ? trigger + ' to activate or release' : 'Paused · P resumes');
  }

  function replay(note, manual = false) {
    const before = seat.zone;
    const previousBurst = seat.lastBurst;
    if (zone) {
      const result = frame([seat, target], [{ from: 0, to: 1, note }], ms, zone.resolveZone)[0];
      receipt = result;
      if (seat.lastBurst && seat.lastBurst !== previousBurst) celebrate(seat.lastBurst);
      // The practice target only records arrivals. It never attacks by itself.
      target.pending = [];
    } else if (!before.quarters) {
      seat.zone = charge.earn(before, note?.rows ?? 0);
    } else {
      if (note && bank) seat.zone = bank.freeze(before, seat.game, note);
      if (manual || seat.game.over || !charge.timeLeft(seat.zone, ms)) {
        if (surge) celebrate({ ...surge.surge(seat.zone), bank: seat.zone.bank });
        if (bank) bank.thaw(seat.game, !!note || seat.game.over);
        seat.zone = charge.emptyZone(seat.zone.charge);
      }
    }
    if (note) {
      animate(fx, seat.game, 0, note);
      controls.sound.hit(note, seat.zone.quarters ? 0.65 : 0.9);
      if (before.quarters && seat.zone.quarters && note.rows && surge)
        ring(controls.sound, surge.surge(seat.zone));
    }
    if (seat.game.over) {
      running = false;
      $('pause').textContent = 'Again';
      controls.notice('Top out · R to retry');
    }
  }

  function celebrate(summary) {
    lastAt = fx.time;
    lastSummary = summary;
    if (!summary.lines) return;
    controls.sound.melody(surge.flourish(summary.tier));
    const sent = receipt?.sent;
    controls.notice(
      summary.lines +
        ' released · ' +
        summary.total +
        ' power' +
        (sent != null ? ' · ' + sent + ' sent' : ''),
    );
  }

  function input(key) {
    if (!running) return;
    if (key === 'v') {
      const active = !!seat.zone.quarters;
      if (zone) {
        if (!zone.press(seat, ms)) {
          controls.notice('Fill a quarter first · 6 lines');
          return;
        }
      } else if (!active) seat.zone = charge.activate(seat.zone, ms);
      if (active) replay(null, true);
      else if (!seat.zone.quarters) controls.notice('Fill a quarter first · 6 lines');
      else controls.notice('Gravity suspended · ' + trigger + ' releases');
    } else {
      const note = act(seat.game, key);
      if (note || seat.game.over) replay(note);
    }
  }
  function tick(dt) {
    const live = running;
    if (live) {
      ms += dt;
      const frozen = seat.zone.quarters > 0;
      if (frozen && !charge.timeLeft(seat.zone, ms)) replay(null);
      if (running) {
        const note = act(seat.game, null, Math.min(100, dt), !!seat.zone.quarters);
        if (note || seat.game.over) replay(note);
      }
    }
    if (live || !started || seat.game.over) animate(fx, seat.game, Math.min(80, dt));
  }
  function draw() {
    const pref = controls.prefs();
    const z = seat.zone;
    const active = z.quarters > 0;
    const age = fx.time - lastAt;
    const end = lastSummary && age < 1750 && lastSummary.lines && !active;
    const remaining = charge.timeLeft(z, ms);
    const forecast = surge?.surge(z);
    const tier = forecast?.tier ?? 0;
    const incoming = waiting(seat.pending);
    const presentation = crystal(z, ms, remaining, tier, lastSummary, age, pref.still);
    const label = active ? 'Release' : 'Zone';
    if ($('zone').textContent !== label) $('zone').textContent = label;
    controls.sky(fx.time, active ? 0.6 + (0.4 * tier) / 6 : fx.heat, pref.still);
    card(solo, seat.game, fx, {
      ...pref,
      ...presentation,
      heading: active ? 'Zone' : end ? 'Released' : 'Practice',
      face: active ? 'perfect' : 'adaptive',
      subtitle: active
        ? z.bank.length + ' banked'
        : end
          ? lastSummary.lines + ' lines'
          : seat.game.lines + ' cleared',
      clock: active ? time(remaining, 2) : end ? '+' + lastSummary.total : time(ms),
      progress: active ? remaining / (z.quarters * 5000) : z.charge / 24,
      incoming,
      right: active
        ? [
            ['STORED', z.power],
            ['BONUS', forecast?.bonus ?? z.bonus],
            ['PENDING', incoming],
          ]
        : [
            ['SCORE', seat.game.score],
            ['SENT', seat.stats.sent],
            ['PENDING', incoming],
          ],
      mood: end ? 'bliss' : active && z.bank.length >= 16 ? 'hype' : null,
      message: seat.game.over
        ? 'Top out'
        : !running && started
          ? 'Paused'
          : end && zone && receipt?.cancelled
            ? 'Cancelled ' + receipt.cancelled + ' incoming'
            : !started && depths[$('pose').value]
              ? 'Drop to extend the bank'
              : '',
      hint: active
        ? trigger + ' releases the bank'
        : z.charge >= 6
          ? trigger + ' starts the Zone'
          : 'Clear ' + (6 - z.charge) + ' to activate',
    });
  }
  $('pose').onchange = $('seed').onchange = reset;
  $('reset').onclick = () => {
    reset();
    controls.focus();
  };
  $('pause').onclick = () => {
    if (seat.game.over) reset();
    toggle(!running);
    controls.focus();
  };
  if ($('send'))
    $('send').onclick = () => {
      receive(seat, 'Practice', 5, ms);
      controls.notice('Five queued · arriving in 750 ms');
      controls.focus();
      draw();
    };
  $('skip').onclick = () => {
    if (seat.game.over) return;
    if (!running) toggle(true);
    // Move the match by a second, including gravity, in short steps.
    for (let i = 0; i < 20 && running; i++) tick(50);
    previous = performance.now();
    draw();
    controls.focus();
  };
  controls.press = (key) => {
    if (seat.game.over || (!running && started)) return;
    if (!running) toggle(true);
    const now = performance.now();
    tick(now - previous);
    previous = now;
    input(key);
    draw();
  };
  controls.release = (key) => act(seat.game, 'up:' + key);
  controls.blur = () => letGo(seat.game);
  controls.hidden = controls.setup = () => {
    if (running) toggle(false);
  };
  reset();
  function loop(now) {
    const dt = now - previous;
    if (dt >= (running ? 0 : 40)) {
      tick(dt);
      previous = now;
      draw();
    }
  }
  controls.frame(loop);
}
