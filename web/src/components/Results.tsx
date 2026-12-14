import type { TraceLocation } from '../trace/visits';
import { useState, useEffect, useMemo } from 'react';
import type { CompileError, Files, RunOutput, TestResult } from '../api';
import type { CheckReading } from '../../../shared/checks';
import { projectLinks, type Place } from './sourceMap';
import { Celebrate } from './Celebrate';
import { Icon } from './Icon';
import { askTutor } from './tutorEvents';

type Move = (where: Place) => void;

function CompileErrors({ errors, onJump, files }: { errors: CompileError[]; onJump: Move; files: Files }) {
  return (
    <div>
      <div className="result-banner fail" role="status">
        Check the syntax first
      </div>
      {errors.map((e, i) => (
        <div className="compile-error" key={i}>
          {Object.hasOwn(files, e.file) ? (
            <button className="where" onClick={() => onJump(e)}>
              {e.file}
              {e.line ? ' · ' + e.line + ':' + (e.column + 1) : ''}
            </button>
          ) : (
            <span>{e.file}</span>
          )}{' '}
          {e.text}
          {e.lineText && <div className="check-source">{e.lineText.trim()}</div>}
          {e.file === '(hidden tests)' &&
            /No matching export|could not resolve|not exported/i.test(e.text) && (
              <div className="hint">
                The tests need an export from your project. Check the spelling and the <code>export</code> in
                the brief.
              </div>
            )}
        </div>
      ))}
    </div>
  );
}

// Only turn source-mapped stack entries from the submitted project into links.
// Source lines and columns in a stack are both 1-based.
export function stackFrames(stack: string | undefined, files: Files) {
  const frames: Place[] = [];
  for (const line of stack?.split('\n') ?? []) {
    const match = line.trim().match(/(?:\(|\s)([^():\s]+):(\d+):(\d+)\)?$/);
    if (!match) continue;
    const file = match[1].replaceAll('\\', '/');
    if (!Object.hasOwn(files, file)) continue;
    frames.push({ file, line: Number(match[2]), column: Math.max(0, Number(match[3]) - 1) });
  }
  return frames;
}

function Stack({ stack, files, onJump }: { stack: string; files: Files; onJump: Move }) {
  const frames = stackFrames(stack, files);
  if (!frames.length) return <pre className="check-source">{stack}</pre>;
  return (
    <div className="check-links">
      {frames.map((where, i) => (
        <button key={i} onClick={() => onJump(where)}>
          <Icon name="code" size={14} />
          {where.file}:{where.line}
        </button>
      ))}
    </div>
  );
}
function Crash({ out, files, onJump }: OutputProps) {
  if (!out?.crashed) return null;
  const titles: Record<string, string> = {
    load: 'Error while loading',
    timeout: 'Time limit reached',
    setup: 'Setup failed',
  };
  return (
    <div className="compile-error">
      <span className="where">{titles[out.crashed.phase] ?? 'Run stopped'}</span>
      {'\n'}
      {out.crashed.message}
      {out.crashed.stack && <Stack stack={out.crashed.stack} files={files} onJump={onJump} />}
    </div>
  );
}

function ConsoleLines({ out }: { out: RunOutput }) {
  return out.logs.map((l, i) => (
    <div key={i} className={'console-line ' + l.level}>
      {l.test && <span className="tag">[{l.test}]</span>}
      {l.text}
    </div>
  ));
}

type OutputProps = { out: RunOutput | null; files: Files; onJump: Move };
export function ConsolePanel(props: OutputProps & { preview: boolean }) {
  const { out } = props;
  if (!out)
    return (
      <div className="empty">
        {props.preview
          ? 'Use console.log() in your code to see live values here.'
          : 'Run your code to see console output here.'}
      </div>
    );
  if (out.compileErrors) return <CompileErrors {...props} errors={out.compileErrors} />;
  return (
    <>
      <Crash {...props} />
      {!out.logs.length && !out.crashed && <div className="empty">No output · {out.ms} ms</div>}
      <ConsoleLines out={out} />
    </>
  );
}

function Differences({ grid }: { grid: NonNullable<CheckReading['matrix']> }) {
  const { columns, rows, different } = grid;
  const changed = new Set(different);
  const label =
    different.length + ' different ' + (different.length === 1 ? 'cell' : 'cells') + ' of ' + columns * rows;
  return (
    <svg
      className="check-matrix"
      role="img"
      aria-label={label}
      viewBox={'0 0 ' + columns * 8 + ' ' + rows * 8}
      width={columns * 8}
      height={rows * 8}
    >
      <title>{label}</title>
      {Array.from({ length: rows * columns }, (_, i) => (
        <rect
          key={i}
          x={(i % columns) * 8 + 0.5}
          y={Math.floor(i / columns) * 8 + 0.5}
          width="7"
          height="7"
          rx="1.2"
          fill={changed.has(i) ? 'var(--bad)' : 'var(--line)'}
        />
      ))}
    </svg>
  );
}
function CheckedValue({ label, value }: { label: string; value: string }) {
  const colour = value.match(/^"(#[0-9a-fA-F]{6})"$/)?.[1];
  return (
    <span>
      {label}{' '}
      <code>
        {colour && <i style={{ backgroundColor: colour }} />}
        {value}
      </code>
    </span>
  );
}

function Compare({ data }: { data: CheckReading }) {
  return (
    <div className="check-compare">
      {data.matrix && <Differences grid={data.matrix} />}
      <div>
        {data.path !== 'value' && (
          <code className="check-path" title="First mismatch">
            {data.path}
          </code>
        )}
        <CheckedValue label="Expected" value={data.expected} />
        <CheckedValue label="Got" value={data.actual} />
      </div>
    </div>
  );
}

function describe(result: TestResult, stale: boolean) {
  const reading = result.reading;
  const report = reading
    ? 'The check expected ' + reading.expected + ' for ' + reading.path + ' and got ' + reading.actual + '.'
    : (result.message ?? '').slice(0, 360);
  const changed = stale ? ' I’ve edited my code since this check.' : '';
  askTutor(
    'My test “' +
      result.name +
      '” failed. ' +
      report +
      changed +
      '\n\nWhat could I observe in my code to narrow this down? Let me try a fix myself.',
  );
}

export function TestsPanel(
  props: OutputProps & {
    focus: string[];
    stale: boolean;
    celebrate: boolean;
    trace?: (locations: TraceLocation[]) => void;
  },
) {
  const { out, files, onJump, focus, stale } = props;
  const [open, setOpen] = useState(-1);
  const [all, showAll] = useState(false);
  const find = useMemo(() => projectLinks(files, focus), [files, focus]);
  useEffect(() => {
    setOpen(out?.results.findIndex((r) => !r.passed) ?? -1);
    showAll(false);
  }, [out]);
  if (!out) return <div className="empty">Press Submit to check your work.</div>;
  const passed = out.results.filter((r) => r.passed).length;
  return (
    <div className="test-results">
      {stale && (
        <div role="status" className="check-stale">
          You’ve edited your code since this run. Submit to check it again.
        </div>
      )}
      {out.compileErrors && <CompileErrors {...props} errors={out.compileErrors} />}
      {out.ok ? (
        <div className="result-banner pass" role="status">
          <Celebrate first={props.celebrate} />
          <span>All {out.results.length} tests passed</span> <span className="sub">{out.ms} ms</span>
        </div>
      ) : out.results.length > 0 ? (
        <div className="test-summary">
          <strong role="status">
            {passed} of {out.results.length} passed
          </strong>
          {passed > 0 && (
            <button aria-pressed={all} onClick={() => showAll(!all)}>
              {all ? 'Show failures' : 'Show passed too'}
            </button>
          )}
        </div>
      ) : null}
      <Crash {...props} />
      {out.results.map((r, i) => {
        if (!out.ok && r.passed && !all) return null;
        const active = !r.passed && i === open;
        const places = r.links?.flatMap((link) => {
          const target = find(link.name, link.file);
          return target?.file === link.file ? [target] : [];
        });
        const links = r.stack ? [] : places;
        const locations: TraceLocation[] = [];
        if (active && props.trace) {
          // A stack points at the original line. Prefer a current declaration
          // after edits, when that old line number could be misleading.
          const stack = stale ? [] : stackFrames(r.stack, files);
          for (const where of [...stack, ...(places ?? [])]) {
            if (
              where?.line &&
              focus.includes(where.file) &&
              !locations.some((l) => l.file === where.file && l.line === where.line)
            ) {
              locations.push({ file: where.file, line: where.line, name: where.name });
            }
          }
        }
        const reveal = !!r.reading;
        return (
          <div key={i} className={'test-row ' + (r.passed ? 'pass' : 'fail')} data-test-index={i}>
            <button
              disabled={r.passed}
              aria-expanded={r.passed ? undefined : active}
              className="test-row-head"
              onClick={() => setOpen(active ? -1 : i)}
            >
              <span className="mark">
                <Icon name={r.passed ? 'check' : 'close'} size={15} />
              </span>
              {r.name}
              <span className="ms">{r.ms}ms</span>
              {!r.passed && <Icon name={active ? 'up' : 'down'} size={14} />}
            </button>
            {active && (
              <div className="test-detail">
                {r.reading ? <Compare data={r.reading} /> : <pre>{r.message}</pre>}
                {r.stack && <Stack stack={r.stack} files={files} onJump={onJump} />}
                {r.hint && <div className="hint">{r.hint}</div>}
                <div className="check-links">
                  {links?.length ? (
                    <>
                      <span>Used here</span>
                      {links.map((place) => (
                        <button
                          key={place.file + '#' + place.name}
                          onClick={() => onJump(place)}
                          title={place.file + ' · line ' + place.line}
                        >
                          <Icon name="code" size={13} />
                          {place.name}
                        </button>
                      ))}
                    </>
                  ) : null}
                  {locations.length > 0 && (
                    <button
                      className="trace-check"
                      onClick={() => props.trace?.(locations)}
                      title="Follow this code with your editable example. The check runs separately."
                    >
                      <Icon name="step" size={14} /> Trace example
                    </button>
                  )}
                  <button className="ask-check" onClick={() => describe(r, stale)}>
                    <Icon name="chat" size={14} /> Ask mentor
                  </button>
                </div>
                {reveal && (
                  <details>
                    <summary>Full test output</summary>
                    <pre>{r.message}</pre>
                  </details>
                )}
              </div>
            )}
          </div>
        );
      })}
      {out.logs.length > 0 && (
        <details className="check-logs">
          <summary>Console output during tests ({out.logs.length})</summary>
          <ConsoleLines out={out} />
        </details>
      )}
    </div>
  );
}
