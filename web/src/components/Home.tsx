import { partColor, useCurriculum } from '../App';
import { t } from '../i18n';
import { onLinkClick } from '../router';
import { isDone } from './Sidebar';
import { GridViz } from '../viz/GridViz';
import { ReviewWarmup } from './ReviewWarmup';

const ROADMAP = [
  ['1', 'The grid, and drawing it on a canvas'],
  ['2', 'Pieces as data, and drawing one'],
  ['3', 'The game loop and gravity'],
  ['4', 'Movement and collision'],
  ['5', 'Locking and clearing rows'],
  ['6', 'Rotation'],
  ['7', 'Wall and floor kicks'],
  ['8', 'Kick tables by piece and by turn, and the twists they allow'],
  ['9', 'The bag and the queue'],
  ['10', 'Hold'],
  ['11', 'The ghost and the hard drop'],
  ['12', 'Lock delay'],
  ['13', 'Holding a key down'],
  ['14', 'Scoring'],
  ['15', 'Spins'],
  ['16', 'Levels and speed'],
  ['17', 'Game states, and the finished game'],
  ['18', 'Extra: handling settings (DAS, ARR, instant)'],
  ['19', 'Extra: a half turn'],
  ['20', 'Extra: a flash when rows clear'],
  ['21', 'Extra: back-to-back and the perfect clear'],
  ['22', 'Extra: a pause between pieces, and keys that wait'],
  ['23', 'Extra: a best score that survives a reload'],
  ['24', 'Juice: the game says what happened (and mini spins)'],
  ['25', 'Juice: call-outs and pieces that float and fade'],
  ['26', 'Juice: a combo counter, and a chain meter that shatters'],
  ['27', 'Juice: a little sound'],
];

export function Home() {
  const { data } = useCurriculum();
  if (!data) return null;
  const all = data.modules.flatMap((m) => m.items);
  const nextItem = all.find((i) => !isDone(i) && !i.locked);
  const started = all.some(isDone);
  const resume = data.lastVisited && all.find((i) => i.key === data.lastVisited);
  const written = new Set(data.modules.flatMap((m) => m.items.filter((i) => i.kind === 'lesson')).map((_, i) => String(i + 1)));

  return (
    <div className="home">
      <section className="hero">
        <h1>
          Build a falling-block game, <span style={{ color: 'var(--forge)' }}>one small step at a time.</span>
        </h1>
        <p>
          Each step is a short lesson and then a drill, while the idea is still fresh. You write the game yourself, on
          a real canvas, and a live preview beside the editor shows what your code does as you type.
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {nextItem && (
            <a className="btn primary" href={`/learn/${nextItem.key}`} onClick={onLinkClick}>
              {t(started ? 'home.continue' : 'home.start', { title: nextItem.title })}
            </a>
          )}
          {resume && resume.key !== nextItem?.key && (
            <a className="btn" href={`/learn/${resume.key}`} onClick={onLinkClick}>
              {t('home.back', { title: resume.title })}
            </a>
          )}
        </div>
      </section>

      <ReviewWarmup />

      <h2 className="section-title">What you'll build</h2>
      <p className="section-sub">
        Seven pieces, a well ten cells wide, and everything that makes the genre feel good: kicks, spins, hold, a
        shuffled bag, lock delay and a ghost piece.
      </p>
      <div className="home-build">
        <GridViz
          spec={{
            size: 20,
            rows: [
              '..........',
              '....TTT...',
              '.....T....',
              '..........',
              '..........',
              '..........',
              '.........L',
              'J......LLL',
              'JJJ.SS.OOZ',
              'IIIISS.OOZ',
            ],
          }}
        />
        <ol className="roadmap">
          {ROADMAP.map(([n, title]) => (
            <li key={n} className={written.has(n) ? '' : 'later'}>
              <span className="num">{n}</span>
              {title}
              {!written.has(n) && <span className="soon">not written yet</span>}
            </li>
          ))}
        </ol>
      </div>

      <h2 className="section-title">{t('home.modules')}</h2>
      <div className="module-grid">
        {data.modules.map((m) => {
          const done = m.items.filter(isDone).length;
          const first = m.items.find((i) => !isDone(i)) ?? m.items[0];
          return (
            <a
              key={m.id}
              className="card module-card"
              href={first ? `/learn/${first.key}` : '#'}
              onClick={onLinkClick}
              style={{ '--part-color': partColor(m.part) } as React.CSSProperties}
            >
              <span className="num">
                {String(m.number).padStart(2, '0')} · {m.part}
              </span>
              <h3>{m.title}</h3>
              <p>{m.summary}</p>
              <span className="meter">{t('home.done', { done, total: m.items.length })}</span>
            </a>
          );
        })}
      </div>

      <div className="progress-export">
        <a className="btn" href="/api/progress/export" download>
          {t('progress.export')}
        </a>
        <p className="section-sub">{t('progress.exportNote')}</p>
      </div>
    </div>
  );
}
