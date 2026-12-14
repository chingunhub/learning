import { useEffect, useMemo, useRef, useState } from 'react';
import { outlineProject, type Place } from './sourceMap';
import { searchFiles, type Match } from './projectFiles';
import { Imports } from './Imports';
import type { Files } from '../api';
import { Icon } from './Icon';

export type PickerMode = 'Files' | 'Find text' | 'Imports';
export type PickerStart = { mode: PickerMode; term?: string };
interface FilePickerProps {
  files: Files;
  active: string;
  readonly: Set<string>;
  focus: Set<string>;
  initial: PickerStart;
  onOpen: (p: Place) => void;
  onClose: () => void;
}

function Extract({ match }: { match: Match }) {
  const { column, text, length } = match;
  const before = text.slice(0, column).trimStart();
  const after = text.slice(column + length);
  return (
    <span className="picker-extract">
      {before.length > 40 ? '…' + before.slice(-40) : before}
      <mark>{text.slice(column, column + length)}</mark>
      {after.length > 65 ? after.slice(0, 65) + '…' : after}
    </span>
  );
}

/** File lookup, searching project text and exploring static imports share
 * one temporary window, leaving the editor at its normal width. */
export function FilePicker({ initial, files, active, readonly, focus, onOpen, onClose }: FilePickerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const query = useRef<HTMLInputElement>(null);
  const [mode, change] = useState<PickerMode>(initial.mode);
  const [terms, type] = useState<Partial<Record<PickerMode, string>>>({ [initial.mode]: initial.term ?? '' });
  const search = terms[mode] ?? '';
  const text = mode === 'Find text';
  const [exact, matchCase] = useState(false);
  const [word, whole] = useState(false);
  const [mine, onlyMine] = useState(false);
  const [selected, setSelected] = useState(0);
  const ordered = useMemo(() => {
    const group = (p: string) => (focus.has(p) ? 0 : readonly.has(p) ? 2 : 1);
    return Object.keys(files).sort((a, b) => group(a) - group(b) || a.localeCompare(b));
  }, [files, focus, readonly]);
  const entries = useMemo(() => {
    if (mode !== 'Files') return [];
    const line = search.trim().match(/^(.+?):(\d{1,6})(?::(\d{1,6}))?$/);
    const symbols = search.trimStart().startsWith('@');
    const pieces = (line ? line[1] : search).trim().replace(/^@/, '').trim().toLowerCase().split(/\s+/);
    const matches = (label: string) => pieces.every((t) => label.toLowerCase().includes(t));
    const list: Place[] = symbols
      ? []
      : ordered.filter(matches).map((file) =>
          line
            ? {
                file,
                line: Number(line[2]) || 1,
                column: Math.max(0, Number(line[3] ?? 1) - 1),
              }
            : { file },
        );
    if (!line && search.trim()) {
      const index = new Map(ordered.map((file, i) => [file, i]));
      list.push(
        ...outlineProject(files)
          .filter((entry) => matches(entry.name + ' ' + entry.file))
          .sort((a, b) => index.get(a.file)! - index.get(b.file)!),
      );
    }
    return list;
  }, [files, ordered, mode, search]);
  const matches = useMemo(
    () =>
      text
        ? searchFiles(files, mine ? ordered.filter((p) => !readonly.has(p)) : ordered, search, exact, word)
        : { results: [], more: false },
    [files, ordered, mine, readonly, search, exact, word, text],
  );
  const paths: Place[] = text ? matches.results : entries;
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    query.current?.focus();
    query.current?.select();
  }, [mode]);
  useEffect(() => {
    dialog.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
  }, [selected, search, mode, mine, exact, word]);
  return (
    <dialog
      className="file-picker"
      ref={dialog}
      aria-label="Project files"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <header>
        {(['Files', 'Find text', 'Imports'] as const).map((name) => (
          <button
            key={name}
            aria-pressed={mode === name}
            onClick={() => {
              change(name);
              setSelected(0);
            }}
          >
            {name}
          </button>
        ))}
        <button className="icon-btn" title="Close" aria-label="Close files" onClick={onClose}>
          <Icon name="close" />
        </button>
      </header>
      {mode === 'Imports' ? (
        <Imports {...{ files, active, ordered, focus, readonly, onOpen }} />
      ) : (
        <>
          <div className="picker-query">
            <Icon name="search" />
            <input
              ref={query}
              type="text"
              placeholder={text ? 'Search your project' : 'Files, @functions or file.js:12'}
              aria-label={text ? 'Find text across files' : 'Find a project file'}
              role="combobox"
              maxLength={256}
              autoComplete="off"
              spellCheck={false}
              aria-expanded="true"
              aria-autocomplete="list"
              aria-controls="project-files"
              aria-activedescendant={paths[selected] ? 'file-' + selected : undefined}
              value={search}
              onChange={(e) => {
                type({ ...terms, [mode]: e.target.value });
                setSelected(0);
              }}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return;
                if (e.key === 'Enter' && paths[selected]) onOpen(paths[selected]);
                if (paths.length && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
                  e.preventDefault();
                  setSelected((selected + (e.key === 'ArrowUp' ? -1 : 1) + paths.length) % paths.length);
                }
              }}
            />
            {text && (
              <>
                <button
                  title="Match case"
                  aria-label="Match case"
                  aria-pressed={exact}
                  onClick={() => {
                    matchCase(!exact);
                    setSelected(0);
                  }}
                >
                  Aa
                </button>
                <button
                  title="Whole word"
                  aria-label="Whole word"
                  aria-pressed={word}
                  onClick={() => {
                    whole(!word);
                    setSelected(0);
                  }}
                >
                  ab
                </button>
              </>
            )}
          </div>
          {text && (
            <div className="picker-filters">
              <label>
                <input
                  type="checkbox"
                  checked={mine}
                  onChange={(e) => {
                    onlyMine(e.target.checked);
                    setSelected(0);
                  }}
                />
                Editable files only
              </label>
              <span role="status">
                {search.trim() &&
                  paths.length + (matches.more ? '+' : '') + (paths.length === 1 ? ' match' : ' matches')}
              </span>
            </div>
          )}
          <div
            className="file-options"
            role="listbox"
            id="project-files"
            aria-label={text ? 'Matching lines' : 'Files'}
          >
            {paths.map((entry, i) => {
              const p = entry.file;
              return (
                <button
                  key={p + ':' + (entry.line ?? 0) + ':' + (entry.column ?? 0)}
                  id={'file-' + i}
                  role="option"
                  aria-selected={i === selected}
                  tabIndex={-1}
                  onClick={() => onOpen(entry)}
                  onPointerMove={() => setSelected(i)}
                >
                  <Icon name={readonly.has(p) ? 'lock' : 'file'} size={15} />
                  {text ? (
                    <span>
                      <small>
                        {p} · line {entry.line}
                      </small>
                      <Extract match={matches.results[i]} />
                    </span>
                  ) : (
                    <span>
                      {entry.name ? (
                        <>
                          <strong>{entry.name}</strong>{' '}
                          <small>
                            {p} · {entry.line}
                          </small>
                        </>
                      ) : (
                        p + (entry.line ? ' · ' + entry.line : '')
                      )}
                    </span>
                  )}
                  {!text && (
                    <small>
                      {p === active
                        ? 'Open'
                        : focus.has(p)
                          ? 'This drill'
                          : readonly.has(p)
                            ? 'Provided'
                            : ''}
                    </small>
                  )}
                </button>
              );
            })}
            {!paths.length && (
              <div className="empty">
                {text
                  ? search.trim()
                    ? 'No matches. Check the filters or change the text.'
                    : 'Type the exact text to search for, including any punctuation.'
                  : 'No matches. Try a filename or function name.'}
              </div>
            )}
          </div>
          {text && matches.more && (
            <div className="picker-tip">
              Showing the first {paths.length} matches. Narrow the search to see more.
            </div>
          )}
        </>
      )}
    </dialog>
  );
}
