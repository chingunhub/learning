import type { TraceRequest } from './visits';
import { visitLabel } from './visits';
import { Icon } from '../components/Icon';

type Props = {
  request: TraceRequest;
  selected: number;
  choose: (n: number) => void;
  stops: number[];
  index: number;
  truncated: boolean;
  go: (i: number) => void;
  close: () => void;
};

export function Visits({ request, selected, choose, stops, index, truncated, go, close }: Props) {
  const { locations, fromCheck } = request;
  const here = locations[selected];
  const label = visitLabel(here);
  const rank = stops.indexOf(index);
  const before = stops.findLast((i) => i < index);
  const after = stops.find((i) => i > index);
  const count =
    rank < 0 ? stops.length + (stops.length === 1 ? ' stop' : ' stops') : rank + 1 + ' / ' + stops.length;
  return (
    <div className="trace-visits" role="group" aria-label="Trace destination">
      <div>
        {locations.length > 1 ? (
          <select
            aria-label="Follow in the example"
            value={selected}
            onChange={(e) => choose(Number(e.target.value))}
          >
            {locations.map((where, i) => (
              <option key={i} value={i}>
                {visitLabel(where)}
              </option>
            ))}
          </select>
        ) : (
          <strong title={here.file + ' · line ' + here.line}>{label}</strong>
        )}
        {fromCheck && <span>Your example uses its own input.</span>}
      </div>
      {stops.length ? (
        <div className="visit-controls">
          <button
            className="icon-btn"
            type="button"
            aria-label="Previous visit"
            title="Previous recorded visit"
            disabled={before === undefined}
            onClick={() => go(before!)}
          >
            <Icon name="left" size={15} />
          </button>
          <span role="status">{count}</span>
          <button
            className="icon-btn"
            type="button"
            aria-label="Next visit"
            title="Next recorded visit"
            disabled={after === undefined}
            onClick={() => go(after!)}
          >
            <Icon name="right" size={15} />
          </button>
        </div>
      ) : (
        <span role="status" className="visit-empty">
          {truncated
            ? 'No stop recorded here. Try a shorter example.'
            : here.name
              ? 'No call recorded. Try calling it in Edit example.'
              : 'No stop here. Try a statement this example reaches.'}
        </span>
      )}
      <button className="icon-btn" type="button" aria-label="Stop following this location" onClick={close}>
        <Icon name="close" size={15} />
      </button>
    </div>
  );
}
