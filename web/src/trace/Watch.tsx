import type { Sample, TracePoint, TraceStep } from '../../../shared/trace';
import type { CSSProperties } from 'react';
import { PlotButton } from './Plot';

type Collection = Exclude<Sample, number | boolean | string | null>;
const collection = (v?: Sample): v is Collection => !!v && typeof v === 'object';
const same = (a: Sample | undefined, b: Sample | undefined) =>
  a === b || JSON.stringify(a) === JSON.stringify(b);
const at = (v: Sample | undefined, i: number) => (collection(v) ? v.entries?.[i]?.[1] : undefined);
export function short(v: Sample): string {
  if (!collection(v)) return JSON.stringify(v);
  return v.type + (v.size == null ? '' : '(' + v.size + ')') + (v.id ? ' #' + v.id : '');
}
function palette(value: Sample) {
  if (typeof value === 'string' && /^#[\da-f]{6}$/i.test(value)) return value;
  return typeof value === 'string'
    ? (
        {
          I: '#64d6de',
          J: '#8daeff',
          L: '#ffae64',
          O: '#ffdf67',
          T: '#c4a2ff',
          S: '#7cdb9a',
          Z: '#ff858d',
          '#': '#8c97bb',
        } as Record<string, string>
      )[value]
    : undefined;
}
function matrix(v: Collection) {
  const rows = v.entries?.map(([, a]) => a);
  if (v.type !== 'Array' || !rows?.length || rows.length !== v.size || !collection(rows[0])) return;
  const width = rows[0].size;
  if (
    !width ||
    width > 16 ||
    !rows.every(
      (row) =>
        collection(row) &&
        row.type === 'Array' &&
        row.entries?.length === width &&
        row.size === width &&
        row.entries.every(([, a]) => !collection(a) || a.size == null),
    )
  )
    return;
  return rows as Collection[];
}
function GridWatch({ rows, name, prev }: { rows: Collection[]; name: string; prev?: Sample }) {
  const repeated = rows.filter((v, i) => rows.findIndex((row) => row.id === v.id) !== i).map((r) => r.id);
  return (
    <>
      <div
        className="watch-grid"
        style={{ '--columns': rows[0].size } as CSSProperties}
        aria-label={name + ' rows'}
      >
        <span />
        {rows[0].entries!.map(([key]) => (
          <span key={key}>{key}</span>
        ))}
        <span />
        {rows.map((row, r) => (
          <div className="watch-row" key={r}>
            <span>{r}</span>
            {row.entries!.map(([key, x], c) => {
              const colour = palette(x);
              const label = name + '[' + r + '][' + key + '] = ' + short(x);
              const changed = prev !== undefined && !same(x, at(at(prev, r), c));
              return (
                <b
                  key={key}
                  aria-label={label}
                  title={label}
                  className={
                    (colour ? 'painted ' : '') +
                    (changed ? 'changed ' : '') +
                    (x === null ? 'empty-cell' : '')
                  }
                  style={colour ? { backgroundColor: colour } : undefined}
                >
                  {x === null
                    ? '·'
                    : colour && String(x).length > 1
                      ? ''
                      : String(collection(x) ? x.type : x).slice(0, 3)}
                </b>
              );
            })}
            <span
              title={name + '[' + r + '] is array #' + row.id}
              className={repeated.includes(row.id) ? 'alias' : ''}
            >
              #{row.id}
            </span>
          </div>
        ))}
      </div>
      {repeated.length > 0 ? (
        <p className="alias-explain">
          Rows marked #{repeated[0]} share the same array. A write through one row changes the others.
        </p>
      ) : (
        <p className="alias-key">
          Each # identifies an array.
          {rows.some((r) => r.entries!.some(([, v]) => v === null)) ? ' A dot means null.' : ''}
        </p>
      )}
    </>
  );
}
function Variable({ path, value }: { path: string[]; value: Sample }) {
  const text = path.at(-1)!;
  const numeric = typeof value === 'number' || typeof value === 'boolean';
  const size = collection(value) && value.size !== undefined && value.entries?.length === 0;
  return (
    <code>
      {numeric || size ? (
        <PlotButton
          channel={size ? { path, size: value.type === 'Array' ? 'length' : 'size' } : { path }}
          text={text}
        />
      ) : (
        text
      )}
    </code>
  );
}
function Value({
  name,
  value,
  prev,
  depth = 0,
  path,
  compactGrid,
}: {
  compactGrid?: boolean;
  name: string;
  value: Sample;
  prev?: Sample;
  depth?: number;
  path?: string[];
}) {
  const tag =
    typeof value === 'string'
      ? 'string'
      : value === null
        ? 'null'
        : collection(value) && !value.entries
          ? 'muted'
          : typeof value;
  if (!collection(value) || !value.entries?.length) {
    const colour = palette(value);
    return (
      <span className="watch-value">
        {prev !== undefined && !collection(prev) && !same(prev, value) && short(prev).length < 28 && (
          <s>{short(prev)}</s>
        )}
        {colour && <i style={{ backgroundColor: colour }} />}
        <code className={tag}>{short(value)}</code>
      </span>
    );
  }
  const rows = matrix(value);
  const flat = value.type === 'Array' && value.entries.every(([, x]) => !collection(x) || !x.entries);
  if (flat)
    return (
      <div className="watch-array">
        {value.entries.map(([key, x], i) => (
          <code
            key={key}
            title={name + '[' + key + '] = ' + short(x)}
            className={prev !== undefined && !same(at(prev, i), x) ? 'changed' : ''}
          >
            <small>{key}</small>
            {short(x)}
          </code>
        ))}
        {value.entries.length !== (value.size ?? 0) && <code>…</code>}
        {path ? <PlotButton channel={{ path, size: 'length' }} text={'length ' + value.size} /> : null}
        <span>#{value.id}</span>
      </div>
    );
  const peek = !!rows && (rows.length <= 6 || (prev !== undefined && !same(value, prev)));
  return (
    <details className="watch-object" open={rows && compactGrid ? false : depth === 0 || peek}>
      <summary>
        {short(value)}
        {rows ? ' · ' + rows.length + ' × ' + rows[0].size : ''}
        {path && value.type === 'Array' && <PlotButton channel={{ path, size: 'length' }} text="length" />}
      </summary>
      {rows ? (
        <GridWatch rows={rows} name={name} prev={prev} />
      ) : (
        <div>
          {value.entries.map(([key, v], i) => {
            const old = collection(prev) ? prev.entries?.find(([k]) => k === key)?.[1] : undefined;
            return (
              <div className="watch-item" key={key + i} data-changed={prev !== undefined && !same(v, old)}>
                {path ? <Variable path={[...path, key]} value={v} /> : <code>{key}</code>}
                <Value
                  compactGrid={compactGrid}
                  name={name + '.' + key}
                  value={v}
                  prev={old}
                  depth={depth + 1}
                  path={path && [...path, key]}
                />
              </div>
            );
          })}
          {value.size! > value.entries.length && (
            <p className="alias-key">{value.size! - value.entries.length} more</p>
          )}
        </div>
      )}
    </details>
  );
}

export function Watch({
  point,
  step,
  previous,
  compactGrid,
}: {
  compactGrid?: boolean;
  point: TracePoint;
  step: TraceStep;
  previous?: { point: TracePoint; step: TraceStep };
}) {
  const names = point.names;
  const extra = step.values.length > names.length;
  return (
    <div className="watch-list">
      {extra && (
        <div className="watch-item watch-answer">
          <b>
            {point.kind === 'test'
              ? 'Condition'
              : point.kind === 'throw'
                ? 'Thrown'
                : point.kind === 'resume'
                  ? 'Resolved'
                  : 'Return'}
          </b>
          <Value name="Result" value={step.values[names.length]} />
        </div>
      )}
      {!step.values.length && (
        <div className="watch-blank">No local values yet. Advance one step to see what happens.</div>
      )}
      {names.map((name, i) => {
        const old = previous?.step.values[previous.point.names.indexOf(name)];
        const changed = !!previous && !same(step.values[i], old);
        return (
          <div key={name} className="watch-item" data-changed={changed}>
            <Variable path={[name]} value={step.values[i]} />
            <Value compactGrid={compactGrid} name={name} value={step.values[i]} prev={old} path={[name]} />
          </div>
        );
      })}
    </div>
  );
}
