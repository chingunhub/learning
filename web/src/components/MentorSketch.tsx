import { useRef } from 'react';
import { changesInSketch, questionSketch, type Sketch } from '../../../shared/sketch';
import { GridViz } from '../viz/GridViz';

export function MentorSketch({ sketch, zoomable = true }: { sketch: Sketch; zoomable?: boolean }) {
  const { frames, vault, width, height } = sketch;
  return (
    <div className="mentor-sketch">
      <GridViz
        zoomable={zoomable}
        spec={{
          rows: frames[0],
          theme: vault ? 'vault' : undefined,
          labels: 'index',
          size: Math.min(29, Math.floor(228 / width), Math.floor(338 / height)),
          steps:
            frames.length > 1
              ? frames.map((rows, i) => ({ rows, caption: changesInSketch(sketch, i) }))
              : undefined,
        }}
      />
    </div>
  );
}

export function StudentMessage({ text }: { text: string }) {
  const picked = questionSketch(text);
  if (!picked) return <p>{text}</p>;
  const { before, sketch, after } = picked;
  return (
    <>
      {before && <p>{before}</p>}
      <details className="mentor-my-board" open={sketch.height <= 10}>
        <summary>
          My {sketch.vault ? 'map' : 'board'} · {sketch.width} × {sketch.height}
        </summary>
        <MentorSketch sketch={sketch} />
      </details>
      {after && <p>{after}</p>}
    </>
  );
}

export function DraftSketch({ text }: { text: string }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const picked = questionSketch(text);
  if (!picked) return null;
  const { before, after, sketch } = picked;
  return (
    <>
      <button className="mentor-check-board" type="button" onClick={() => dlg.current?.showModal()}>
        Preview {sketch.vault ? 'map' : 'board'} · {sketch.width} × {sketch.height}
      </button>
      <dialog
        className="mentor-draft"
        ref={dlg}
        aria-label="Question preview"
        onClick={(e) => {
          if (e.target === dlg.current) dlg.current?.close();
        }}
      >
        <div>
          <header>
            <b>Question preview</b>
            <button type="button" className="btn" onClick={() => dlg.current?.close()}>
              Back to draft
            </button>
          </header>
          {before && <p>{before}</p>}
          <MentorSketch sketch={sketch} zoomable={false} />
          {after && <p>{after}</p>}
        </div>
      </dialog>
    </>
  );
}
