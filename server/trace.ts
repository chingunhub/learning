import { parse, type AnyNode, type Pattern, type VariableDeclaration } from 'acorn';
import { build, type Plugin } from 'esbuild';
import { posix } from 'node:path';
import { EXAMPLE, type TraceBuild, type TraceKind, type TracePoint } from '../shared/trace.js';
import type { Files } from './runner.js';

function bindings(pattern: Pattern): string[] {
  switch (pattern.type) {
    case 'Identifier':
      return [pattern.name];
    case 'RestElement':
      return bindings(pattern.argument);
    case 'AssignmentPattern':
      return bindings(pattern.left);
    case 'ArrayPattern':
      return pattern.elements.flatMap((p) => (p ? bindings(p) : []));
    case 'ObjectPattern':
      return pattern.properties.flatMap((p) =>
        bindings(p.type === 'RestElement' ? p.argument : (p.value as Pattern)),
      );
    default:
      return [];
  }
}

type Scope = { name: string; vars: string[]; frame?: string };
const namesOf = (n: VariableDeclaration) => n.declarations.flatMap((d) => bindings(d.id));
const inside = (s: Scope, names: string[] = [], name = s.name): Scope => ({
  name,
  vars: [...s.vars, ...names],
  frame: s.frame,
});

/** Only carry captured names into a nested function. Copying every enclosing
 * array on every filter/map call used the whole recording budget, leaving no
 * room to inspect the callback's own argument or the decision at the end. */
function captured(node: AnyNode, outer: string[], local: string[]) {
  const names = new Set<string>();
  function collect(n: AnyNode) {
    if (n.type === 'Identifier') {
      names.add(n.name);
      return;
    }
    for (const [key, value] of Object.entries(n)) {
      if (key === 'property' && n.type === 'MemberExpression' && !n.computed) continue;
      if (key === 'key' && n.type === 'Property' && !n.computed) continue;
      for (const child of Array.isArray(value) ? value : [value]) {
        if (child && typeof child === 'object' && typeof child.type === 'string') collect(child as AnyNode);
      }
    }
  }
  if (outer.length) collect(node);
  return outer.filter((name) => names.has(name) && !local.includes(name));
}

/** Instrument only the example and the lesson's focus files. Preserve the original
 * expression, its evaluation count and its value. In particular, don't replace a
 * return with two statements or insert anything between a for and its label. */
export function instrument(source: string, file: string, points: TracePoint[]) {
  const tree = parse(source, {
    ecmaVersion: 'latest',
    sourceType: 'module',
    locations: true,
    preserveParens: true,
  });
  if (file === EXAMPLE && tree.body.some((n) => n.type.startsWith('Export')))
    throw new Error('Run a call or use console.log in example.js. Export functions from your drill files.');
  const edits = new Map<number, string[]>();
  function put(pos: number, code: string) {
    if (!edits.has(pos)) edits.set(pos, []);
    edits.get(pos)!.push(code);
  }
  function point(node: AnyNode, scope: Scope, kind: TraceKind, expression?: string) {
    const names = [...new Set(scope.vars)].slice(-14);
    const line = node.loc!.start.line;
    const id = points.push({ file, line, scope: scope.name, kind, names, expression }) - 1;
    const read =
      '()=>[' + names.map((k) => '()=>' + k).join(',') + ']' + (scope.frame ? ',' + scope.frame : '');
    return {
      id,
      mark: '__bfHere(' + id + ');',
      after: ';__bfTap(' + id + ',void 0,' + read + ');',
      start: '(__bfHere(' + id + '),__bfTap(' + id + ',(',
      end: '),' + read + '))',
    };
  }
  function expression(value: AnyNode, s: Scope, kind: TraceKind, where: AnyNode = value) {
    const title =
      kind === 'test'
        ? source.slice(value.start, Math.min(value.end, value.start + 80)).replace(/\s+/g, ' ')
        : undefined;
    const p = point(where, s, kind, title);
    put(value.start, p.start);
    visit(value, s);
    put(value.end, p.end);
  }
  function body(node: AnyNode, s: Scope, each = '') {
    if (node.type === 'BlockStatement') {
      put(node.start + 1, each);
      list(node.body, inside(s));
    } else {
      // A block keeps the extra instructions inside the same branch.
      put(node.start, '{' + each);
      visit(node, inside(s));
      put(node.end, '}');
    }
  }
  function list(nodes: AnyNode[], s: Scope) {
    for (const node of nodes) visit(node, s);
  }
  function visit(n: AnyNode, s: Scope, alias?: string) {
    switch (n.type) {
      case 'Program':
        return list(n.body, s);
      case 'ImportDeclaration':
      case 'ExportAllDeclaration':
        return;
      case 'BlockStatement':
        return list(n.body, inside(s));
      case 'ExportDefaultDeclaration':
      case 'ExportNamedDeclaration':
        if (n.declaration?.type === 'VariableDeclaration') {
          n.declaration.declarations.forEach((d) => visit(d, s));
          s.vars.push(...namesOf(n.declaration));
          put(n.end, point(n, s, 'set').after);
        } else if (n.declaration) visit(n.declaration, s);
        return;
      case 'FunctionDeclaration':
      case 'FunctionExpression':
      case 'ArrowFunctionExpression': {
        const name = (n.type !== 'ArrowFunctionExpression' && n.id?.name) || alias || 'callback';
        // Keep large module tables out of the way of the arguments in a drill.
        const args = n.params.flatMap(bindings);
        const vars = s.name === 'Module' ? [] : captured(n.body, s.vars, args);
        const fn = inside({ ...s, vars }, args, name);
        // A lexical ticket follows one invocation through recursion, await
        // and exceptions. A single global call stack would mislabel an older
        // continuation when a newer async call is still waiting.
        let ticket = '__bfFrame' + n.start;
        while (source.includes(ticket)) ticket += '_';
        fn.frame = ticket;
        const call = point(n, fn, 'call');
        const mode = n.generator ? 'generator' : n.async ? 'async' : 'sync';
        const enter = ';const ' + ticket + '=__bfTap.enter(' + call.id + ',"' + mode + '");try{' + call.after;
        const leave = '}finally{__bfTap.leave(' + ticket + ')}';
        if (n.body.type === 'BlockStatement') {
          let start = n.body.start + 1;
          for (const statement of n.body.body) {
            if (statement.type !== 'ExpressionStatement' || !statement.directive) break;
            start = statement.end;
          }
          put(start, enter);
          list(n.body.body, fn);
          const exit = { ...n.body, loc: { start: n.body.loc!.end, end: n.body.loc!.end } };
          put(n.body.end - 1, point(exit, fn, 'return').after + leave);
        } else {
          put(n.body.start, '{' + enter + 'return ');
          expression(n.body, fn, 'return');
          put(n.body.end, ';' + leave + '}');
        }
        return;
      }
      case 'AwaitExpression': {
        // Leave the await itself in place. Observing either side directly
        // preserves the number and order of promise jobs.
        const resumed = point(n, s, 'resume');
        put(n.start, resumed.start);
        expression(n.argument, s, 'wait', n);
        put(n.end, resumed.end);
        return;
      }
      case 'VariableDeclarator':
        if (n.init) visit(n.init, s, n.id.type === 'Identifier' ? n.id.name : undefined);
        return;
      case 'VariableDeclaration': {
        const scoped = inside(s, namesOf(n));
        const p = point(n, scoped, 'set');
        put(n.start, p.mark);
        n.declarations.forEach((d) => visit(d, s));
        s.vars.push(...namesOf(n));
        put(n.end, p.after);
        return;
      }
      case 'ExpressionStatement': {
        if (n.directive) return;
        const p = point(n, s, 'step');
        put(n.start, p.mark);
        visit(n.expression, s);
        put(n.end, p.after);
        return;
      }
      case 'ReturnStatement':
      case 'ThrowStatement':
        if (n.argument) expression(n.argument, s, n.type === 'ThrowStatement' ? 'throw' : 'return', n);
        else {
          const p = point(n, s, 'return');
          put(n.start + 6, ' ' + p.start + 'void 0' + p.end);
        }
        return;
      case 'IfStatement':
        expression(n.test, s, 'test');
        body(n.consequent, s);
        if (n.alternate) body(n.alternate, s);
        return;
      case 'ForStatement': {
        if (n.init?.type === 'VariableDeclaration') n.init.declarations.forEach((d) => visit(d, s));
        else if (n.init) visit(n.init, s);
        const loop = inside(s, n.init?.type === 'VariableDeclaration' ? namesOf(n.init) : []);
        if (n.test) expression(n.test, loop, 'test');
        body(n.body, loop, n.test ? '' : point(n, loop, 'each').after);
        return;
      }
      case 'WhileStatement':
      case 'DoWhileStatement':
        expression(n.test, s, 'test');
        body(n.body, s);
        return;
      case 'ForInStatement':
      case 'ForOfStatement': {
        const loop = inside(s, n.left.type === 'VariableDeclaration' ? namesOf(n.left) : []);
        body(n.body, loop, point(n, loop, 'each').after);
        return;
      }
      case 'CatchClause':
        return visit(n.body, inside(s, n.param ? bindings(n.param) : []));
      case 'CallExpression': {
        visit(n.callee, s);
        const op =
          n.callee.type === 'MemberExpression' &&
          !n.callee.computed &&
          n.callee.property.type === 'Identifier'
            ? n.callee.property.name
            : undefined;
        for (const arg of n.arguments) visit(arg, s, op ? op + ' callback' : undefined);
        return;
      }
      case 'BreakStatement':
      case 'ContinueStatement':
        put(n.start, '{' + point(n, s, n.type === 'BreakStatement' ? 'break' : 'continue').after);
        put(n.end, '}');
        return;
      case 'SwitchStatement': {
        visit(n.discriminant, s);
        for (const branch of n.cases) list(branch.consequent, inside(s));
        return;
      }
      case 'Property':
        visit(n.value, s, n.key.type === 'Identifier' ? n.key.name : undefined);
        return;
      case 'ClassDeclaration':
      case 'ClassExpression':
      case 'StaticBlock':
        return;
      default:
        // Calls, literals, array methods and nested expressions may contain callbacks.
        for (const value of Object.values(n)) {
          for (const c of Array.isArray(value) ? value : [value]) {
            if (c && typeof c === 'object' && typeof c.type === 'string') visit(c as AnyNode, s);
          }
        }
    }
  }
  visit(tree, { name: file === EXAMPLE ? 'Example' : 'Module', vars: [] });
  let out = '',
    last = 0;
  for (const [at, chunks] of [...edits].sort(([a], [b]) => a - b)) {
    out += source.slice(last, at) + chunks.join('');
    last = at;
  }
  return out + source.slice(last);
}

/** A memory-only module graph. esbuild cannot resolve files on disk or built-ins
 * through this plugin. Only the browser worker runs the resulting program. */
export async function compileTrace(
  example: string,
  files: Files = {},
  focus: string[] = [],
): Promise<TraceBuild> {
  const sources: Files = { ...files, [EXAMPLE]: example };
  const points: TracePoint[] = [];
  const problem = (msg: string) => ({ error: msg });
  const local: Plugin = {
    name: 'exercise',
    setup(api) {
      api.onResolve({ filter: /.*/ }, (args) => {
        if (args.kind === 'entry-point') return { path: EXAMPLE, namespace: 'lesson' };
        if (!/^\.\.?\//.test(args.path))
          return { errors: [{ text: 'Only relative imports from this project can run in Trace.' }] };
        const path = posix.join(posix.dirname(args.importer), args.path);
        if (!Object.hasOwn(sources, path) || typeof sources[path] !== 'string')
          return { errors: [{ text: 'No such project file · ' + path }] };
        return { path, namespace: 'lesson' };
      });
      api.onLoad({ filter: /.*/, namespace: 'lesson' }, (args) => {
        const code = sources[args.path];
        if (args.path !== EXAMPLE && !focus.includes(args.path)) return { contents: code, loader: 'js' };
        try {
          return { contents: instrument(code, args.path, points), loader: 'js' };
        } catch (err) {
          const e = err as Error & { loc?: { line: number; column: number } };
          return {
            errors: [
              {
                text: e.message,
                location: { file: args.path, line: e.loc?.line ?? 1, column: e.loc?.column ?? 0 },
              },
            ],
          };
        }
      });
    },
  };
  try {
    const result = await build({
      entryPoints: [EXAMPLE],
      bundle: true,
      logLevel: 'silent',
      write: false,
      platform: 'browser',
      format: 'esm',
      target: 'es2022',
      plugins: [local],
      legalComments: 'none',
      define: { document: '__bfDocument' },
    });
    const script = result.outputFiles[0].text;
    if (script.length > 1_000_000 || points.length > 10_000) return problem('Try tracing a smaller example.');
    return { script, points };
  } catch (err) {
    const issue = (err as import('esbuild').BuildFailure).errors?.[0];
    if (!issue) return problem('Could not prepare this example.');
    return {
      error: issue.text,
      file: issue.location?.file.replace(/^lesson:/, ''),
      line: issue.location?.line,
    };
  }
}
