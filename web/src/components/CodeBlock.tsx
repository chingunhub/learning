import { useState } from 'react';
import { Icon } from './Icon';
import { Highlight, type PrismTheme } from 'prism-react-renderer';
import { ink } from './codeInk';
import { useIsDark } from './useIsDark';

function theme(c: typeof ink.day): PrismTheme {
  return {
    plain: { color: c.text, backgroundColor: 'transparent' },
    styles: [
      { types: ['comment', 'prolog', 'cdata'], style: { color: c.comment } },
      { types: ['doctype', 'punctuation', 'operator', 'entity'], style: { color: c.operator } },
      { types: ['keyword', 'important', 'atrule'], style: { color: c.keyword } },
      { types: ['function', 'method', 'function-variable'], style: { color: c.function } },
      { types: ['class-name', 'constant', 'symbol', 'attr-name'], style: { color: c.constant } },
      { types: ['boolean', 'number', 'tag'], style: { color: c.number } },
      {
        types: ['selector', 'string', 'char', 'builtin', 'inserted', 'regex', 'attr-value', 'url'],
        style: { color: c.string },
      },
      { types: ['deleted', 'invalid'], style: { color: c.error } },
      { types: ['bold'], style: { fontWeight: 'bold' } },
      { types: ['italic'], style: { fontStyle: 'italic' } },
    ],
  };
}
const day = theme(ink.day);
const night = theme(ink.night);

const LANG_ALIAS: Record<string, string> = {
  ts: 'tsx',
  typescript: 'tsx',
  js: 'jsx',
  javascript: 'jsx',
  gql: 'graphql',
  sh: 'bash',
  shell: 'bash',
  text: 'markup',
};

/** Parses `title="x.ts" {2,4-6}` style meta strings. */
export function parseMeta(meta: string | undefined) {
  const title = meta?.match(/title="([^"]+)"/)?.[1];
  const hl = new Set<number>();
  const range = meta?.replace(/title="[^"]*"/, '').match(/\{([\d,\s-]+)\}/)?.[1];
  if (range) {
    for (const part of range.split(',')) {
      const [a, b] = part.trim().split('-').map(Number);
      for (let i = a; i <= Math.min(5000, b || a); i++) hl.add(i);
    }
  }
  return { title, hl };
}

export function CodeBlock({
  code,
  lang = 'tsx',
  title,
  highlight,
  showLang = true,
  toolbar,
  gutter,
}: {
  code: string;
  lang?: string;
  title?: string;
  highlight?: Set<number>;
  showLang?: boolean;
  toolbar?: React.ReactNode;
  gutter?: (line: number) => React.ReactNode;
}) {
  const dark = useIsDark();
  const [copy, setCopy] = useState<'Copy' | 'Copied' | 'Select to copy'>('Copy');
  const [wrap, setWrap] = useState(lang !== 'text');
  const language = LANG_ALIAS[lang] ?? lang;
  return (
    <div className="codeblock" data-wrap={gutter ? undefined : wrap}>
      {(title || showLang) && (
        <div className="codeblock-head">
          {title && <span className="snippet-title">{title}</span>}
          {toolbar}
          {showLang && <span className="lang">{lang}</span>}
          <button
            type="button"
            className="snippet-copy toggle-wrap"
            title={wrap ? 'Keep each line on one row' : 'Wrap long lines'}
            aria-pressed={wrap}
            aria-label="Wrap example lines"
            onClick={() => setWrap(!wrap)}
          >
            <Icon name="wrap" size={15} />
          </button>
          <button
            type="button"
            className="snippet-copy"
            title={copy}
            aria-label={copy + ' code'}
            onClick={async (e) => {
              try {
                await e.currentTarget.ownerDocument.defaultView!.navigator.clipboard.writeText(
                  code.trimEnd(),
                );
                setCopy('Copied');
              } catch {
                setCopy('Select to copy');
              }
              setTimeout(() => setCopy('Copy'), 2100);
            }}
          >
            <Icon name={copy === 'Copied' ? 'check' : 'copy'} size={14} />
            <span aria-live="polite">{copy === 'Copy' ? '' : copy}</span>
          </button>
        </div>
      )}
      <Highlight code={code.replace(/\n$/, '')} language={language} theme={dark ? night : day}>
        {({ className, style, tokens, getLineProps, getTokenProps }) => (
          <pre className={className} style={style} tabIndex={!wrap || gutter ? 0 : undefined}>
            {tokens.map((line, i) => {
              const props = getLineProps({ line });
              return (
                <span
                  key={i}
                  {...props}
                  className={props.className + ' line' + (highlight?.has(i + 1) ? ' hl' : '')}
                  style={{ display: 'block' }}
                >
                  {gutter?.(i + 1)}
                  {line.map((token, k) => (
                    <span key={k} {...getTokenProps({ token })} />
                  ))}
                  {line.length === 1 && line[0].empty ? '\n' : ''}
                </span>
              );
            })}
          </pre>
        )}
      </Highlight>
    </div>
  );
}
