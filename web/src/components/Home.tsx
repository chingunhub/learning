import { CourseLink } from './CourseLink';
import { CourseMap } from './CourseMap';
import { DemoPlayer } from './DemoPlayer';
import { LearningRuns } from './LearningRuns';
import { BuildPlayer } from './BuildPlayer';
import { useState } from 'react';
import { useCurriculum } from '../App';
import type { ModuleSummary } from '../api';
import { CourseArt, CourseIcon } from '../art/CourseArt';
import { Icon } from './Icon';
import { isDone, librarySelection } from './moduleProgress';
import { ReviewWarmup } from './ReviewWarmup';
import { cleanTitle, KindIcon, Ring } from './Sidebar';

function Chapter({ mod, index, initial }: { mod: ModuleSummary; index: number; initial: boolean }) {
  const [open, setOpen] = useState(initial);
  const done = mod.items.filter(isDone).length;
  const lessons = mod.items.filter((i) => i.kind === 'lesson');
  return (
    <section className="chapter">
      <button className="chapter-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="mod-num">{String(index + 1).padStart(2, '0')}</span>
        <strong>{mod.title}</strong>
        <div className="spacer" />
        <span className="chapter-length">
          {lessons.length} {lessons.length === 1 ? 'lesson' : 'lessons'}
        </span>
        <Ring value={done / mod.items.length} />
        <Icon name={open ? 'down' : 'next'} size={15} />
      </button>
      {open && (
        <div className="chapter-detail">
          <p>{mod.summary}</p>
          <div className="chapter-list">
            {mod.items.map((item) => (
              <CourseLink
                href={'/learn/' + item.key}
                key={item.key}
                title={
                  item.kind === 'lesson' ? 'Read lesson' : item.locked ? 'See prerequisite' : 'Open editor'
                }
              >
                <KindIcon item={item} />
                <span>{cleanTitle(item.title)}</span>
                <small>{item.kind === 'lesson' ? item.minutes + ' min' : 'Drill'}</small>
              </CourseLink>
            ))}
          </div>
          {mod.hunt && (
            <CourseLink
              className="hunt-entry"
              href={'/learn/' + mod.hunt.key}
              title={
                mod.hunt.locked
                  ? 'Finish this chapter’s last drill to unlock this optional case.'
                  : mod.hunt.summary
              }
            >
              <Icon name="bug" size={17} />
              <strong>Bug hunt</strong>
              <span>{mod.hunt.title}</span>
              <small>
                {mod.hunt.status === 'passed'
                  ? 'Solved'
                  : mod.hunt.status === 'started'
                    ? 'Resume'
                    : mod.hunt.locked
                      ? 'After this chapter'
                      : 'Optional'}
              </small>
              <Icon
                size={14}
                name={mod.hunt.locked ? 'lock' : mod.hunt.status === 'passed' ? 'check' : 'next'}
              />
            </CourseLink>
          )}
        </div>
      )}
    </section>
  );
}

export function Home({ selected }: { selected?: number }) {
  const { data, find } = useCurriculum();
  const [playing, play] = useState(false);
  const [runs, showRuns] = useState(false);
  const [demo, showDemo] = useState(false);
  const [map, showMap] = useState(false);
  if (!data) return null;
  const last = data.lastVisited ? find(data.lastVisited) : null;
  const selection = librarySelection(data.modules, last, selected);
  if (!selection) return <div className="empty">No courses found.</div>;
  const { courses, course, target, action, extra } = selection;
  const { stage, done, total } = course;
  const main = courses.filter(({ stage }) => !stage.bonus);
  const coursePosition = stage.bonus ? 'Optional bonus' : 'Course ' + stage.number + ' of ' + main.length;
  const modules = data.modules.filter((m) => m.stage === stage.number);
  const all = modules.flatMap((m) => m.items);
  const earned = all.filter((item) => item.kind !== 'lesson' && item.status === 'passed');
  const count = all.filter((i) => i.kind === 'lesson').length;
  const current = data.learningRun;
  const mainRun = !current || current.id === 'main';
  return (
    <div className="home">
      <header className="library-title">
        <h1>Course library</h1>
        <div className="spacer" />
        {extra && (
          <CourseLink href={'/learn/' + extra.key} title={extra.title} className="last-open">
            <Icon name="refresh" size={15} />
            <span>Last opened · {cleanTitle(extra.title)}</span>
          </CourseLink>
        )}
        <button
          className="btn desktop-map"
          aria-label="Course map"
          aria-haspopup="dialog"
          onClick={() => showMap(true)}
        >
          <Icon name="map" size={16} /> Course map
        </button>
        <button
          className="btn run-shortcut"
          onClick={() => showRuns(true)}
          aria-label={(mainRun ? 'Start fresh' : current.name) + ' · Learning runs'}
          title="Start fresh or switch runs. Your existing work stays here."
        >
          <Icon name="book" size={16} />
          <span>{mainRun ? 'Start fresh' : current.name}</span>
          <Icon name="down" size={14} />
        </button>
        {runs && <LearningRuns dismiss={() => showRuns(false)} />}
      </header>
      <div className="library">
        <button
          className="compact-course"
          title="Course map"
          aria-label={coursePosition + ' ' + stage.name + ' · Course map'}
          aria-haspopup="dialog"
          onClick={() => showMap(true)}
        >
          <span className="course-icon">
            <CourseIcon number={stage.number} />
          </span>
          <span>
            <small>
              {coursePosition}
            </small>
            <strong>{stage.name}</strong>
          </span>
          <Icon name="down" size={17} />
        </button>
        {map && <CourseMap initial={stage.number} close={() => showMap(false)} />}
        <nav className="course-list" aria-label="Choose a course">
          {courses.map((entry) => {
            const id = entry.stage.number;
            const current = stage.number === id;
            const link = (
              <CourseLink
                href={'/course/' + id}
                key={id}
                className="course-link"
                aria-current={current ? 'page' : undefined}
              >
                <span className="course-icon">
                  <CourseIcon number={id} />
                </span>
                <span className="course-text">
                  <strong>{entry.stage.name}</strong>
                  <small>
                    {entry.done === entry.total
                      ? 'Completed'
                      : entry.done
                        ? `${entry.done} of ${entry.total} complete`
                        : `${data.modules.filter((m) => m.stage === id).reduce((n, m) => n + m.items.filter((i) => i.kind !== 'lesson').length, 0)} drills`}
                  </small>
                </span>
                {current && <Icon name="next" size={16} />}
              </CourseLink>
            );
            return entry.stage.bonus ? (
              <div className="bonus-course" key={id}>
                <span>Optional bonus</span>
                {link}
              </div>
            ) : link;
          })}
        </nav>
        <div className="library-main" key={stage.number}>
          <section className="course-cover">
            <CourseArt stage={stage.number} />
            <div className="cover-content">
              <span className="eyebrow">
                {stage.bonus ? 'Bonus project' : 'JavaScript'} <i /> {count} lessons <i /> {total - count} drills
              </span>
              <h2>{stage.name}</h2>
              <p>{stage.description}</p>
              <div className="cover-actions">
                <CourseLink
                  href={'/learn/' + target.key}
                  className="btn"
                  title={target.title}
                  aria-label={action + ' · ' + stage.name}
                >
                  {action}
                  <Icon name="right" />
                </CourseLink>
                <button
                  className="try-demo"
                  aria-haspopup="dialog"
                  onClick={() => showDemo(true)}
                  title="Play a course example without changing your progress"
                >
                  <Icon name="play" size={15} />
                  Try a demo
                </button>
              </div>
            </div>
          </section>
          {demo && <DemoPlayer stage={stage} close={() => showDemo(false)} />}
          {earned.length > 0 && (
            <div className="earned-build">
              <Icon name="monitor" size={19} />
              <div>
                <strong>My builds</strong>
                <small>Latest · {cleanTitle(earned.at(-1)!.title)}</small>
              </div>
              <button className="btn small" onClick={() => play(true)}>
                <Icon name="play" size={14} /> Play &amp; save
              </button>
            </div>
          )}
          {playing && earned.length > 0 && <BuildPlayer builds={earned} close={() => play(false)} />}
          <ReviewWarmup />
          <div className="outline-title">
            <h2>Course outline</h2>
            <span>
              {done} of {total} complete
            </span>
          </div>
          <div className="chapters">
            {modules.map((mod, i) => (
              <Chapter
                key={mod.id}
                mod={mod}
                index={i}
                initial={
                  target.key.startsWith(mod.id + '/') ||
                  (last?.item.kind === 'bughunt' && last.mod.id === mod.id)
                }
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
