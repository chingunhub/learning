import type { Sample } from '../../../shared/trace';
import type { Recording } from './compare';

/** No expression evaluation. Follow a name and a path through the same
 * serialized observations that are already visible in Values. */
export interface Channel {
  path: string[];
  size?: 'length' | 'size';
}
export function labelOf(channel: Channel) {
  return (
    channel.path
      .map((part, i) => (!i ? part : /^[a-zA-Z_$][\w$]*$/.test(part) ? '.' + part : '[' + part + ']'))
      .join('') + (channel.size ? '.' + channel.size : '')
  );
}

export function atStep(film: Recording, index: number, channel: Channel) {
  const [name, ...path] = channel.path;
  const step = film.steps[index];
  if (!step) return undefined;
  const point = film.points[step.point];
  let value: Sample | undefined = step.values[point.names.indexOf(name)];
  for (const field of path) {
    if (!value || typeof value !== 'object') return undefined;
    value = value.entries?.find(([k]) => k === field)?.[1];
  }
  if (channel.size) return value && typeof value === 'object' ? value.size : undefined;
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  return undefined;
}
export function observe(film: Recording, channel: Channel) {
  return film.steps.map((_, i) => atStep(film, i, channel));
}

// The graph might be keyed by a player name, error message or other text
// supplied at runtime. Only include plain code paths and numeric readings.
export function plotReading(channel: Channel, current: Recording, index: number, pin?: Recording) {
  const path = channel.path.every((part) => /^(?:[a-zA-Z_$][\w$]{0,39}|\d{1,5})$/.test(part))
    ? labelOf(channel)
    : 'selected value';
  const now = atStep(current, index, channel);
  const before = pin && atStep(pin, index, channel);
  const show = (v: typeof now) => (v === undefined ? 'unobserved' : String(v));
  return pin
    ? 'Plot ' + path + ' · pinned ' + show(before) + ' · current ' + show(now)
    : 'Plot ' + path + ' = ' + show(now);
}

type Series = ReturnType<typeof observe>;
export function changes(series: Series) {
  let last: number | boolean | undefined;
  const result: number[] = [];
  series.forEach((value, index) => {
    if (value !== undefined && value !== last) {
      result.push(index);
      last = value;
    }
  });
  return result;
}

export function plot(series: Series, length: number, min: number, max: number) {
  let path = '',
    drawing = false;
  const marks: { index: number; x: number; y: number }[] = [];
  series.forEach((value, index) => {
    if (value === undefined) {
      drawing = false;
      return;
    }
    const x = (index / Math.max(1, length - 1)) * 1000;
    const y = max === min ? 29 : 51 - (44 * (Number(value) - min)) / (max - min);
    // Between observations the state is unknown. Break the stroke across
    // unavailable bindings. Keep single recorded samples visible as dots.
    if (!drawing || series[index - 1] !== value) marks.push({ index, x, y });
    path += drawing ? 'H' + x + 'V' + y : 'M' + x + ' ' + y;
    drawing = true;
  });
  return { path, marks };
}
