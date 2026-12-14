import { ink } from './codeInk';
import { javascript } from '@codemirror/lang-javascript';
import {
  delimitedIndent,
  HighlightStyle,
  syntaxHighlighting,
  indentNodeProp,
  indentUnit,
  LanguageSupport,
  type LRLanguage,
} from '@codemirror/language';
import { acceptCompletion, completionStatus } from '@codemirror/autocomplete';
import { indentLess, indentMore } from '@codemirror/commands';
import { EditorSelection, Prec, StateEffect, StateField, type Extension } from '@codemirror/state';
import { Decoration, keymap, EditorView } from '@codemirror/view';
import { tags } from '@lezer/highlight';

export const markErrorLine = StateEffect.define<number | undefined>();
export const previewMarker = StateField.define({
  create: () => Decoration.none,
  update(value, tr) {
    if (tr.docChanged) return Decoration.none;
    for (const effect of tr.effects) {
      if (!effect.is(markErrorLine)) continue;
      const line = effect.value;
      if (!line || line < 1 || line > tr.state.doc.lines) return Decoration.none;
      const place = tr.state.doc.line(line);
      return Decoration.set([Decoration.line({ class: 'cm-preview-error' }).range(place.from)]);
    }
    return value;
  },
  provide: (field) => EditorView.decorations.from(field),
});

function palette(colors: typeof ink.day) {
  return syntaxHighlighting(
    HighlightStyle.define([
      { tag: tags.comment, color: colors.comment },
      { tag: [tags.keyword, tags.modifier, tags.controlKeyword], color: colors.keyword },
      { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: colors.function },
      { tag: [tags.variableName, tags.propertyName], color: colors.text },
      { tag: [tags.typeName, tags.className, tags.constant(tags.variableName)], color: colors.constant },
      { tag: [tags.string, tags.regexp], color: colors.string },
      { tag: [tags.number, tags.bool, tags.null, tags.atom], color: colors.number },
      { tag: [tags.operator, tags.punctuation], color: colors.operator },
      { tag: tags.invalid, color: colors.error, textDecoration: 'underline wavy' },
    ]),
  );
}
const day = palette(ink.day),
  night = palette(ink.night);

export function sourceNavigation(visit: (text: string) => boolean) {
  return Prec.highest(
    EditorView.domEventHandlers({
      mousedown(event, view) {
        if (!(event.metaKey || event.ctrlKey) || event.button !== 0 || event.altKey || event.shiftKey)
          return false;
        const pos = view.posAtCoords({ x: event.clientX, y: event.clientY });
        if (pos === null) return false;
        const line = view.state.doc.lineAt(pos);
        const at = pos - line.from;
        const path = [...line.text.matchAll(/['"](\.\.?\/[^'"]+)['"]/g)].find(
          (m) => m.index! <= at && at < m.index! + m[0].length,
        );
        const name = view.state.wordAt(pos);
        if (!visit(path?.[1] ?? (name ? view.state.sliceDoc(name.from, name.to) : ''))) return false;
        event.preventDefault();
        return true;
      },
    }),
  );
}

const INDENT = '  ';

/**
 * Keep a new argument aligned one level in from the function call, even
 * when the first argument is far over to the right.
 */
let tsSupport: LanguageSupport | null = null;
function typescriptSupport() {
  if (tsSupport) return tsSupport;
  const base = javascript({ typescript: true, jsx: true });
  const lang = (base.language as LRLanguage).configure({
    props: [
      indentNodeProp.add({
        'ArgList ParamList': delimitedIndent({ closing: ')', align: false }),
        ArrayExpression: delimitedIndent({ closing: ']', align: false }),
        'ObjectExpression ObjectPattern ObjectType': delimitedIndent({ closing: '}', align: false }),
        'TypeArgList TypeParamList': delimitedIndent({ closing: '>', align: false }),
      }),
    ],
  });
  return (tsSupport = new LanguageSupport(lang, base.support));
}

/** Tab with nothing selected: spaces up to the next 2-column stop, at the cursor (like VS Code). */
function insertSoftTab(view: EditorView) {
  const { state } = view;
  if (state.selection.ranges.some((r) => !r.empty)) return indentMore(view);
  view.dispatch(
    state.changeByRange((range) => {
      const line = state.doc.lineAt(range.head);
      const col = range.head - line.from;
      const spaces = ' '.repeat(INDENT.length - (col % INDENT.length));
      return {
        changes: { from: range.head, insert: spaces },
        range: EditorSelection.cursor(range.head + spaces.length),
      };
    }),
    { scrollIntoView: true, userEvent: 'input' },
  );
  return true;
}

const tabKeys = Prec.highest(
  keymap.of([
    {
      key: 'Tab',
      // An open suggestion list wins; otherwise indent (selection) or insert spaces (cursor).
      run: (view) =>
        completionStatus(view.state) === 'active' ? acceptCompletion(view) : insertSoftTab(view),
      shift: indentLess,
    },
  ]),
);

export function editorExtensions(path: string, dark: boolean, onFormat?: () => void): Extension[] {
  const exts: Extension[] = [indentUnit.of(INDENT), tabKeys];
  exts.push(dark ? night : day);
  if (/\.(tsx?|jsx?|mjs)$/.test(path)) exts.push(typescriptSupport());
  if (onFormat)
    exts.push(
      Prec.highest(
        keymap.of([
          {
            key: 'Shift-Alt-f',
            preventDefault: true,
            run: () => {
              onFormat();
              return true;
            },
          },
        ]),
      ),
    );
  return exts;
}

// ---------------------------------------------------------------------------------------------
// Prettier (loaded on first use: the parsers are a few MB and most page views never need them).

const PARSERS: [RegExp, string][] = [
  [/\.(tsx?|mts|cts)$/, 'typescript'],
  [/\.(jsx?|mjs|cjs)$/, 'babel'],
  [/\.json$/, 'json'],
  [/\.css$/, 'css'],
  [/\.(graphql|gql)$/, 'graphql'],
];

export function canFormat(path: string) {
  return PARSERS.some(([re]) => re.test(path));
}

// Only load the parser for the current language. All the learner's .js
// drills use Babel. The browser caches these modules between saves.
async function loadPrettier(parser: string) {
  const [prettier, syntax, printer] = await Promise.all([
    import('prettier/standalone'),
    parser === 'typescript'
      ? import('prettier/plugins/typescript')
      : parser === 'graphql'
        ? import('prettier/plugins/graphql')
        : parser === 'css'
          ? import('prettier/plugins/postcss')
          : import('prettier/plugins/babel'),
    parser === 'graphql' || parser === 'css' ? null : import('prettier/plugins/estree'),
  ]);
  return { format: prettier.formatWithCursor, plugins: printer ? [syntax, printer] : [syntax] };
}

export type FormatResult = { ok: true; changed: boolean } | { ok: false; error: string };

/**
 * Prettier-format the editor's document in place, keeping the cursor where it was in the code.
 * Only the changed middle of the document is replaced, so scroll position and undo stay sane.
 */
export async function formatView(view: EditorView, path: string): Promise<FormatResult> {
  const parser = PARSERS.find(([re]) => re.test(path))?.[1];
  if (!parser) return { ok: false, error: 'No formatter for this file type' };
  const before = view.state.doc.toString();
  let out: { formatted: string; cursorOffset: number };
  try {
    const { format, plugins } = await loadPrettier(parser);
    out = await format(before, {
      parser,
      plugins,
      cursorOffset: view.state.selection.main.head,
      singleQuote: true,
      printWidth: 120,
      trailingComma: 'all',
    });
  } catch (e) {
    // Syntax errors: say where, but leave the code alone.
    return { ok: false, error: String((e as Error).message).split('\n')[0] };
  }
  // The document may have changed while Prettier was loading/running; don't clobber new typing.
  if (!view.dom.isConnected || view.state.doc.toString() !== before) return { ok: true, changed: false };
  const after = out.formatted;
  if (after === before) return { ok: true, changed: false };
  let start = 0;
  while (start < before.length && start < after.length && before[start] === after[start]) start++;
  let endB = before.length;
  let endA = after.length;
  while (endB > start && endA > start && before[endB - 1] === after[endA - 1]) {
    endB--;
    endA--;
  }
  view.dispatch({
    changes: { from: start, to: endB, insert: after.slice(start, endA) },
    selection: { anchor: Math.max(0, Math.min(out.cursorOffset, after.length)) },
    userEvent: 'input.format',
  });
  return { ok: true, changed: true };
}
