import { useEffect, useRef } from 'react';
import { Icon } from './Icon';

export function DrillMenu({
  trace,
  onDismiss,
  format,
  reset,
  versions,
  wrap,
  toggleWrap,
  ask,
  showAnswers,
  todo,
  size,
  resize,
  lookup,
  findInProject,
}: {
  findInProject: () => void;
  lookup: () => void;
  trace?: () => void;
  versions?: () => void;
  onDismiss: () => void;
  todo: () => void;
  size: number;
  resize: (size: number) => void;
  format?: () => void;
  reset?: () => void;
  wrap: boolean;
  toggleWrap: () => void;
  ask?: () => void;
  showAnswers: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handle = (e: PointerEvent) => {
      if (!(e.target as Element)?.closest('.drill-tools')) onDismiss();
    };
    document.addEventListener('pointerdown', handle);
    return () => document.removeEventListener('pointerdown', handle);
  }, [onDismiss]);
  useEffect(() => {
    ref.current?.querySelector('button')?.focus();
  }, []);
  return (
    <div
      className="drill-menu"
      ref={ref}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          ref.current?.parentElement?.querySelector('button')?.focus();
          onDismiss();
        }
      }}
    >
      <div className="type-size" role="group" aria-label="Editor text size">
        <span>Text size</span>
        <button aria-label="Smaller text" disabled={size <= 12} onClick={() => resize(size - 1)}>
          −
        </button>
        <button aria-label="Default text size" title="Reset text size" onClick={() => resize(14)}>
          {size}px
        </button>
        <button aria-label="Larger text" disabled={size >= 24} onClick={() => resize(size + 1)}>
          +
        </button>
      </div>
      <button
        onClick={() => {
          todo();
          onDismiss();
        }}
      >
        Next edit <kbd>Ctrl .</kbd>
      </button>
      {trace && (
        <button
          onClick={() => {
            trace();
            onDismiss();
          }}
        >
          Trace this line <kbd>Alt Enter</kbd>
        </button>
      )}
      <button
        onClick={() => {
          findInProject();
          onDismiss();
        }}
      >
        Find in project <kbd>Ctrl Shift F</kbd>
      </button>
      <button
        onClick={() => {
          lookup();
          onDismiss();
        }}
      >
        Find in lessons <kbd>Ctrl K</kbd>
      </button>
      <button
        onClick={() => {
          toggleWrap();
          onDismiss();
        }}
        aria-pressed={wrap}
      >
        Wrap long lines {wrap && <Icon name="check" size={15} />}
      </button>
      {format && (
        <button
          onClick={() => {
            format();
            onDismiss();
          }}
        >
          Format file <kbd>Alt Shift F</kbd>
        </button>
      )}
      {ask && (
        <button
          onClick={() => {
            ask();
            onDismiss();
          }}
        >
          Ask about code <Icon name="chat" size={15} />
        </button>
      )}
      <button
        onClick={() => {
          showAnswers();
          onDismiss();
        }}
      >
        Hints &amp; solution <Icon name="book" size={15} />
      </button>
      {versions && (
        <button
          onClick={() => {
            versions();
            onDismiss();
          }}
        >
          Versions <Icon name="bookmark" size={15} />
        </button>
      )}
      {reset && (
        <button
          className="danger"
          onClick={() => {
            reset();
            onDismiss();
          }}
        >
          Reset this file
        </button>
      )}
      <div className="key-ref">
        <b>Shortcuts</b>
        <span>
          Files and functions <kbd>Ctrl P</kbd>
        </span>
        <span>
          Go to definition <kbd>Ctrl click</kbd>
        </span>
        <span>
          Format and save <kbd>Ctrl S</kbd>
        </span>
        <span>
          Restart or run <kbd>Ctrl Enter</kbd>
        </span>
        <span>
          Submit <kbd>Ctrl Shift Enter</kbd>
        </span>
        <span>
          Output <kbd>Ctrl J</kbd>
        </span>
        <span>
          Mentor <kbd>Ctrl Shift M</kbd>
        </span>
        <span>
          Leave the editor <kbd>Esc then Tab</kbd>
        </span>
      </div>
    </div>
  );
}
