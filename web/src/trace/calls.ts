import type { TraceCall } from '../../../shared/trace';
import type { Recording } from './compare';

export interface Span {
  id: number;
  name: string;
  visit: number;
  mode: TraceCall['mode'] | 'example';
  row: number;
  start: number;
  end: number;
  own: number[];
  waits: { pause: number; back?: number }[];
}

/** Assign a lane to each invocation for its lifetime. Siblings reuse the
 * lane. Concurrent asynchronous calls need separate lanes even when they
 * resume in the order they started. Coordinates count steps, not time. */
export function callTimeline(film: Recording) {
  const end = Math.max(0, film.steps.length - 1);
  const root: Span = {
    id: -1,
    name: 'Example',
    visit: 0,
    mode: 'example',
    row: 0,
    start: 0,
    end,
    own: [],
    waits: [],
  };
  const rows = [end];
  const visits = new Map<number, number>();
  // After a large loop we may only have one trailing checkpoint.
  function stop(turn: number) {
    const i = film.steps.findLastIndex((s) => s.turn <= turn);
    return Math.max(0, i);
  }
  const calls = (film.calls ?? []).map((c, id): Span => {
    const visit = (visits.get(c.point) ?? 0) + 1;
    visits.set(c.point, visit);
    const start = stop(c.first);
    const last = c.last === undefined ? end : Math.max(start, stop(c.last));
    const gap = rows.findIndex((finish) => finish < start);
    const row = gap < 0 ? rows.length : gap;
    rows[row] = last;
    return {
      id,
      visit,
      name: film.points[c.point].scope,
      mode: c.mode,
      row,
      start,
      end: last,
      own: [],
      waits: [],
    };
  });
  const all = [root, ...calls];
  let paused = false;
  for (const [index, step] of film.steps.entries()) {
    const call = step.call === undefined ? root : calls[step.call];
    if (!call) continue;
    call.own.push(index);
    const kind = film.points[step.point].kind;
    // A rejected await can resume directly inside catch, bypassing a
    // success expression. The next recorded statement in this invocation
    // marks that boundary. Never attribute its neighbour's event to it.
    const last = call.waits.at(-1);
    if (last && last.back === undefined) last.back = index;
    if (kind === 'wait') {
      call.waits.push({ pause: index });
      paused = true;
    }
  }
  return { all, root, calls, lanes: rows.length, paused };
}

export function atCall(film: Recording, map: ReturnType<typeof callTimeline>, index: number) {
  const id = film.steps[index]?.call;
  const current = (id === undefined ? map.root : map.calls[id]) ?? map.root;
  const left = current.own.findLast((i) => i < index);
  const right = current.own.find((i) => i > index);
  const when = current.waits.find((w) => w.pause === index);
  return { current, left, right, when };
}
