export interface DifferenceLine {
  left?: number;
  right?: number;
  text: string;
}

/** Longest common subsequence over the changed middle of two files.
 * Trim common ends first, then bound memory even for a pasted large file. */
export function difference(before: string, after: string) {
  const a = before.replace(/\r\n/g, '\n').split('\n'),
    b = after.replace(/\r\n/g, '\n').split('\n');
  let i = 0,
    j = 0,
    p = a.length,
    q = b.length;
  const lines: DifferenceLine[] = [];
  const keep = () => lines.push({ text: a[i], left: ++i, right: ++j });
  const remove = () => lines.push({ text: a[i], left: ++i });
  const add = () => lines.push({ text: b[j], right: ++j });
  while (i < p && j < q && a[i] === b[j]) keep();
  while (i < p && j < q && a[p - 1] === b[q - 1]) {
    p--;
    q--;
  }
  const base = i;
  if ((p - i) * (q - j) <= 1_000_000 && p > i && q > j) {
    const stride = q - j + 1;
    const matrix = new Uint32Array((p - i + 1) * stride);
    const pos = (l: number, r: number) => (l - base) * stride + r - base;
    for (let l = p - 1; l >= i; l--)
      for (let r = q - 1; r >= j; r--) {
        const n = pos(l, r);
        matrix[n] = a[l] === b[r] ? 1 + matrix[n + stride + 1] : Math.max(matrix[n + stride], matrix[n + 1]);
      }
    while (i < p && j < q) {
      const n = pos(i, j);
      if (a[i] === b[j]) keep();
      else if (matrix[n + stride] >= matrix[n + 1]) remove();
      else add();
    }
  }
  while (i < p) remove();
  while (j < q) add();
  while (i < a.length) keep();
  return lines;
}

/** A folded run is a button so an explanation just outside a change
 * is never far away. Paging keeps large pasted examples inexpensive. */
export function visibleLines(lines: DifferenceLine[], opened: Set<number>, pageSize = 150) {
  const result: (DifferenceLine | { start: number; length: number })[] = [];
  const shared = (line: DifferenceLine) => !!line.left && !!line.right;
  let pos = 0;
  function fold(from: number, to: number) {
    if (to <= from) return;
    if (opened.has(from)) result.push(...lines.slice(from, to));
    else result.push({ start: from, length: to - from });
  }
  while (pos < lines.length) {
    const same = shared(lines[pos]);
    const from = pos;
    while (pos < lines.length && shared(lines[pos]) === same) pos++;
    const amount = pos - from;
    if (same && amount > 7) {
      const head = from === 0 ? 0 : 3,
        tail = pos === lines.length ? 0 : 3;
      result.push(...lines.slice(from, from + head));
      for (let k = from + head; k < pos - tail; k += pageSize) fold(k, Math.min(k + pageSize, pos - tail));
      result.push(...lines.slice(pos - tail, pos));
    } else if (amount > pageSize) {
      result.push(...lines.slice(from, from + pageSize));
      for (let k = from + pageSize; k < pos; k += pageSize) fold(k, Math.min(k + pageSize, pos));
    } else result.push(...lines.slice(from, pos));
  }
  return result;
}
