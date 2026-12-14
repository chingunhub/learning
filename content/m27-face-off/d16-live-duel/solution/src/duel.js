import { frame, verdict } from './frame.js';
import { settle } from './settle.js';
import { resolveZone } from './zone.js';
import { timeLeft } from './charge.js';
import { forget, arm, drive } from './pilot.js';
import { humanTurn, think, opposite } from './inputPhase.js';

export function step(match, dt, keys = [], ask = think, target = opposite) {
  if (match.paused || match.outcome) return [];
  match.ms += dt;
  const { seats, ms } = match;
  const hits = [];

  function apply(turns) {
    const results = frame(seats, turns, ms, (s, n, t) =>
      s.useZone ? resolveZone(s, n, t) : settle(s, n, t),
    );
    for (const result of results) {
      const { from } = result;
      const note = turns.find((turn) => turn.from === from).note;
      if (note) seats[from].placed++;
      hits.push({ ...result, note, at: ms });
    }
  }

  const expired = [];
  seats.forEach((seat, i) => {
    if (!seat.game.over && seat.zone.quarters && !timeLeft(seat.zone, ms)) {
      forget(seat);
      expired.push({ from: i, to: target(seats, i), note: null });
    }
  });
  apply(expired);

  const locks = [];
  seats.forEach((seat, i) => {
    if (seat.game.over) return;
    let note;
    if (seat.human) note = humanTurn(seat, ms, dt, keys[i]);
    else {
      if (!seat.program) {
        const pick = ask(seat, ms);
        if (pick === null) seat.game.over = true;
        else if (pick) arm(seat, pick, ms, seat.tempoRandom());
      }
      note = drive(seat, ms);
    }
    if (note !== undefined) locks.push({ from: i, to: target(seats, i), note });
  });
  apply(locks);
  match.outcome = verdict(seats);
  return hits;
}
