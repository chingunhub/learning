import { measure } from '../cpu/features.js';
import { inspect } from './counter.js';
import { lanes } from './lanes.js';
import { shortFinish } from './memo.js';

export function adapt(view, roots, previous = null, budget = 12) {
  function pick(style, why) {
    const age = previous?.style === style ? previous.age + 1 : 1;
    return { style, why, age };
  }
  if (roots.some((m) => m.perfect)) return pick('perfect', 'clear');

  const { heights, holes } = measure(view.grid);
  const peak = Math.max(...heights);
  const incoming = view.incoming ?? 0;
  if (peak + incoming >= 15 || inspect(view.grid).depth >= 2) return pick('counter', 'pressure');
  if (roots.some((m) => m.piece.type === 'T' && m.spin === 'full' && m.cleared))
    return pick('master', 'spin');
  if (peak <= 4 && shortFinish(view, 3, budget).status === 'solved')
    return pick('perfect', 'finish');
  const lane = lanes(view.grid);
  if (lane.residue === 3 && (lane.ready >= 4 || view.combo > 0)) return pick('wide', 'wall');
  if (roots.some((m) => m.cleared === 4)) return pick('stacker', 'quad');

  if (previous && previous.age < 4) return pick(previous.style, 'stay');
  if (holes >= 3) return pick('counter', 'cover');
  if (peak === 0) return pick('perfect', 'start');
  if (heights[6] === 0) return pick('speed', 'shaft');
  return pick('master', 'open');
}
