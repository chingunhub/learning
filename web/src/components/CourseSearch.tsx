import { CourseLink } from './CourseLink';
import { useEffect, useState } from 'react';
import type { CourseHit, CourseMatches } from '../../../shared/search';
import { stages } from '../../../shared/stages';
import { api } from '../api';
import { useCurriculum } from '../App';
import { onLinkClick } from '../router';
import { Icon } from './Icon';
import { offerReference } from './readingLinks';
import { KindIcon, cleanTitle } from './Sidebar';

type Props = { query: string; stage?: number; inDrill: boolean; close?: () => void };

export function CourseSearch({ query, stage, inDrill, close }: Props) {
  const [more, expand] = useState(false);
  const [results, show] = useState<CourseMatches>();
  const [error, note] = useState('');
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let live = true;
    const timer = setTimeout(() => {
      void api.find(query, stage, more).then(
        (data) => {
          if (live) show(data);
        },
        (e) => {
          if (live) note(e.message);
        },
      );
    }, 70);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [query, stage, more, attempt]);
  if (error)
    return (
      <p role="alert">
        {error}{' '}
        <button
          onClick={() => {
            note('');
            retry(attempt + 1);
          }}
        >
          Retry
        </button>
      </p>
    );
  if (!results) return <p className="empty">Looking up lessons…</p>;
  if (!results.count)
    return (
      <div className="empty">
        No matches. Try the name of a function, a topic or an abbreviation like B2B.
      </div>
    );
  return (
    <>
      <div className="find-note" role="status">
        <strong>
          {results.count} {results.count === 1 ? 'result' : 'results'}
        </strong>
        {inDrill && <span>Lessons open beside your code.</span>}
      </div>
      <Matches hits={results.hits} inDrill={inDrill} close={close} />
      {results.count > results.hits.length && (
        <button className="btn small see-more" onClick={() => expand(true)}>
          Show all {results.count} results
        </button>
      )}
    </>
  );
}

export function Matches({
  hits,
  inDrill,
  close,
  saved = false,
}: {
  hits: CourseHit[];
  inDrill: boolean;
  close?: () => void;
  saved?: boolean;
}) {
  const { find } = useCurriculum();
  return (
    <>
      {hits.map((hit) => {
        const entry = find(hit.key);
        if (!entry) return null;
        const { mod, item } = entry;
        const course = stages.find((s) => s.number === mod.stage);
        const lesson = item.kind === 'lesson';
        const read = lesson && inDrill;
        const kind = lesson
          ? 'Lesson'
          : item.kind === 'bughunt'
            ? 'Bug hunt'
            : 'Drill ' + ((item.step ?? 0) + 1);
        const href = '/learn/' + item.key + (hit.section != null ? '#section-' + hit.section : '');
        const title = cleanTitle(item.title);
        return (
          <div className="search-entry" key={hit.key + '#' + hit.section}>
            <CourseLink
              href={href}
              onClick={(e) => {
                if (
                  read &&
                  e.button === 0 &&
                  !e.ctrlKey &&
                  !e.metaKey &&
                  !e.altKey &&
                  !e.shiftKey &&
                  offerReference(hit)
                )
                  e.preventDefault();
                else onLinkClick(e);
                if (e.defaultPrevented) close?.();
              }}
              title={read ? 'Read beside your code' : 'Open ' + title}
            >
              <KindIcon item={item} />
              <span>
                <small>
                  {course?.name} · {saved ? title : kind}
                </small>
                <b>{saved ? hit.heading : title}</b>
                {!saved && (hit.heading || hit.term) && (
                  <span className="search-context">
                    {hit.term && <code>{hit.term}</code>}
                    {hit.heading && hit.heading !== title && <span>{hit.heading}</span>}
                  </span>
                )}
              </span>
            </CourseLink>
            {read && (
              <CourseLink
                className="icon-btn"
                aria-label={'Open full lesson · ' + title}
                href={href}
                onClick={(e) => {
                  onLinkClick(e);
                  if (e.defaultPrevented) close?.();
                }}
                title="Open as a full page"
              >
                <Icon name="expand" size={15} />
              </CourseLink>
            )}
          </div>
        );
      })}
    </>
  );
}
