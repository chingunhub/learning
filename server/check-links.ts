import { parse, type AnyNode } from 'acorn';
import { posix } from 'node:path';
import type { TaskItem } from './content.js';
import type { CheckLink } from '../shared/checks.js';
import type { RunOutput } from './runner.js';

// Point to declarations a check actually calls, including aliased ES imports.
// Do not infer a line of blame from a test name. Locations are resolved in
// the editor, so adding a comment after submitting won't move the destination.
function calls(source: string, focus: readonly string[], file: string, needed: Set<string>) {
  const ast = parse(source, { ecmaVersion: 'latest', sourceType: 'module' });
  const imported = new Map<string, CheckLink>();
  const result = new Map<string, CheckLink[]>();
  for (const part of ast.body) {
    if (part.type !== 'ImportDeclaration' || typeof part.source.value !== 'string') continue;
    const target = posix.join('__tests__', posix.dirname(file), part.source.value);
    if (!focus.includes(target)) continue;
    for (const spec of part.specifiers) {
      if (spec.type === 'ImportNamespaceSpecifier')
        imported.set(spec.local.name, { file: target, name: '*' });
      if (spec.type === 'ImportSpecifier' && spec.imported.type === 'Identifier')
        imported.set(spec.local.name, { file: target, name: spec.imported.name });
    }
  }
  function walk(n: AnyNode, visit: (node: AnyNode) => void) {
    visit(n);
    for (const part of Object.values(n)) {
      const kids = Array.isArray(part) ? part : [part];
      for (const k of kids) if (k && typeof k === 'object' && typeof k.type === 'string') walk(k, visit);
    }
  }
  walk(ast, (node) => {
    if (
      node.type !== 'CallExpression' ||
      node.callee.type !== 'Identifier' ||
      !['test', 'it'].includes(node.callee.name)
    )
      return;
    const [label, fn] = node.arguments;
    if (!fn || label?.type !== 'Literal' || typeof label.value !== 'string' || !needed.has(label.value))
      return;
    const links = new Map<string, CheckLink>();
    walk(fn, (child) => {
      if (child.type !== 'CallExpression' && child.type !== 'NewExpression') return;
      const target = child.callee;
      if (target.type === 'Identifier') {
        const ref = imported.get(target.name);
        if (ref && ref.name !== '*') links.set(ref.file + '#' + ref.name, ref);
      } else if (
        target.type === 'MemberExpression' &&
        !target.computed &&
        target.object.type === 'Identifier' &&
        target.property.type === 'Identifier'
      ) {
        const ref = imported.get(target.object.name);
        if (ref?.name === '*')
          links.set(ref.file + '#' + target.property.name, { file: ref.file, name: target.property.name });
      }
    });
    if (links.size) result.set(label.value, [...links.values()].slice(0, 3));
  });
  return result;
}

export function pointToChecks(task: Pick<TaskItem, 'tests' | 'focus'>, out: RunOutput) {
  const failed = out.results.filter((r) => !r.passed);
  if (!failed.length) return;
  const names = new Set(failed.map((r) => r.name));
  for (const [file, code] of Object.entries(task.tests)) {
    try {
      const byTest = calls(code, task.focus, file, names);
      for (const result of failed) {
        const links = byTest.get(result.name);
        if (links) result.links = links;
      }
    } catch {
      /* Optional links. Non-JavaScript tests still get the original feedback. */
    }
  }
}
