import type { DrillPart } from '../../../shared/drill-part';
import type { Files } from '../api';
import { outlineProject, type Place } from './sourceMap';

/** Resolve against the live editor. A new declaration doesn't have a line
 * yet. Go to the end of that file without inserting or replacing text. */
export function partTarget(part: DrillPart, files: Files): { place: Place; missing: boolean } | undefined {
  const { file, symbol } = part;
  const code = files[file];
  if (code === undefined) return;
  const declarations = outlineProject({ [file]: code });
  const index = declarations.findIndex((p) => p.name === symbol);
  const site = declarations[index];
  // Several jobs can belong to one closure. If a starter comment has
  // disappeared, the public declaration remains a useful place to land.
  if (site && part.cue) {
    const lines = code.split('\n');
    const until = declarations[index + 1]?.line ?? lines.length + 1;
    for (let line = site.line!; line < until; line++) {
      const column = lines[line - 1].indexOf(part.cue);
      if (column !== -1) return { place: { file, line, column, name: symbol }, missing: false };
    }
  }
  if (site) return { place: site, missing: false };
  const lines = code.split('\n');
  return { place: { file, line: lines.length, column: lines.at(-1)!.length }, missing: true };
}
