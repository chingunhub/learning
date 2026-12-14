/** Plain data only. No object literals, filenames, arbitrary labels or expressions. */
export type Sketch = { frames: string[][]; vault: boolean; width: number; height: number };
export function readSketch(text: string, kind = ''): Sketch | undefined {
  if (text.length > 2700 || (kind !== '' && kind !== 'vault')) return;
  const vault = kind === 'vault';
  const tiles = vault ? /^[.#@$eEaAbB]{1,12}$/ : /^[.IJLOSTZ#X]{1,12}$/;
  const frames: string[][] = [[]];
  let width = 0;
  for (const line of text.trim().split(/\r?\n/)) {
    const row = line.trim();
    const current = frames.at(-1)!;
    if (row === '---') {
      if (!current.length || frames.length === 6) return;
      frames.push([]);
    } else {
      if (!tiles.test(row) || current.length >= 26 || (width && width !== row.length)) return;
      width = row.length;
      current.push(row);
    }
  }
  const height = frames[0].length;
  if (!height || frames.some((frame) => frame.length !== height)) return;
  return { frames, vault, width, height };
}

/** A typed question stays plain text. Only lift one complete, valid board out of it. */
export function questionSketch(message: string) {
  const hit = /^```board( vault)?[ \t]*\r?\n([\s\S]{1,2700}?)\r?\n```[ \t]*\r?$/m.exec(message);
  if (!hit) return;
  const sketch = readSketch(hit[2], hit[1]?.trim());
  if (sketch)
    return {
      sketch,
      before: message.slice(0, hit.index).trimEnd(),
      after: message.slice(hit.index + hit[0].length).trimStart(),
    };
}

export function changesInSketch({ frames }: Sketch, index: number) {
  if (index === 0) return 'Starting position';
  const prev = frames[index - 1].join('');
  let changes = 0;
  for (const [i, ch] of [...frames[index].join('')].entries()) if (ch !== prev[i]) changes++;
  return changes === 0 ? 'Same position' : changes === 1 ? '1 cell changed' : changes + ' cells changed';
}
