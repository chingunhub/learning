import { useMemo, useState } from 'react';
import { difference, visibleLines } from './changes';

export function Edits({ saved, now, jump }: { saved: string; now: string; jump?: (line: number) => void }) {
  const [open, expand] = useState(new Set<number>());
  const edits = useMemo(() => difference(saved, now), [saved, now]);
  const lines = useMemo(() => visibleLines(edits, open), [open, edits]);
  return (
    <div className="source-diff" tabIndex={0} role="region" aria-label="Code differences">
      {lines.map((line, i) => {
        if ('start' in line)
          return (
            <button
              type="button"
              className="diff-more"
              key={i}
              onClick={() => expand(new Set(open).add(line.start))}
            >
              Show {line.length} more {line.length === 1 ? 'line' : 'lines'}
            </button>
          );
        const change = !line.right ? 'old' : !line.left ? 'new' : 'both';
        return (
          <div key={i} data-edit={change}>
            <span>{line.left}</span>
            {line.right && jump ? (
              <button
                type="button"
                className="diff-jump"
                title="Open your code here"
                aria-label={'Open your line ' + line.right}
                onClick={() => jump(line.right!)}
              >
                {line.right}
              </button>
            ) : (
              <span>{line.right}</span>
            )}
            <b>{change === 'old' ? '−' : change === 'new' ? '+' : ''}</b>
            <code>{line.text || ' '}</code>
          </div>
        );
      })}
    </div>
  );
}
