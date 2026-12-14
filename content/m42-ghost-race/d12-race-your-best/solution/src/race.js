import { share } from './code.js';
import { judge } from './judge.js';
import { player } from './player.js';

export function bestRun(puzzle, saved, attempt) {
  const code = share(puzzle);
  if (!code) return null;
  let best = null;
  let fastest = Infinity;
  for (const tape of [saved, attempt]) {
    if (!tape || share(tape.start.puzzle) !== code) continue;
    const frame = judge(tape);
    if (frame !== null && frame < fastest) {
      best = tape;
      fastest = frame;
    }
  }
  return structuredClone(best);
}

export function race(ghost) {
  const seek = player(ghost);
  const finish = judge(ghost);
  return function at(frame, liveFinish) {
    const them = finish !== null && finish <= frame ? finish : Infinity;
    const you = liveFinish !== null && liveFinish <= frame ? liveFinish : Infinity;
    let winner = null;
    if (you !== Infinity || them !== Infinity) {
      winner = you === them ? 'tie' : you < them ? 'you' : 'ghost';
    }
    return { ghost: seek(frame), winner };
  };
}
