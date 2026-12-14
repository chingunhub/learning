import { useEffect, useMemo, useRef, useState } from 'react';
import type { Files } from '../api';
import { indexImports, pathsTo, type Connection, type Graph } from './projectFiles';
import type { Place } from './sourceMap';
import { Icon } from './Icon';

type Props = {
  files: Files;
  active: string;
  ordered: string[];
  focus: Set<string>;
  readonly: Set<string>;
  onOpen: (where: Place) => void;
};
export function Imports({ files, active, ordered, focus, readonly, onOpen }: Props) {
  const [graph, ready] = useState<Graph>();
  const [trail, setTrail] = useState([active]);
  const head = useRef<HTMLDivElement>(null);
  const file = trail.at(-1)!;
  useEffect(() => indexImports(files, undefined, ready), [files]);
  const routes = useMemo(() => (graph ? pathsTo(graph, file) : []), [graph, file]);
  function inspect(next: string) {
    if (next !== file) setTrail((current) => [...current.slice(-35), next]);
    if (head.current) head.current.scrollTop = 0;
  }
  function back() {
    setTrail((current) => current.slice(0, -1));
    if (head.current) head.current.scrollTop = 0;
  }
  const badge = (id: string) => (focus.has(id) ? 'This drill' : readonly.has(id) ? 'Provided' : 'Project');
  if (!graph)
    return (
      <div className="empty" role="status">
        Reading imports…
      </div>
    );
  const incoming = graph.links.filter((item) => item.to === file);
  const outgoing = graph.links.filter((item) => item.from === file);
  function group(label: string, links: Connection[], reverse = false) {
    if (!links.length) return null;
    return (
      <section className="edge-group">
        <h3>
          {label} <span>{links.length}</span>
        </h3>
        {links.map((item, i) => {
          const path = reverse ? item.from : item.to;
          return (
            <div className="project-edge" key={i}>
              <button
                disabled={!item.found}
                onClick={() => inspect(path)}
                title={item.found ? 'Explore ' + path : undefined}
              >
                <Icon name={reverse ? 'left' : 'right'} size={15} />
                <span>
                  <strong>{path}</strong>
                  {item.names && <small>{item.names}</small>}
                </span>
                <em>{item.found ? badge(path) : item.supplied ? 'Built in' : 'Outside project'}</em>
              </button>
              <button
                title={'See the import in ' + item.from}
                aria-label={'Open import from ' + path + ' in ' + item.from + ' line ' + item.site.line}
                onClick={() => onOpen(item.site)}
              >
                L{item.site.line}
                <Icon name="code" size={14} />
              </button>
            </div>
          );
        })}
      </section>
    );
  }
  return (
    <>
      <div className="import-controls">
        <button
          className="icon-btn"
          aria-label="Previous file in diagram"
          disabled={trail.length < 2}
          onClick={back}
        >
          <Icon name="left" />
        </button>
        <select aria-label="Explore file" value={file} onChange={(e) => inspect(e.target.value)}>
          {ordered.map((path) => (
            <option key={path} value={path}>
              {path}
            </option>
          ))}
        </select>
        <button className="btn small" onClick={() => onOpen({ file })}>
          <Icon name="code" size={14} />
          Open
        </button>
      </div>
      <div className="file-graph" ref={head}>
        <section className="import-routes">
          {routes.length > 0 ? (
            <>
              <h3>How this file connects</h3>
              {routes.map(({ start, steps }) => (
                <div className="import-route" key={start}>
                  <b>{start}</b>
                  {steps.map(({ file: id }, i) => (
                    <span key={id}>
                      {i !== 0 && <Icon name="right" size={12} />}
                      {id === file ? (
                        <strong>{id}</strong>
                      ) : (
                        <button onClick={() => inspect(id)}>{id}</button>
                      )}
                    </span>
                  ))}
                </div>
              ))}
              <p>
                One path of imports per entry point. A file on a path can load even if its functions never
                run.
              </p>
            </>
          ) : (
            <p>No static import path from a preview entry point. Tests can still load this file directly.</p>
          )}
        </section>
        {group('Imported by', incoming, true)}
        {group('Imports', outgoing)}
        {!(incoming.length + outgoing.length) && <p>No direct imports to explore.</p>}
      </div>
      <div className="picker-tip">
        Choose a file to explore. Select a line number to see the import in the editor.
      </div>
    </>
  );
}
