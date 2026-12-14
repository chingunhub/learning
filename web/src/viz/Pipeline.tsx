import { useState } from 'react';
import { Stepper, useStepper, VizFrame } from './Stepper';
import '../styles/branchTape.css';

export interface PipelineSpec {
  title: string;
  track: string;
  cursor: number;
}
const commands = ['U', 'L', '.', 'R', 'D'];
const action = ['Up', 'Left', 'Wait', 'Right', 'Down'];

/** Seeking and committing deliberately produce the same picture up to the
 * cursor. The retained suffix is the observable distinction. */
export function Pipeline({ spec }: { spec: PipelineSpec }) {
  const [cut, choose] = useState(spec.cursor);
  const [change, write] = useState('D');
  const s = useStepper(4);
  const first = spec.track;
  const prefix = first.slice(0, cut),
    suffix = first.slice(cut);
  const keep = s.step >= 2,
    append = s.step === 3;
  const track = append ? prefix + change : keep ? prefix : first;
  const cursor = s.step === 0 ? first.length : append ? cut + 1 : cut;
  const labels = ['Start', 'Inspect', 'Keep prefix', 'Press ' + action[commands.indexOf(change)]];
  const caption = [
    'The cursor sits just after the last input.',
    suffix
      ? 'Still recorded. Moving the cursor to the end replays “' + suffix + '”.'
      : 'The cursor is at the end. No commands follow it.',
    suffix
      ? 'The live track lost “' + suffix + '”. The copy above keeps the original for comparison.'
      : 'Keeping the entire track removes nothing.',
    'The new command is at index ' + cut + '. It runs on beat ' + (cut + 1) + '.',
  ][s.step];
  function tape(str: string, original: boolean) {
    const at = original ? first.length : cursor;
    return (
      <div className="tape-line" aria-label={(original ? 'Original ' : 'Live ') + str}>
        {Array.from({ length: first.length + 1 }, (_, i) => (
          <span
            key={i}
            data-after={i >= at}
            data-before={i === at}
            data-new={!original && append && i === cut}
            data-gone={original && keep && i >= cut && i < first.length}
            data-empty={i >= str.length}
          >
            {str[i]}
          </span>
        ))}
        {at > first.length && <i />}
      </div>
    );
  }
  return (
    <VizFrame title={spec.title} s={s}>
      <div className="cut-tape" data-probe={'track = ' + JSON.stringify(track) + ', cursor = ' + cursor}>
        <div className="tape-controls">
          {labels.map((label, i) => (
            <button type="button" key={i} aria-pressed={s.step === i} onClick={() => s.set(i)}>
              {label}
            </button>
          ))}
        </div>
        <div className="tape-branches">
          <span>Original</span>
          {tape(first, true)}
          <span>Live</span>
          {tape(track, false)}
        </div>
        <code>
          track = '{track}' · cursor = {cursor}
        </code>
        <div className="tape-controls">
          <label>
            Cut after beat
            <select
              value={cut}
              onChange={(e) => {
                choose(Number(e.currentTarget.value));
                s.set(1);
              }}
            >
              {Array.from({ length: first.length + 1 }, (_, i) => (
                <option key={i}>{i}</option>
              ))}
            </select>
          </label>
          <label>
            Next input
            <select
              value={change}
              onChange={(e) => {
                write(e.currentTarget.value);
                s.set(3);
              }}
            >
              {commands.map((ch, i) => (
                <option value={ch} key={i}>
                  {action[i]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <Stepper s={s} caption={caption} />
    </VizFrame>
  );
}
