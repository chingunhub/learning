import type { Recording } from './compare';

export interface TraceLocation {
  file: string;
  line: number;
  name?: string;
}

export interface TraceRequest {
  locations: TraceLocation[];
  fromCheck?: boolean;
}

// One source line can cover several statements, including the call and
// return of a concise arrow. A check points to a declaration, so when that
// function runs we want its actual invocations. A cursor means every stop.
export function recordedVisits(film: Recording, target: TraceLocation) {
  const matches = new Set<number>();
  film.points.forEach((p, id) => {
    if (p.file !== target.file) return;
    if (target.name ? p.kind === 'call' && p.scope === target.name : p.line === target.line) matches.add(id);
  });
  // A function expression can start below its assignment. In case of
  // a shadowed name, only follow an unambiguous declaration.
  if (target.name && matches.size > 1) {
    for (const id of matches) if (film.points[id].line !== target.line) matches.delete(id);
  }
  const visits: number[] = [];
  film.steps.forEach((step, i) => {
    if (matches.has(step.point)) visits.push(i);
  });
  return visits;
}

export function visitLabel(target: TraceLocation) {
  return target.name ?? target.file.split('/').at(-1) + ' · ' + target.line;
}
