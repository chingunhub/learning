import { CourseLink } from './CourseLink';
import { useEffect, useRef, useState } from 'react';
import type { Stage } from '../../../shared/stages';
import { tours, type Tour } from '../../../shared/tours';
import { api } from '../api';
import { useProtectWork } from '../unloadGuard';
import { Icon } from './Icon';

/** One minified, playable sample per selection. No file or progress requests. */
function Sample({ tour, close }: { tour: Tour; close: () => void }) {
  const [url, setUrl] = useState('');
  useProtectWork(!!url, 'The current demo will end.');
  const [error, note] = useState('');
  const pending = useRef<ReturnType<typeof api.demo> | null>(null);
  useEffect(() => {
    let current = true;
    pending.current ??= api.demo(tour.key);
    pending.current.then(
      (info) => {
        if (current) setUrl(info.url);
      },
      (e) => {
        if (current) note(e.message);
      },
    );
    return () => {
      current = false;
    };
  }, [tour.key]);

  if (error)
    return (
      <div className="demo-wait" role="alert">
        {error}
      </div>
    );
  if (!url)
    return (
      <div className="demo-wait" role="status">
        Preparing {tour.title}…
      </div>
    );
  return (
    <iframe
      src={tour.station ? url + '#' + tour.station : url}
      title={tour.title}
      onLoad={(e) => {
        const frame = e.currentTarget;
        // A focused game has its own document. Let it handle Escape first.
        frame.contentWindow?.addEventListener('keydown', (event) => {
          if (event.key === 'Escape' && !event.defaultPrevented) close();
        });
        frame.focus();
      }}
    />
  );
}

export function DemoPlayer({ stage, close }: { stage: Stage; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [pick, choose] = useState(0);
  const [version, restart] = useState(0);
  const [wide, expand] = useState(false);
  const options = tours[stage.number];
  const tour = options[pick];
  useEffect(() => {
    const host = ref.current!;
    host.showModal();
    return () => host.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={stage.name + ' demos'}
      className={'build-player demo-player' + (wide ? ' full' : '')}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <header>
        <strong>{stage.name}</strong>
        <div className="demo-tabs" role="group" aria-label="Course demos">
          {options.map((entry, i) => (
            <button key={entry.title} aria-pressed={pick === i} onClick={() => choose(i)}>
              {entry.title}
            </button>
          ))}
        </div>
        <select
          aria-label="Choose a course demo"
          value={pick}
          onChange={(e) => choose(Number(e.target.value))}
        >
          {options.map((entry, i) => (
            <option value={i} key={entry.key}>
              {entry.title}
            </option>
          ))}
        </select>
        <div className="spacer" />
        <button
          className="icon-btn"
          title="Restart demo"
          aria-label="Restart demo"
          onClick={() => restart((n) => n + 1)}
        >
          <Icon name="refresh" />
        </button>
        <button
          className="icon-btn demo-expand"
          title={wide ? 'Show guide' : 'Expand game'}
          aria-label={wide ? 'Show guide' : 'Expand game'}
          onClick={() => expand(!wide)}
        >
          <Icon name={wide ? 'shrink' : 'expand'} />
        </button>
        <button className="icon-btn" title="Close demo" aria-label="Close demo" onClick={close}>
          <Icon name="close" />
        </button>
      </header>
      <Sample key={tour.title + version} tour={tour} close={close} />
      <footer>
        <p>{tour.tip}</p>
        <CourseLink className="btn small" href={'/learn/' + tour.lesson}>
          <Icon name="book" size={15} />
          Explore this lesson
        </CourseLink>
      </footer>
    </dialog>
  );
}
