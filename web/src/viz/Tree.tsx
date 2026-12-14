import { useEffect, useState, type CSSProperties } from 'react';
import { Stepper, useStepper, VizFrame, layerColor } from './Stepper';
import { InlineMd } from './InlineMd';
import { VaultMap } from './VaultLabs';
import { Matrix } from './Lab';
import '../styles/tree.css';

export interface TreeNode {
  id?: string;
  label: string;
  value?: string;
  color?: string;
  board?: string[];
  mark?: number[];
  note?: string;
  children?: TreeNode[];
}
export interface TreeSpec {
  title?: string;
  root: TreeNode;
  theme?: 'vault';
  steps?: { focus?: string[]; caption: string; reveal?: Record<string, string> }[];
}

interface Row {
  node: TreeNode;
  id: string;
  path: string[];
}

/** A search can visit two positions with the same distance or a different
 * payoff. Keep each board attached to its path so you can compare siblings
 * without changing the narrator's place or revealing a future score. */
export function Tree({ spec }: { spec: TreeSpec }) {
  const steps = spec.steps ?? [];
  const s = useStepper(Math.max(1, steps.length));
  const [picked, choose] = useState<string>();
  useEffect(() => {
    choose(undefined);
  }, [s.step]);
  const focus = steps[s.step]?.focus ?? [];
  const values: Record<string, string> = {};
  for (const step of steps.slice(0, s.step + 1)) Object.assign(values, step.reveal ?? {});
  const rows: Row[] = [];
  function visit(node: TreeNode, parents: string[], key: string) {
    const id = node.id ?? key;
    const path = [...parents, id];
    rows.push({ node, id, path });
    node.children?.forEach((child, i) => visit(child, path, key + '.' + i));
  }
  visit(spec.root, [], 'r');
  const selected = rows.find((r) => r.id === (picked ?? focus[0])) ?? rows[0];
  const board = selected.node.board;
  const note = picked && selected.node.note;
  const route = selected.path.map((id) => rows.find((r) => r.id === id)!.node.label);
  function inspect(index: number) {
    choose(rows[index].id);
    s.set(s.step);
  }
  return (
    <VizFrame title={spec.title} s={steps.length ? s : undefined}>
      <div className="branch-view" data-board={!!board} data-probe={route.join(' → ')}>
        <div className="branch-list" role="group" aria-label="Inspect a position">
          {rows.map(({ id, node, path }, i) => {
            const value = values[id] ?? node.value;
            const depth = path.length - 1;
            const hasSibling = rows.slice(i + 1).some((r) => r.path.at(-2) === path.at(-2));
            const after = rows.slice(i + 1);
            return (
              <div className="branch-row" key={id}>
                {path.slice(1).map((child, j) => {
                  const current = j === depth - 1;
                  const vertical = current
                    ? hasSibling
                    : after.some(
                        (r) => r.path[j] === path[j] && r.path[j + 1] !== child && r.path.length > j + 1,
                      );
                  return (
                    <i
                      key={child}
                      data-link={current}
                      data-continue={vertical}
                      data-lit={selected.path.includes(child)}
                    />
                  );
                })}
                <button
                  type="button"
                  aria-pressed={selected.id === id}
                  data-hot={focus.includes(id)}
                  onClick={() => inspect(i)}
                  style={{ '--tree-color': layerColor(node.color ?? 'forge') } as CSSProperties}
                >
                  <span>{node.label}</span>
                  {value && <b data-error={value.startsWith('!')}>{value.replace(/^!/, '')}</b>}
                </button>
              </div>
            );
          })}
        </div>
        {board && (
          <div className="branch-picture">
            {spec.theme === 'vault' ? (
              <VaultMap rows={board} numbers mark={selected.node.mark} />
            ) : (
              <Matrix rows={board} name={selected.node.label + ' · ' + board.join(', ')} size={23} />
            )}
            <span aria-live="polite">{selected.node.label}</span>
          </div>
        )}
      </div>
      {steps.length > 0 && <Stepper s={s} caption={<InlineMd text={note || steps[s.step].caption} />} />}
    </VizFrame>
  );
}
