import { CourseLink } from './CourseLink';
import { readSketch } from '../../../shared/sketch';
import { MentorSketch } from './MentorSketch';
import { ReadingTable } from './ReadingTable';
import { Trace } from '../trace/Trace';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Children, useContext, isValidElement, memo, type ReactNode } from 'react';
import { SourceLinks } from './SourceContext';
export { SourceLinks } from './SourceContext';
import { CodeBlock, parseMeta } from './CodeBlock';
import { Checkpoint, Quiz } from './Quiz';
import { Sequence } from '../viz/Sequence';
import { Flow } from '../viz/Flow';
import { Tree } from '../viz/Tree';
import { Pipeline } from '../viz/Pipeline';
import { GridViz } from '../viz/GridViz';
import { BESPOKE } from '../viz/bespoke';
import { offerReference } from './readingLinks';
import { useCurriculum } from '../App';
import { onLinkClick } from '../router';
import { t, type StringKey } from '../i18n';

/** Relaxed object-literal parsing for viz specs (trailing commas, unquoted keys). Content is local & trusted. */
function parseSpec(text: string): unknown {
  // eslint-disable-next-line no-new-func
  return new Function(`return (${text});`)();
}

function VizError({ msg }: { msg: string }) {
  return <div className="callout caution">Diagram error: {msg}</div>;
}

/**
 * ```compare
 * --- Query (graphql)
 * ...
 * --- Response (json)
 * ...
 * ```
 */
function Compare({ source }: { source: string }) {
  const parts = source.split(/^--- /m).filter((p) => p.trim());
  return (
    <div className="compare">
      {parts.map((p, i) => {
        const [head, ...body] = p.split('\n');
        const m = head.match(/^(.*?)\s*(?:\((\w[\w-]*)\))?\s*$/);
        return <CodeBlock key={i} code={body.join('\n')} title={m?.[1]} lang={m?.[2] ?? 'ts'} />;
      })}
    </div>
  );
}

function renderFence(
  lang: string,
  meta: string | undefined,
  text: string,
  authored: boolean,
  mentor: boolean,
): ReactNode {
  try {
    // Model output, transcripts and learner text must never enter the authored lesson DSL.
    if (!authored && mentor && lang === 'board') {
      const sketch = readSketch(text, meta?.trim());
      if (sketch) return <MentorSketch sketch={sketch} />;
    }
    switch (authored ? lang : '') {
      case 'checkpoint':
        return <Checkpoint source={text} />;
      case 'quiz':
        return <Quiz source={text} />;
      case 'compare':
        return <Compare source={text} />;
      case 'viz-sequence':
        return <Sequence spec={parseSpec(text) as never} />;
      case 'viz-flow':
        return <Flow spec={parseSpec(text) as never} />;
      case 'viz-tree':
        return <Tree spec={parseSpec(text) as never} />;
      case 'viz-pipeline':
        return <Pipeline spec={parseSpec(text) as never} />;
      case 'viz-grid':
        return <GridViz spec={parseSpec(text) as never} />;
      case 'viz': {
        const name = (meta ?? '').trim().split(/\s+/)[0];
        const C = BESPOKE[name];
        if (!C) return <VizError msg={`unknown viz "${name}"`} />;
        return <C spec={text.trim() ? parseSpec(text) : {}} />;
      }
    }
  } catch (e) {
    return <VizError msg={(e as Error).message} />;
  }
  const { title, hl } = parseMeta(meta);
  // Other than the plain board above, only the example runner is available. No
  // model-generated text ever goes through parseSpec or another lesson DSL.
  const trace =
    (authored || (mentor && text.length <= 8192)) &&
    /^(?:js|javascript)$/.test(lang) &&
    meta?.split(/\s+/).includes('trace');
  return (
    <CodeBlock
      code={text}
      lang={lang || 'text'}
      title={title}
      highlight={hl}
      toolbar={trace ? <Trace source={text} proposal={mentor} /> : undefined}
    />
  );
}

function textOf(node: ReactNode): string {
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (isValidElement(node)) return textOf((node.props as { children?: ReactNode }).children);
  return '';
}

function SourceCode({ children }: { children?: ReactNode }) {
  const links = useContext(SourceLinks);
  const label = textOf(children);
  const candidate = links?.find(label);
  const content =
    typeof children === 'string' && children.length > 15
      ? children.split(/(?<=[(.,])(?=\S)/).map((part, index) => (
          <span key={index}>
            {index > 0 && <wbr />}
            {part}
          </span>
        ))
      : children;
  if (!links || !candidate) return <code>{content}</code>;
  const where = candidate.file + (candidate.line ? ' · line ' + candidate.line : '');
  return (
    <button
      className="source-link"
      type="button"
      title={'Open ' + where}
      aria-label={'Open ' + label + ' in editor'}
      onClick={() => links.go(candidate)}
    >
      <code>{content}</code>
    </button>
  );
}

function LessonLink({ href, children }: { href: string; children: ReactNode }) {
  const { find } = useCurriculum();
  const hit = /^\/learn\/(m\d\d\/l\d+-[\w-]+)(?:#section-(\d{1,3}))?$/.exec(href);
  if (!hit || find(hit[1])?.item.kind !== 'lesson') return <>{children}</>;
  return (
    <CourseLink
      href={href}
      onClick={(e) => {
        if (e.button !== 0 || e.shiftKey || e.metaKey || e.ctrlKey || e.altKey) return;
        const inside = offerReference({ key: hit[1], section: Number(hit[2]) || 0 });
        if (inside) e.preventDefault();
        else onLinkClick(e);
        window.dispatchEvent(new Event('blockfall:follow'));
      }}
    >
      {children}
    </CourseLink>
  );
}

const components = (authored: boolean, mentor = false): Components => ({
  code: SourceCode,
  ...(authored
    ? {
        table: ReadingTable,
        td: ({ children }: { children?: ReactNode }) => (
          <td>
            <div>{children}</div>
          </td>
        ),
      }
    : {}),
  pre({ node }) {
    const code = node?.children?.[0] as
      | {
          type: string;
          tagName?: string;
          properties?: { className?: string[] };
          data?: { meta?: string };
          children?: { value?: string }[];
        }
      | undefined;
    if (!code || code.tagName !== 'code') return <pre>{textOf(node as never)}</pre>;
    const lang = (code.properties?.className?.[0] ?? '').replace('language-', '');
    const text = (code.children ?? []).map((c) => c.value ?? '').join('');
    return <>{renderFence(lang, code.data?.meta, text, authored, mentor)}</>;
  },
  blockquote({ children }) {
    const arr = Children.toArray(children).filter((c) => !(typeof c === 'string' && !c.trim()));
    const first = textOf(arr[0]);
    const m = first.match(/^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION|BRIDGE)\](?:\s*(.*))?/);
    if (m) {
      const kind = m[1];
      // Remove the marker from the first paragraph.
      const firstEl = arr[0];
      let rest: ReactNode[] = arr.slice(1);
      let title: ReactNode = t(`callout.${kind}` as StringKey);
      if (isValidElement(firstEl)) {
        const kids = Children.toArray((firstEl.props as { children?: ReactNode }).children);
        const head = typeof kids[0] === 'string' ? (kids[0] as string).replace(/^\s*\[!\w+\][ \t]*/, '') : '';
        // A custom title runs to the end of the marker's line, and it can hold inline code.
        const nodes: ReactNode[] = [head, ...kids.slice(1)];
        const end = nodes.findIndex((k) => typeof k === 'string' && k.includes('\n'));
        const custom = nodes.slice(0, end === -1 ? nodes.length : end);
        const remainder = end === -1 ? [] : nodes.slice(end + 1);
        if (end !== -1) {
          const [line, ...after] = (nodes[end] as string).split('\n');
          custom.push(line.trimEnd());
          remainder.unshift(after.join('\n'));
        }
        const blank = (k: ReactNode) => typeof k === 'string' && !k.trim();
        if (!custom.every(blank)) title = custom;
        if (!remainder.every(blank)) rest = [<p key="first">{remainder}</p>, ...rest];
      }
      return (
        <div className={'callout ' + kind.toLowerCase()}>
          <div className="callout-title">{title}</div>
          {rest}
        </div>
      );
    }
    return <blockquote>{children}</blockquote>;
  },
  a({ href, children }) {
    const internal = !!href && /^\/(?!\/)/.test(href);
    if (internal && !authored && mentor) return <LessonLink href={href!}>{children}</LessonLink>;
    if (internal && !authored) return <>{children}</>;
    if (internal)
      return (
        <CourseLink href={href!} rel="noreferrer">
          {children}
        </CourseLink>
      );
    return (
      <a href={href} target="_blank" rel="noreferrer">
        {children}
      </a>
    );
  },
});

const plainComponents = components(false);
const mentorComponents = components(false, true);
const lessonComponents = components(true);

/** Safe by default. Only checked-in curriculum content may opt into interactive lesson fences. */
export const Markdown = memo(function Markdown({
  text,
  authored = false,
  mentor = false,
}: {
  text: string;
  authored?: boolean;
  mentor?: boolean;
}) {
  return (
    <div className="prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={authored ? lessonComponents : mentor ? mentorComponents : plainComponents}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
});
