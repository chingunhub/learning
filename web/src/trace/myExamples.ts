import type { Recording } from './compare';
import type { Trial } from './record';

export interface SavedExample {
  id: string;
  name: string;
  text: string;
}
export const limit = 8;
export const lengthLimit = 16384;
export function readExamples(value: string | null): SavedExample[] {
  if (!value) return [];
  const many = JSON.parse(value);
  if (
    !Array.isArray(many) ||
    many.length > limit ||
    many.some(
      (s) =>
        !s ||
        typeof s.id !== 'string' ||
        !s.id ||
        Object.hasOwn(Object.prototype, s.id) ||
        typeof s.name !== 'string' ||
        typeof s.text !== 'string' ||
        s.text.length > lengthLimit ||
        s.name.length > 48,
    ) ||
    new Set(many.map((s) => s.id)).size !== many.length
  )
    throw Error('Unknown examples format');
  return many;
}

/** A completed script is only a test if it checked something. */
export function verdict(result: Trial) {
  if (!('steps' in result) || result.error !== undefined)
    return { state: 'error', label: 'Stopped', detail: result.error };
  const { checks } = result;
  if (!checks) return { state: 'none', label: 'No checks', detail: 'No console.assert calls ran.' };
  if (checks.failed)
    return {
      state: 'fail',
      label: checks.failed + ' of ' + checks.total + ' failed',
      detail: checks.first?.message,
    };
  return { state: 'pass', label: checks.total + ' passed', detail: undefined };
}
export function failurePoint(result: Recording) {
  const first = result.checks?.first;
  const index = first ? result.steps.findIndex((s) => s.turn >= first.turn) : -1;
  return index < 0 ? Math.max(0, result.steps.length - 1) : index;
}
