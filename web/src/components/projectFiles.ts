import { javascriptLanguage } from '@codemirror/lang-javascript';
import type { Files } from '../api';
import type { Place } from './sourceMap';

export type Match = Place & { line: number; column: number; length: number; text: string };
export function searchFiles(
  files: Files,
  ordered: string[],
  term: string,
  exact: boolean,
  word: boolean,
  limit = 180,
) {
  const results: Match[] = [];
  const input = term.trim();
  if (!input || input.length > 256) return { results, more: false };
  // The query is literal text. Keep the same UTF-16 offsets that CodeMirror uses.
  const safe = input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const expression = new RegExp(
    word ? '(?<![\\p{L}\\p{N}_$])' + safe + '(?![\\p{L}\\p{N}_$])' : safe,
    exact ? 'gu' : 'giu',
  );
  for (const file of ordered) {
    const lines = files[file].split('\n');
    for (let i = 0; i < lines.length; i++) {
      const text = lines[i];
      for (const match of text.matchAll(expression)) {
        if (results.length >= limit) return { results, more: true };
        results.push({ file, line: i + 1, column: match.index, length: match[0].length, text });
      }
    }
  }
  return { results, more: false };
}

export interface Connection {
  from: string;
  to: string;
  site: Place;
  names: string;
  found: boolean;
  supplied: boolean;
}
type Step = { file: string; via?: Connection };
export type Route = { start: string; steps: Step[] };
export type Graph = { links: Connection[]; entries: { file: string; name: string }[] };

function routeImport(file: string, path: string) {
  if (!path.startsWith('.')) return path;
  const pieces = file.split('/').slice(0, -1);
  for (const part of path.split('/')) {
    if (part === '..') {
      if (!pieces.length) return path;
      pieces.pop();
    } else if (part !== '.' && part) pieces.push(part);
  }
  return pieces.join('/');
}

// Use the editor's error-tolerant syntax tree. Even a partly written function
// should not prevent a learner from following the imports above it.
export function imports(files: Files, file: string) {
  const source = files[file];
  const links: Connection[] = [];
  if (!/\.[cm]?[jt]sx?$/.test(file) || !/(import|export)\b/.test(source)) return links;
  const tree = javascriptLanguage.parser.parse(source);
  for (let node = tree.topNode.firstChild; node; node = node.nextSibling) {
    if (node.name !== 'ImportDeclaration' && node.name !== 'ExportDeclaration') continue;
    const spec = node.getChild('String');
    if (!spec) continue;
    const path = source.slice(spec.from + 1, spec.to - 1);
    const to = routeImport(file, path);
    const names = source
      .slice(node.from, spec.from)
      .replace(/^(import|export)\s*/, '')
      .replace(/\s*from\s*$/, '')
      .replace(/[{}]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 250);
    const site = {
      file,
      line: source.slice(0, node.from).split('\n').length,
      column: node.from - source.lastIndexOf('\n', node.from - 1) - 1,
    };
    links.push({
      from: file,
      to,
      site,
      names,
      found: Object.hasOwn(files, to),
      supplied: to.startsWith('@blockfall/'),
    });
  }
  return links;
}

// Parsing the late-game workspace in one turn can block a slow computer.
// Give layout and typing a turn every few milliseconds. A closed picker does no work.
export function indexImports(files: Files, preview: string | undefined, deliver: (g: Graph) => void) {
  const links: Connection[] = [];
  const entries = [
    { file: preview || 'preview.js', name: 'Browser' },
    { file: 'court.js', name: 'Server' },
    { file: 'src/planner.js', name: 'Worker' },
  ].filter((item) => Object.hasOwn(files, item.file));
  const names = Object.keys(files);
  let i = 0;
  let timer: number;
  function advance() {
    const begin = performance.now();
    while (i < names.length && performance.now() - begin < 6) links.push(...imports(files, names[i++]));
    if (i === names.length) deliver({ links, entries });
    else timer = window.setTimeout(advance, 0);
  }
  timer = window.setTimeout(advance, 0);
  return () => window.clearTimeout(timer);
}

/** One shortest static import path per entry. This is a project diagram, not a call stack. */
export function pathsTo({ links, entries }: Graph, file: string) {
  const byName = new Map<string, Connection[]>();
  for (const edge of links)
    if (edge.found) {
      const next = byName.get(edge.from) ?? [];
      next.push(edge);
      byName.set(edge.from, next);
    }
  const routes: Route[] = [];
  for (const root of entries) {
    const seen = new Set([root.file]);
    const queue: Step[][] = [[{ file: root.file }]];
    for (const path of queue) {
      const end = path.at(-1)!.file;
      if (end === file) {
        routes.push({ start: root.name, steps: path });
        break;
      }
      for (const via of byName.get(end) ?? []) {
        if (seen.has(via.to)) continue;
        seen.add(via.to);
        queue.push([...path, { file: via.to, via }]);
      }
    }
  }
  return routes;
}
