import { reviewKey } from '../../../shared/review-key';
import { useMemo, useState } from 'react';
import type { Files, TaskData } from '../api';
import { Trace } from '../trace/Trace';
import { CodeBlock } from './CodeBlock';
import { Edits } from './Edits';
import { Icon } from './Icon';
import type { Place } from './sourceMap';

/** Only mounted after an explicit reveal. Replace exactly the files this
 * drill teaches in a second, in-memory build. Earlier work stays the same. */
export function SolutionReview({
  task,
  solution,
  files,
  active,
  jump,
}: {
  task: TaskData;
  solution: Files;
  files: Files;
  active: string;
  jump: (place: Place) => void;
}) {
  const [diff, compare] = useState(false);
  const paths = Object.keys(solution);
  const [file, show] = useState(() => (paths.includes(active) ? active : paths[0]));
  const reference = useMemo(() => ({ ...files, ...solution }), [files, solution]);
  const same = files[file]?.replaceAll('\r\n', '\n') === solution[file]?.replaceAll('\r\n', '\n');
  return (
    <div className="solution-review">
      <div className="solution-actions">
        <div role="group" aria-label="Solution view" className="trace-switch">
          <button type="button" aria-pressed={!diff} onClick={() => compare(false)}>
            Reference
          </button>
          <button type="button" aria-pressed={diff} onClick={() => compare(true)}>
            Differences
          </button>
        </div>
        {task.example && (
          <Trace
            scope={task.reviewCycle ? reviewKey(task.key, task.reviewCycle) : task.key}
            source={task.example}
            files={files}
            reference={reference}
            focus={task.focus}
            jump={jump}
          />
        )}
      </div>
      <p>
        This is one way to solve the drill. Try the same input on both versions. Only the files listed here
        change between runs.
      </p>
      <div className="solution-picker">
        {paths.length > 1 ? (
          <select aria-label="Solution file" value={file} onChange={(e) => show(e.target.value)}>
            {paths.map((path) => (
              <option key={path} value={path}>
                {path}
              </option>
            ))}
          </select>
        ) : (
          <code>{file}</code>
        )}
        <button
          className="icon-btn"
          type="button"
          title="Open your file"
          aria-label="Open your file"
          onClick={() => jump({ file })}
        >
          <Icon name="code" size={17} />
        </button>
      </div>
      <div className="solution-file" key={file}>
        {!diff ? (
          <CodeBlock code={solution[file]} lang={file.split('.').pop()} />
        ) : same ? (
          <p className="solution-same">
            <Icon name="check" size={16} />
            Your file matches the reference.
          </p>
        ) : (
          <>
            <div className="diff-key">
              <span>− Reference</span>
              <span>+ Your code</span>
            </div>
            <Edits saved={solution[file]} now={files[file] ?? ''} jump={(line) => jump({ file, line })} />
          </>
        )}
      </div>
    </div>
  );
}
