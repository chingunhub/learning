// A guard against endless loops in the live preview.
//
// The preview runs the learner's code in the same browser tab as the editor, and it rebuilds as
// they type. A loop that is half written (`while (timer >= interval) {}`) would never end, and the
// tab, editor included, would freeze. So before bundling, every loop in the learner's files gets a
// check added to its body. A loop that is still going after LIMIT_MS is stopped by an error, and
// the preview page shows a message (see previewHtml in services.ts).
//
// Nothing is added on a new line, so line numbers in error messages stay right.
import { parse, type Node } from 'acorn';

const LOOPS = new Set(['WhileStatement', 'DoWhileStatement', 'ForStatement', 'ForInStatement', 'ForOfStatement']);

type Insert = { at: number; text: string; open: boolean; depth: number };
type AnyNode = Node & Record<string, unknown>;

/**
 * Does this code hand control back part-way through, with `await` or `yield`? A loop like
 * `while (true) { await nextFrame(); }` is meant to run for ever and freezes nothing, so it is left alone.
 * Functions inside are not looked into: their awaits are their own.
 */
function pauses(node: AnyNode): boolean {
  if (node.type === 'AwaitExpression' || node.type === 'YieldExpression') return true;
  if (node.type === 'ForOfStatement' && node.await) return true;
  if (/Function/.test(node.type)) return false;
  for (const key of Object.keys(node)) {
    if (key === 'loc') continue;
    const value = node[key];
    for (const child of Array.isArray(value) ? value : [value]) {
      if (child && typeof child === 'object' && typeof (child as AnyNode).type === 'string' && pauses(child as AnyNode)) return true;
    }
  }
  return false;
}

/** The source with a guard in every loop. Code that does not parse is returned as it is, for esbuild to report. */
export function guardLoops(source: string, file: string): string {
  let tree: Node;
  try {
    tree = parse(source, { ecmaVersion: 'latest', sourceType: 'module', locations: true });
  } catch {
    return source;
  }
  const inserts: Insert[] = [];
  let count = 0;

  const visit = (node: AnyNode, depth: number, labelled: AnyNode | null) => {
    if (LOOPS.has(node.type) && !node.await && !pauses(node.body as AnyNode)) {
      const name = `__bfLoop${count++}`;
      // The whole statement, with any labels in front of it, goes inside a block of its own.
      const outer = labelled ?? node;
      const line = node.loc!.start.line;
      inserts.push({ at: outer.start, text: `{ const ${name} = __bfLoopStart(); `, open: true, depth });
      inserts.push({ at: outer.end, text: ' }', open: false, depth });
      const body = node.body as AnyNode;
      const check = `__bfLoopCheck(${name}, ${JSON.stringify(file)}, ${line});`;
      if (body.type === 'BlockStatement') {
        inserts.push({ at: body.start + 1, text: ` ${check}`, open: true, depth: depth + 0.5 });
      } else {
        inserts.push({ at: body.start, text: `{ ${check} `, open: true, depth: depth + 0.5 });
        inserts.push({ at: body.end, text: ' }', open: false, depth: depth + 0.5 });
      }
    }
    for (const key of Object.keys(node)) {
      if (key === 'loc') continue;
      const value = node[key];
      const children = Array.isArray(value) ? value : [value];
      for (const child of children) {
        if (child && typeof child === 'object' && typeof (child as AnyNode).type === 'string') {
          const c = child as AnyNode;
          // A label belongs to the statement after it: `outer: for (…)` must stay together.
          const carry = node.type === 'LabeledStatement' ? (labelled ?? node) : null;
          visit(c, depth + 1, carry);
        }
      }
    }
  };
  visit(tree as AnyNode, 0, null);
  if (!inserts.length) return source;

  // Where two insertions meet at one place, outer openings come first and outer closings come last.
  inserts.sort((a, b) => {
    if (a.at !== b.at) return a.at - b.at;
    if (a.open !== b.open) return a.open ? 1 : -1; // closings of what came before, then openings
    return a.open ? a.depth - b.depth : b.depth - a.depth;
  });
  let out = '';
  let last = 0;
  for (const insert of inserts) {
    out += source.slice(last, insert.at) + insert.text;
    last = insert.at;
  }
  return out + source.slice(last);
}

/** How long one loop may run before the preview stops it. A frame of a game takes a few milliseconds. */
export const LOOP_LIMIT_MS = 1000;

/** The two functions the guarded code calls. They go in the preview page, before the bundle. */
export const LOOP_GUARD_RUNTIME = `
  let __bfStopped = null;
  let __bfTurns = 0;
  globalThis.__bfLoopStart = () => performance.now();
  globalThis.__bfLoopCheck = (start, file, line) => {
    // Once one loop has been stopped, every loop stops at once: a game loop calls the same code
    // again on the next frame, and waiting a second each time would be a freeze of its own.
    if (__bfStopped) throw new Error(__bfStopped);
    if ((++__bfTurns & 255) !== 0) return;
    if (performance.now() - start < ${LOOP_LIMIT_MS}) return;
    __bfStopped = 'The loop at line ' + line + ' of ' + file + ' ran for a whole second without finishing, so the preview stopped it. ' +
      'Does anything inside the loop change what its condition checks? The preview starts again when you edit the code.';
    showError(__bfStopped);
    throw new Error(__bfStopped);
  };
`;
