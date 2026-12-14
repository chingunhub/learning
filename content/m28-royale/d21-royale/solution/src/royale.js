import { roster } from './roster.js';
import { control } from './pilot.js';
import { step } from './duel.js';
import { aim } from './target.js';

export function arena(teams, seed, zone = true) {
  const match = roster(teams, seed, zone);
  match.driver = teams.findIndex((team) => team.human);
  match.seats.forEach((s, i) => {
    s.human = i === match.driver;
    s.mode = teams[i].mode ?? 'cycle';
    s.pin = null;
    s.rank = null;
    s.ended = null;
  });
  return match;
}

export function steer(match, index) {
  if (match.outcome || index === match.driver) return false;
  if (index !== -1 && (!match.seats[index] || match.seats[index].game.over)) return false;
  if (match.driver !== -1) control(match.seats[match.driver], false);
  match.driver = index;
  if (index !== -1) control(match.seats[index], true);
  return true;
}

export function tick(match, dt, key, ask) {
  if (match.paused || match.outcome) return [];
  const keys = [];
  if (match.driver !== -1) keys[match.driver] = key;
  const hits = step(match, dt, keys, ask, aim);
  const alive = match.seats.filter((s) => !s.game.over).length;
  for (const s of match.seats) {
    if (s.ended !== null) continue;
    if (s.game.over || match.outcome) {
      s.rank = s.game.over ? alive + 1 : 1;
      s.ended = match.ms;
    }
  }
  const driver = match.seats[match.driver];
  if (driver?.game.over) {
    control(driver, false);
    match.driver = -1;
  }
  return hits;
}
