import { useCurriculum } from '../App';
import { navigate, usePath } from '../router';
import { cleanTitle } from './Sidebar';
import { librarySelection } from './moduleProgress';
import { Icon } from './Icon';
import { requestSearch } from './readingLinks';
import type { MentorItem } from './MentorPanel';

export type MentorDraft = { item: MentorItem; text: string };

/** A detached mentor also navigates its owner tab. Drafts stay in this tab's memory. */
export function MentorLibrary({
  drafts,
  discard,
}: {
  drafts: Record<string, MentorDraft>;
  discard: (scope: string) => void;
}) {
  const { data, find } = useCurriculum();
  const path = usePath();
  const course = /^\/course\/(\d+)$/.exec(path);
  const library = path === '/' || !!course;
  const pending = Object.values(drafts).filter((draft) => draft.text);
  const options =
    library && data
      ? librarySelection(
          data.modules,
          data.lastVisited ? find(data.lastVisited) : null,
          course ? Number(course[1]) : undefined,
        )
      : null;
  const link = (key: string, title: string, label: string) => (
    <button key={key} className="mentor-topic" onClick={() => void navigate('/learn/' + key)}>
      <span>
        <small>{label}</small>
        {cleanTitle(title)}
      </span>
      <Icon name="next" size={15} />
    </button>
  );
  const suggestions = options
    ? [options.target, options.extra].map((item, i) => {
        if (!item || item.locked || pending.some((d) => d.item.key === item.key)) return null;
        return link(
          item.key,
          item.title,
          i ? 'Last opened' : options.action + ' · ' + options.course.stage.name,
        );
      })
    : [];
  return (
    <section className="mentor-library" aria-label="Choose a discussion">
      <p>Which lesson or project would you like help with?</p>
      {pending.map(({ item, text }) => {
        // A recall session might already have ended. Keep its unsent text available
        // without moving it to the main project or starting another review.
        if (item.key.startsWith('recall/') || find(item.key)?.item.locked)
          return (
            <details key={item.scope}>
              <summary>Unsent question · {cleanTitle(item.title)}</summary>
              <textarea readOnly aria-label="Unsent question" value={text} rows={4} />
              <button
                className="btn small"
                onClick={(e) => {
                  if (e.currentTarget.ownerDocument.defaultView?.confirm('Discard this unsent question?'))
                    discard(item.scope);
                }}
              >
                Discard draft
              </button>
            </details>
          );
        return link(item.key, item.title, 'Unsent question');
      })}
      {suggestions}
      {library && (
        <button className="mentor-topic" onClick={() => requestSearch('')}>
          <span>Find another lesson or drill</span>
          <Icon name="search" size={15} />
        </button>
      )}
      <small>
        {pending.length
          ? 'Unsent questions stay in this tab until you reload or close it.'
          : 'In a lesson, select a paragraph and choose Ask mentor. You can edit the question before sending it.'}
      </small>
    </section>
  );
}
