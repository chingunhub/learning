import type { Files } from '../api';

export interface Place {
  file: string;
  line?: number;
  column?: number;
  length?: number;
  name?: string;
}

// These drills use named, top-level declarations and relative ES imports.
// Keep this usable even halfway through writing a function with broken syntax.
function outline(file: string, text: string): Place[] {
  if (!/\.[cm]?[jt]sx?$/.test(file)) return [];
  const out: Place[] = [];
  text.split('\n').forEach((line, i) => {
    const m = line.match(
      /^(?:export\s+(?:default\s+)?)?(?:async\s+)?(?:function\s*\*?|class|const|let|var)\s+([A-Za-z_$][\w$]*)/,
    );
    if (m) out.push({ file, line: i + 1, column: m[0].length - m[1].length, name: m[1] });
  });
  return out;
}
export function outlineProject(files: Files) {
  return Object.entries(files).flatMap(([file, text]) => outline(file, text));
}

function resolve(origin: string, relative: string) {
  const parts = origin.split('/').slice(0, -1);
  for (const part of relative.split('/')) {
    if (part === '..') parts.pop();
    else if (part !== '.') parts.push(part);
  }
  return parts.join('/');
}

export function projectLinks(files: Files, focus: readonly string[]) {
  const index = new Map<string, Place[]>();
  const add = (key: string, place: Place) => {
    const choices = index.get(key) ?? [];
    choices.push(place);
    index.set(key, choices);
  };
  for (const path of Object.keys(files)) {
    add(path, { file: path });
    if (path.includes('/')) add(path.split('/').at(-1)!, { file: path });
  }
  for (const symbol of outlineProject(files)) add(symbol.name!, symbol);
  return (text: string, origin?: string): Place | undefined => {
    const key = text.replace(/\(.*\)$/, '').trim();
    if (!key || key.length > 100) return;
    if (origin && /^\.\.?\//.test(key)) {
      const file = resolve(origin, key);
      if (file in files) return { file };
    }
    const options = index.get(key);
    if (!options) return;
    if (origin) {
      const local = options.find((opt) => opt.file === origin);
      if (local) return local;
      // Prefer the named import when both engine and student define a name.
      for (const hit of files[origin]?.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g) ?? []) {
        if (!hit[1].split(',').some((item) => item.trim() === key)) continue;
        const target = options.find((opt) => opt.file === resolve(origin, hit[2]));
        if (target) return target;
      }
    }
    const related = options.filter((p) => focus.includes(p.file));
    if (related.length === 1) return related[0];
    if (options.length === 1) return options[0];
  };
}
export function nextTodo(files: Files, focus: readonly string[], current: string, line: number) {
  const tasks: Place[] = [];
  for (const file of focus) {
    files[file]?.split('\n').forEach((s, i) => {
      const m = s.match(/^\s*(?:\/\/|\/\*|\*)\s*TODO\b/i);
      if (m) tasks.push({ file, line: i + 1, column: s.search(/TODO/i) });
    });
  }
  return (
    tasks.find(
      (p) => focus.indexOf(p.file) > focus.indexOf(current) || (p.file === current && p.line! > line),
    ) ?? tasks[0]
  );
}
