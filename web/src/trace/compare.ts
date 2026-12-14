import type { Sample, TraceLog, TracePoint } from '../../../shared/trace';
import { paintLabel } from './paint';

export type Recording = TraceLog & { points: TracePoint[] };

interface Difference {
  field: string;
  before: string;
  after: string;
}

type SampleGroup = Extract<Sample, { type: string }>;
type Aliases = { forward: Map<number, number>; back: Map<number, number> };
const group = (v: Sample | undefined): v is SampleGroup => v !== null && typeof v === 'object';

function describe(v: Sample | undefined): string {
  if (v === undefined) return 'absent';
  if (!group(v)) return JSON.stringify(v);
  return v.type + (v.size === undefined ? '' : '(' + v.size + ')') + (v.id ? ' #' + v.id : '');
}

function compareValue(
  field: string,
  a: Sample | undefined,
  b: Sample | undefined,
  identities: Aliases,
): Difference | undefined {
  if (a === b) return;
  const different = () => ({ field, before: describe(a), after: describe(b) });
  if (!group(a) || !group(b) || a.type !== b.type) return different();
  // Each recording assigns IDs independently. Look for a change in sharing
  // or replacement of an object, not a coincidence of serial numbers.
  if (a.id !== undefined && b.id !== undefined) {
    const left = identities.forward.get(a.id);
    const right = identities.back.get(b.id);
    if ((left !== undefined && left !== b.id) || (right !== undefined && right !== a.id)) {
      if (left !== undefined && right !== undefined)
        return { field: field + ' identity', before: 'previous reference', after: 'different reference' };
      return {
        field: field + ' identity',
        before: left !== undefined ? 'same object' : 'separate object',
        after: right !== undefined ? 'same object' : 'separate object',
      };
    }
    identities.forward.set(a.id, b.id);
    identities.back.set(b.id, a.id);
  }
  if (a.size !== b.size)
    return {
      field: field + (a.type === 'Array' ? '.length' : ' size'),
      before: String(a.size ?? '—'),
      after: String(b.size ?? '—'),
    };
  const x = a.entries ?? [],
    y = b.entries ?? [];
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const name = x[i]?.[0];
    if (name !== y[i]?.[0])
      return { field: field + ' key', before: name ?? 'absent', after: y[i]?.[0] ?? 'absent' };
    const child = field + (/^[A-Za-z_$][\w$]*$/.test(name) ? '.' + name : '[' + name + ']');
    const nested = compareValue(child, x[i][1], y[i][1], identities);
    if (nested) return nested;
  }
}

const show = (p: TracePoint) =>
  p.scope +
  ' · ' +
  {
    call: 'enter',
    test: 'test',
    each: 'loop',
    set: 'create',
    return: 'return',
    step: 'statement',
    break: 'break',
    continue: 'continue',
    throw: 'throw',
    wait: 'wait',
    resume: 'resume',
  }[p.kind];

/** Compare recorded observations in execution order. A cosmetic line edit
 * need not produce a change. Do not claim equivalence outside a recording. */
export function firstChange(a: Recording, b: Recording) {
  const aliases: Aliases = { forward: new Map(), back: new Map() };
  let read = 0;
  let paint = 0;
  const compareLogs = (index: number, countA: number, countB: number) => {
    while (read < Math.max(countA, countB)) {
      const left = read < countA ? a.output[read] : undefined;
      const right = read < countB ? b.output[read] : undefined;
      if (left !== right)
        return {
          index,
          field: 'Console ' + (read + 1),
          before: left ?? 'no output',
          after: right ?? 'no output',
        };
      read++;
    }
  };
  for (let index = 0; index < Math.max(a.steps.length, b.steps.length); index++) {
    const s = a.steps[index],
      t = b.steps[index];
    if (!s || !t || s.turn !== t.turn) {
      const at = (item: typeof s) => (item ? 'step ' + item.turn : 'end');
      return { index, field: 'Recording', before: at(s), after: at(t) };
    }
    const p = a.points[s.point],
      q = b.points[t.point];
    if (p.file !== q.file) return { index, field: 'Source', before: p.file, after: q.file };
    if (p.scope !== q.scope || p.kind !== q.kind)
      return { index, field: 'Execution', before: show(p), after: show(q) };
    while (paint < Math.max(s.drawn ?? 0, t.drawn ?? 0)) {
      const x = paint < (s.drawn ?? 0) ? a.paint?.[paint] : undefined;
      const y = paint < (t.drawn ?? 0) ? b.paint?.[paint] : undefined;
      if (JSON.stringify(x) !== JSON.stringify(y)) {
        const field = 'Canvas call ' + (paint + 1);
        if (x && y && x.kind !== 'size' && y.kind !== 'size' && x.kind === y.kind) {
          const names = { x: 'x', y: 'y', w: 'width', h: 'height', ink: 'colour', alpha: 'opacity' };
          const keys = (Object.keys(names) as (keyof typeof names)[]).filter((k) => x[k] !== y[k]);
          if (keys.length === 1) {
            const key = keys[0];
            return {
              index,
              field: field + ' · ' + names[key],
              before: String(x[key]),
              after: String(y[key]),
            };
          }
        }
        return { index, field, before: paintLabel(x), after: paintLabel(y) };
      }
      paint++;
    }
    for (let j = 0; j < Math.max(p.names.length, q.names.length); j++) {
      if (p.names[j] !== q.names[j])
        return { index, field: 'Name', before: p.names[j] ?? 'absent', after: q.names[j] ?? 'absent' };
      const change = compareValue(p.names[j], s.values[j], t.values[j], aliases);
      if (change) return { index, ...change };
    }
    if (s.values.length > p.names.length || t.values.length > q.names.length) {
      const name = p.kind === 'test' ? 'Condition' : p.kind === 'throw' ? 'Exception' : 'Return';
      const change = compareValue(name, s.values[p.names.length], t.values[q.names.length], aliases);
      if (change) return { index, ...change };
    }
    const logged = compareLogs(index, s.output, t.output);
    if (logged) return logged;
  }
  const index = Math.max(0, b.steps.length - 1);
  const logged = compareLogs(index, a.output.length, b.output.length);
  if (logged) return logged;
  if (a.error !== b.error)
    return { index, field: 'Error', before: a.error ?? 'none', after: b.error ?? 'none' };
  if (a.count !== b.count)
    return { index, field: 'Total steps', before: String(a.count), after: String(b.count) };
}

/** A solution is allowed to use a completely different algorithm. A shared
 * example gives us landmarks on each recording, even when their steps do
 * not line up. Never grade the implementation from one sample. */
export function compareExample(reference: Recording, mine: Recording) {
  function checkpoint(run: Recording, channel: 'output' | 'drawn', position: number) {
    const start = run.steps.findIndex((step) => (step[channel] ?? 0) > position);
    return start < 0 ? Math.max(0, run.steps.length - 1) : start;
  }
  const end = { theirs: Math.max(0, reference.steps.length - 1), mine: Math.max(0, mine.steps.length - 1) };
  for (let i = 0; i < Math.max(reference.output.length, mine.output.length); i++) {
    if (reference.output[i] !== mine.output[i]) {
      return {
        field: 'Print ' + (i + 1),
        before: reference.output[i] ?? 'No output',
        after: mine.output[i] ?? 'No output',
        theirs: checkpoint(reference, 'output', i),
        mine: checkpoint(mine, 'output', i),
      };
    }
  }
  const a = reference.paint ?? [],
    b = mine.paint ?? [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (JSON.stringify(a[i]) !== JSON.stringify(b[i])) {
      return {
        field: 'Draw ' + (i + 1),
        before: paintLabel(a[i]),
        after: paintLabel(b[i]),
        theirs: checkpoint(reference, 'drawn', i),
        mine: checkpoint(mine, 'drawn', i),
      };
    }
  }
  if (reference.error || mine.error) {
    return {
      ...end,
      field: 'Run stopped',
      before: reference.error ?? 'Finished',
      after: mine.error ?? 'Finished',
    };
  }
  const prints = mine.output.length > 0;
  const reported =
    prints && b.length
      ? 'Same recorded prints and drawing calls'
      : prints
        ? 'Same recorded prints'
        : b.length
          ? 'Same recorded drawing calls'
          : 'No prints or drawings to compare';
  return { ...end, reported };
}
