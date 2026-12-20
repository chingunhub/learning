import { CourseLink } from './CourseLink';
import { reviewKey } from '../../../shared/review-key';
import { Versions } from './Versions';
import { useSteps } from './DrillSteps';
import { partTarget } from './drillTarget';
import { ConsolePanel, TestsPanel } from './Results';
import { Trace, type TraceHandle } from '../trace/Trace';
import { runUrl, runId } from '../learningRun';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import CodeMirror, { type ReactCodeMirrorRef } from '@uiw/react-codemirror';
import { oneDarkTheme } from '@codemirror/theme-one-dark';
import { EditorView, type ViewUpdate } from '@codemirror/view';
import { historyField } from '@codemirror/commands';
import { Icon } from './Icon';
import { FrameLab } from './FrameLab';
import { FilePicker } from './FilePicker';
import { requestSearch } from './readingLinks';
import { DrillMenu } from './DrillMenu';
import { isBoolean, usePreference } from './preferences';
import { askTutor, reactToWork } from './tutorEvents';
import { useWorkbench } from './useWorkbench';
import { api, itemUrl, saveBody, type CompileError, type Files, type RunOutput, type TaskData } from '../api';
import { useCurriculum } from '../App';
import { BriefPane, type LeftTab } from './BriefPane';
import { registerReader, readPreview, readBrief, readReference, readSolution } from './learnerView';
import { nextTodo, projectLinks, type Place } from './sourceMap';
import { useIsDark } from './useIsDark';
import { navigate, beforeNavigate } from '../router';
import { createDraft } from '../draft';
import { Milestone } from './Milestone';
import { milestones, type Milestone as MilestoneInfo } from '../../../shared/stages';
import { onUnloadFlush } from '../unloadGuard';
import { Splitter, usePaneSize } from './Splitter';
import {
  canFormat,
  editorExtensions,
  formatView,
  sourceNavigation,
  markErrorLine,
  previewMarker,
} from './editorSetup';

type BottomTab = 'console' | 'tests';

const stateFields = { history: historyField };
const isCodeSize = (v: unknown): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 12 && v <= 24;
const editorOptions = { tabSize: 2 };
const shortName = (path: string) => path.split('/').at(-1);
const fileRole = (isRO: boolean, inFocus: boolean) =>
  isRO ? 'Provided' : inFocus ? 'This drill' : 'Your project';

export function TaskView({ itemKey, review = false }: { itemKey: string; review?: boolean }) {
  const [task, setTask] = useState<TaskData | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [files, setFiles] = useState<Files>({});
  const [openTabs, setOpenTabs] = useState<string[]>([]);
  const [active, setActive] = useState('');
  const [leftTab, setLeftTab] = useState<LeftTab>('brief');
  const [bottomTab, setBottomTab] = useState<BottomTab>('console');
  const [runOut, setRunOut] = useState<RunOutput | null>(null);
  const [submitted, submittedFiles] = useState<Files>();
  const stale =
    !!submitted && submitted !== files && Object.keys(files).some((k) => files[k] !== submitted[k]);
  const [testOut, setTestOut] = useState<RunOutput | null>(null);
  const [busy, setBusy] = useState<'run' | 'submit' | null>(null);
  const briefRef = useRef<HTMLElement>(null);
  const [experiment, setExperiment] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewErrors, setPreviewErrors] = useState<CompileError[] | null>(null);
  const [previewW, setPreviewW] = usePaneSize('preview', { min: 200, max: 900 });
  const previewBuild = useRef({ running: false, again: false });
  const [celebrate, setCelebrate] = useState(false);
  useEffect(() => {
    if (!celebrate) return;
    const id = window.setTimeout(() => setCelebrate(false), 1050);
    return () => window.clearTimeout(id);
  }, [celebrate]);
  const [milestone, setMilestone] = useState<MilestoneInfo | null>(null);
  const closeMilestone = useCallback(() => setMilestone(null), []);
  const [saved, setSaved] = useState(true);
  const [versions, showVersions] = useState(false);
  const [restored, renewEditor] = useState(0);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const draftRef = useRef<ReturnType<typeof createDraft> | null>(null);
  const [formatNote, setFormatNote] = useState<{ ok: boolean; text: string } | null>(null);
  const dark = useIsDark();
  const traceRef = useRef<TraceHandle>(null);
  const cmRef = useRef<ReactCodeMirrorRef>(null);
  // Resizable panes (sizes remembered per viewer; double-click a handle to reset).
  const taskRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLElement>(null);
  const paneRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const testRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const [wrap, setWrap] = usePreference('blockfall-wrap', true, isBoolean);
  const [textSize, setTextSize] = usePreference('blockfall-editor-size', 14, isCodeSize);
  const follow = useRef<(text: string) => boolean>(() => false);
  const [building, setBuilding] = useState(false);
  const [activeLine, setActiveLine] = useState(1);
  const [runtime, setRuntime] = useState<string | null>(null);
  const [runtimeSource, atRuntime] = useState<Place>();
  const [previewInput, lastBuild] = useState<Files>();
  const previewCurrent = files === previewInput;
  const problem = previewCurrent ? (previewErrors?.[0] ?? runtimeSource) : undefined;
  const mark = problem?.file === active ? problem?.line : undefined;
  const [previewLog, setPreviewLog] = useState<RunOutput['logs']>([]);
  const work = useWorkbench(!!task?.preview);
  const history = useRef(new Map<string, { json: object; top: number; left: number }>());
  const [leftW, setLeftW] = usePaneSize('task-left', { min: 280, max: 1100 });
  const [bottomH, setBottomH] = usePaneSize('bottom-panel', { min: 90, max: 1200 });
  const { data: curriculum, refresh, neighbors, reviewTopic } = useCurriculum();
  const filesRef = useRef(files);
  filesRef.current = files;
  const activeRef = useRef(active);
  activeRef.current = active;
  const readonlyRef = useRef<Set<string>>(new Set());
  const reviewCycle = useRef<string | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    let dispose = () => {};
    api.item<TaskData>(itemKey, review).then(
      (t) => {
        if (cancelled) return;
        if (t.locked) {
          setTask(t);
          return;
        }
        let storage: Storage | undefined;
        try {
          storage = localStorage;
        } catch {
          /* Browser storage may be disabled. */
        }
        const draft = createDraft({
          initial: t.files,
          readonly: t.readonly,
          storage,
          key:
            (runId === 'main' ? '' : 'run:' + runId + ':') +
            'forge-draft:' +
            itemUrl(itemKey, review) +
            (t.reviewCycle ?? ''),
          save: (files, version) => api.save(itemKey, files, version, review ? t.reviewCycle : false),
        });
        draftRef.current = draft;
        const unsubscribe = draft.subscribe((state) => {
          filesRef.current = state.files;
          setFiles(state.files);
          setSaved(state.saved);
          setSaveError(state.error);
        });
        const leave = beforeNavigate(() => draft.flush());
        const unload = onUnloadFlush(
          () =>
            draft.beacon((files, version) => {
              navigator.sendBeacon(
                runUrl(itemUrl(itemKey, review) + '/save'),
                new Blob([JSON.stringify(saveBody(files, version, review ? t.reviewCycle : false))], {
                  type: 'application/json',
                }),
              );
            }),
          () => !draft.state().saved,
        );
        dispose = () => {
          leave();
          unload();
          unsubscribe();
          void draft.flush().catch(() => {}); // Covers a non-router unmount; the local draft remains on failure.
          draft.dispose();
        };
        reviewCycle.current = t.reviewCycle;
        setTask(t);
        const focus = t.focus.filter((f) => f in t.files);
        const part = t.parts?.[steps.restored];
        const where = part && partTarget(part, filesRef.current);
        const first =
          where?.place.file ??
          focus[0] ??
          Object.keys(t.files).find((p) => !t.readonly.includes(p)) ??
          Object.keys(t.files)[0];
        if (where) pendingPart.current = where.place;
        setOpenTabs(focus.length ? focus : [first]);
        setActive(first);
        draft.start();
      },
      (error) => {
        if (!cancelled) setActionError(error.message);
      },
    );
    return () => {
      cancelled = true;
      dispose();
    };
  }, [itemKey, review, loadAttempt]);

  const changeFiles = (next: Files) => draftRef.current?.edit(next);
  // A fresh listener makes CodeMirror reconfigure, even on cursor movement.
  const editActive = useCallback(
    (value: string) => draftRef.current?.edit({ ...filesRef.current, [active]: value }),
    [active],
  );
  const trackLine = useCallback((update: ViewUpdate) => {
    if (update.selectionSet || update.docChanged)
      setActiveLine(update.state.doc.lineAt(update.state.selection.main.head).number);
  }, []);

  const readonly = useMemo(() => new Set(task?.readonly ?? []), [task]);
  readonlyRef.current = readonly;

  useEffect(() => {
    if (!formatNote) return;
    const t = setTimeout(() => setFormatNote(null), formatNote.ok ? 1500 : 5000);
    return () => clearTimeout(t);
  }, [formatNote]);

  /** Prettier-format the open file (no-op for read-only or unsupported files). */
  const formatActive = useCallback(async (quiet = false) => {
    const path = activeRef.current;
    const view = cmRef.current?.view;
    if (!view || !path || readonlyRef.current.has(path) || !canFormat(path)) return;
    const r = await formatView(view, path);
    if (!r.ok) setFormatNote({ ok: false, text: `Couldn't format: ${r.error}` });
    else if (!quiet || r.changed)
      setFormatNote({ ok: true, text: r.changed ? 'formatted' : 'already formatted' });
  }, []);

  // Stable per file: a new array each render would make CodeMirror reconfigure (and reparse) constantly.
  const extensions = useMemo(() => {
    const base = editorExtensions(active, dark, () => void formatActive());
    base.push(
      previewMarker,
      sourceNavigation((text) => follow.current(text)),
    );
    if (wrap) base.push(EditorView.lineWrapping);
    base.push(
      EditorView.contentAttributes.of({
        'aria-label': active,
        'aria-readonly': String(readonly.has(active)),
        tabindex: '0',
      }),
    );
    return base;
  }, [active, dark, formatActive, readonly, wrap]);

  useEffect(() => {
    const view = cmRef.current?.view;
    if (view) view.dispatch({ effects: markErrorLine.of(mark) });
  }, [active, mark, work.code]);

  const saveNow = useCallback(async () => {
    await formatActive(true);
    const view = cmRef.current?.view;
    const path = activeRef.current;
    // Read the editor directly: state from the format's onChange hasn't re-rendered into filesRef yet.
    const files =
      view && path && !readonlyRef.current.has(path)
        ? { ...filesRef.current, [path]: view.state.doc.toString() }
        : filesRef.current;
    draftRef.current?.edit(files);
    await draftRef.current?.flush().catch(() => {});
  }, [formatActive, itemKey]);
  const focus = useMemo(() => new Set(task?.focus ?? []), [task]);

  const rememberEditor = useCallback(() => {
    const view = cmRef.current?.view;
    if (!view || !activeRef.current) return;
    history.current.set(activeRef.current, {
      json: view.state.toJSON(stateFields),
      top: view.scrollDOM.scrollTop,
      left: view.scrollDOM.scrollLeft,
    });
  }, []);
  const openFile = useCallback(
    (path: string) => {
      if (path !== activeRef.current) rememberEditor();
      setOpenTabs((tabs) => (tabs.includes(path) ? tabs : [...tabs, path]));
      work.setPicker(false);
      setActive(path);
    },
    [rememberEditor, work.setPicker],
  );
  const closeTab = (path: string) => {
    const next = openTabs.filter((t) => t !== path);
    if (!next.length) return;
    if (active === path) {
      rememberEditor();
      setActive(next[Math.min(next.length - 1, openTabs.indexOf(path))]);
    }
    setOpenTabs(next);
  };
  useEffect(() => {
    tabsRef.current
      ?.querySelector('[aria-current=true]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [active, work.code]);
  useEffect(() => {
    if (testRef.current) testRef.current.scrollTop = 0;
  }, [testOut, bottomTab, runOut]);
  // Tab switches create a new editor. Apply the new selection after it mounts,
  // or in the current editor once its mobile pane has been made visible.
  const target = useRef<Place | null>(null);
  const pendingPart = useRef<Place | null>(null);
  function showPart(view: EditorView, path: string) {
    const step = pendingPart.current;
    if (!work.code || !step || path !== step.file) return;
    pendingPart.current = null;
    target.current = step;
    finishJump(view, path, false);
  }
  useLayoutEffect(() => {
    if (active && cmRef.current?.view) showPart(cmRef.current.view, active);
  }, [work.code, active]);
  const [trail, remember] = useState<Place[]>([]);
  function finishJump(view: EditorView, path: string, focus = true) {
    const e = target.current;
    if (!e || e.file !== path) return;
    target.current = null;
    if (e.line) {
      const line = view.state.doc.line(Math.max(1, Math.min(e.line, view.state.doc.lines)));
      const anchor = Math.min(line.to, line.from + Math.max(0, e.column ?? 0));
      view.dispatch({
        selection: { anchor, head: Math.min(line.to, anchor + (e.length ?? 0)) },
        effects: EditorView.scrollIntoView(line.from, { y: 'center' }),
      });
    }
    if (focus) view.focus();
  }
  const jumpTo = (e: Place, back = false) => {
    if (!Object.hasOwn(filesRef.current, e.file)) return;
    pendingPart.current = null;
    const from = cmRef.current?.view?.state;
    if (!back && from && activeRef.current) {
      const sel = from.selection.main;
      const line = from.doc.lineAt(sel.from);
      const column = sel.from - line.from;
      if (e.file !== activeRef.current || (e.line && (e.line !== line.number || e.column !== column))) {
        const last = {
          file: activeRef.current,
          line: line.number,
          column,
          length: Math.min(sel.to, line.to) - sel.from,
        };
        remember((t) => [...t.slice(-39), last]);
      }
    }
    target.current = e;
    if (!work.code) work.showEditor();
    if (work.code && e.file === activeRef.current && cmRef.current?.view) {
      work.setPicker(false);
      if (work.picker) {
        // A modal makes the editor inert until React has closed the dialog.
        requestAnimationFrame(() => {
          if (cmRef.current?.view) finishJump(cmRef.current.view, e.file);
        });
      } else finishJump(cmRef.current.view, e.file);
      return;
    }
    openFile(e.file);
    requestAnimationFrame(() => {
      const view = cmRef.current?.view;
      if (view) finishJump(view, activeRef.current);
    });
  };
  const canFollow = !!task?.example && focus.has(active) && /\.[cm]?js$/.test(active);
  function traceLine() {
    const state = cmRef.current?.view?.state;
    if (!state || !canFollow) return;
    const line = state.doc.lineAt(state.selection.main.head).number;
    traceRef.current?.follow({ locations: [{ file: active, line }] });
  }
  const previous = trail.at(-1);
  function jumpBack() {
    if (!previous) return;
    remember((t) => t.slice(0, -1));
    jumpTo(previous, true);
  }
  function findInProject() {
    const state = cmRef.current?.view?.state;
    const at = state?.selection.main;
    const range = at?.empty ? state?.wordAt(at.head) : at;
    const text =
      range && state && range.to - range.from <= 100 ? state.sliceDoc(range.from, range.to).trim() : '';
    work.setPicker({ mode: 'Find text', term: text.includes('\n') ? '' : text });
  }
  // Index the supplied brief once. Resolve the actual line again on click
  // so an edit above a declaration never sends the reader to the old line.
  const outline = useMemo(
    () => projectLinks(task?.files ?? {}, task?.focus ?? []),
    [task?.files, task?.focus],
  );
  const liveTarget = (name: string, from?: string) =>
    projectLinks(filesRef.current, task?.focus ?? [])(name, from);
  follow.current = (text) => {
    if (!text) return false;
    const location = liveTarget(text, activeRef.current);
    if (!location) return false;
    jumpTo(location);
    return true;
  };
  const sourceLinks = {
    find: outline,
    go(place: Place) {
      jumpTo((place.name && liveTarget(place.name, place.file)) || { file: place.file });
    },
  };
  const steps = useSteps(review ? null : [runId, 'main', itemKey].join(':'), task?.parts, (part) => {
    const where = partTarget(part, filesRef.current);
    if (!where) return;
    setLeftTab('brief');
    if (work.mobile && !work.code && !work.reader.detached) {
      pendingPart.current = where.place;
      openFile(part.file);
    } else jumpTo(where.place);
    if (where.missing) setFormatNote({ ok: true, text: 'Add ' + part.symbol + ' in ' + part.file });
  });
  const todo = () => {
    if (steps.parts.length) return steps.next();
    const destination = nextTodo(filesRef.current, task?.focus ?? [], activeRef.current, activeLine);
    if (destination) jumpTo(destination);
    else setFormatNote({ ok: true, text: 'No TODO comments in the drill files' });
  };
  function lookUp() {
    const state = cmRef.current?.view?.state;
    const at = state?.selection.main;
    const range = at?.empty ? state?.wordAt(at.head) : at;
    const text =
      range && state && range.to - range.from <= 80 ? state.sliceDoc(range.from, range.to).trim() : '';
    requestSearch(/^[\p{L}_$][\p{L}\d _$.()-]*$/u.test(text) && !/^sk-/i.test(text) ? text : '');
  }

  /** Bundle the learner's files with the task's preview page. One build at a time; the newest edit wins. */
  const buildPreview = useCallback(async () => {
    const state = previewBuild.current;
    if (state.running) {
      state.again = true;
      return;
    }
    state.running = true;
    setBuilding(true);
    try {
      do {
        state.again = false;
        const input = filesRef.current;
        const r = await api.preview(itemKey, input, review ? reviewCycle.current : false);
        if (input !== filesRef.current) continue;
        lastBuild(input);
        atRuntime(undefined);
        setRuntime(null);
        if (r.ok) {
          setPreviewLog([]);
          setPreviewUrl(r.url);
          setPreviewErrors(null);
        } else setPreviewErrors(r.compileErrors ?? []);
      } while (state.again);
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      state.running = false;
      setBuilding(false);
    }
  }, [itemKey, review]);

  // Live preview: every pause in typing rebuilds it, so the canvas follows the code.
  const hasPreview = !!task?.preview && !task.locked;
  useEffect(() => {
    if (!hasPreview) return;
    const timer = setTimeout(() => void buildPreview(), 450);
    return () => clearTimeout(timer);
  }, [hasPreview, files, buildPreview]);

  // Only the active iframe may append to this drill's console. A previous build can
  // still have a queued message when a learner types or moves the preview.
  useLayoutEffect(() => {
    if (!previewUrl) return;
    const owner = frameRef.current?.ownerDocument.defaultView;
    if (!owner || previewErrors) return;
    const current = new URL(previewUrl, location.href).searchParams.get('v');
    let live = true;
    const receive = (e: MessageEvent) => {
      if (
        e.origin !== location.origin ||
        e.source !== frameRef.current?.contentWindow ||
        e.data?.build !== current
      )
        return;
      const { level, text } = e.data;
      if (typeof text !== 'string' || !['log', 'warn', 'error', 'info', 'crash'].includes(level)) return;
      if (level === 'crash') {
        setRuntime(text.slice(0, 1000));
        const loop = text.match(/^The loop at line (\d+) of (\S+) ran for/);
        const point = e.data.point;
        if (loop && Object.hasOwn(filesRef.current, loop[2]))
          atRuntime({ file: loop[2], line: Number(loop[1]) });
        else if (point && Number.isSafeInteger(point.line) && Number.isSafeInteger(point.column)) {
          void api
            .previewLine(previewUrl, point.line, point.column)
            .then((where) => {
              if (live && where && Object.hasOwn(filesRef.current, where.file)) atRuntime(where);
            })
            .catch(() => {
              /* The original error still appears if this build expired. */
            });
        }
      }
      const entry = { text: text.slice(0, 2000), level: level === 'crash' ? 'error' : level };
      setPreviewLog((log) => [...log.slice(-149), entry]);
    };
    owner.addEventListener('message', receive);
    return () => {
      live = false;
      owner.removeEventListener('message', receive);
    };
  }, [previewUrl, previewErrors, work.win.detached, experiment]);

  const run = async () => {
    if (!task || task.locked || busy) return;
    setBusy('run');
    setActionError(null);
    try {
      await draftRef.current?.flush();
      if (task.preview) {
        work.showPreview();
        await buildPreview();
      } else {
        work.showResults();
        setBottomTab('console');
        setRunOut(await api.run(itemKey, filesRef.current, review ? task.reviewCycle : false));
      }
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const submit = async () => {
    if (!task || task.locked || busy) return;
    setBusy('submit');
    setActionError(null);
    setBottomTab('tests');
    work.showResults();
    try {
      await draftRef.current?.flush();
      const posted = filesRef.current;
      const out = await api.submit(itemKey, posted, review ? task.reviewCycle : false);
      if (out.versionWarning) setActionError(out.versionWarning);
      submittedFiles(posted);
      setTestOut(out);
      reactToWork(out.ok);
      setTask((t) =>
        t
          ? {
              ...t,
              reviewOutcome: out.reviewOutcome,
              attempts: out.attempts ?? t.attempts,
              solutionAvailable: !!out.solutionAvailable,
              status: out.ok ? 'passed' : t.status,
            }
          : t,
      );
      if (out.firstPass && !review) {
        setCelebrate(true);
        setMilestone(milestones[itemKey] ?? null);
      }
      if (out.ok) void refresh();
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        !task ||
        task.locked ||
        e.defaultPrevented ||
        e.isComposing ||
        document.querySelector('dialog[open]') ||
        (e.target as Element)?.closest?.('.tutor-window,.call-dock,.file-picker,.mentor-panel')
      )
        return;
      if (
        canFollow &&
        e.altKey &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.shiftKey &&
        e.key === 'Enter' &&
        (e.target as Element)?.closest?.('.cm-content')
      ) {
        e.preventDefault();
        traceLine();
        return;
      }
      if (!(e.ctrlKey || e.metaKey)) return;
      if (e.key.toLowerCase() === 'k' && !e.shiftKey && (e.target as Element)?.closest?.('.cm-host')) {
        e.preventDefault();
        lookUp();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (e.shiftKey) void submit();
        else void run();
      } else if (e.key === '.' && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        todo();
      } else if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        void saveNow();
      } else if (e.key.toLowerCase() === 'p' && !e.shiftKey) {
        e.preventDefault();
        work.setPicker({ mode: 'Files' });
      } else if (e.key.toLowerCase() === 'f' && e.shiftKey && !e.altKey) {
        e.preventDefault();
        findInProject();
      } else if (e.key.toLowerCase() === 'j' && !e.shiftKey) {
        e.preventDefault();
        if (work.output && work.code) work.setOutput(false);
        else work.showResults();
      }
    };
    // These are workbench shortcuts. Some have a different built-in editor
    // meaning (such as adding a line on Ctrl+Enter). Only intercept our own.
    function inEditor(e: KeyboardEvent) {
      if (!(e.target as Element)?.closest?.('.cm-content') || e.defaultPrevented) return;
      onKey(e);
      if (e.defaultPrevented) e.stopPropagation();
    }
    document.addEventListener('keydown', inEditor, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', inEditor, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [run, submit, saveNow]);

  useEffect(() => {
    if (!review || !task?.reviewCycle) return;
    reviewTopic({ key: itemKey, cycle: task.reviewCycle });
    return () => reviewTopic(null);
  }, [review, itemKey, task?.reviewCycle, reviewTopic]);
  useEffect(() => {
    if (!task || task.locked) return;
    const subject = review && task.reviewCycle ? reviewKey(itemKey, task.reviewCycle) : itemKey;
    return registerReader({
      key: subject,
      find: outline,
      go: jumpTo,
      read(quiet) {
        const state = cmRef.current?.view?.state;
        const range = state?.selection.main;
        let cursor = '';
        if (work.code && state && range) {
          const first = state.doc.lineAt(range.from);
          const last = state.doc.lineAt(range.to);
          const start = first.number + ':' + (range.from - first.from + 1);
          cursor = range.empty
            ? 'Line ' + start
            : 'Selection ' + start + '–' + last.number + ':' + (range.to - last.from + 1);
        }
        const preview = work.preview || work.win.detached;
        const reading = (work.brief || work.reader.detached) && leftTab === 'lesson';
        const hint =
          (work.brief || work.reader.detached) &&
          leftTab === 'hints' &&
          briefRef.current?.querySelector<HTMLElement>('[data-hint]');
        const panels = [
          (work.brief || work.reader.detached) && leftTab,
          work.reader.detached && 'brief in second window',
          work.code && 'editor',
          preview && (experiment ? 'frame lab' : 'live preview'),
          work.win.detached && 'preview in second window',
          work.output && work.code && bottomTab,
        ]
          .filter(Boolean)
          .join(', ');
        const err =
          (previewCurrent ? previewErrors?.[0] : undefined) ??
          (!stale ? testOut?.compileErrors?.[0] : undefined);
        const first = testOut?.results.find((t) => !t.passed);
        const detail =
          work.output && bottomTab === 'tests'
            ? testRef.current?.querySelector<HTMLElement>('.test-detail')?.parentElement
            : undefined;
        const current = detail ? testOut?.results[Number(detail.dataset.testIndex)] : undefined;
        return {
          ...((work.brief || work.reader.detached) && leftTab === 'brief'
            ? readBrief(subject, briefRef.current, quiet)
            : {}),
          ...(reading ? readReference(subject, briefRef.current, quiet) : {}),
          ...((work.brief || work.reader.detached) && leftTab === 'brief' && steps.parts[steps.at]
            ? { section: 'Drill step ' + (steps.at + 1) + ' · ' + steps.parts[steps.at].title }
            : {}),
          ...((work.brief || work.reader.detached) && leftTab === 'solution'
            ? readSolution(subject, briefRef.current, quiet)
            : {}),
          ...(hint ? { section: 'Hint ' + hint.dataset.hint + ' · ' + hint.getAttribute('aria-label') } : {}),
          key: subject,
          panels,
          file: work.code ? active : undefined,
          cursor,
          preview: preview ? readPreview(paneRef.current, quiet) : undefined,
          error:
            previewCurrent && runtime
              ? (runtimeSource ? runtimeSource.file + ' line ' + runtimeSource.line + ' · ' : '') + runtime
              : err
                ? err.file + ' line ' + err.line + ' · ' + err.text
                : stale
                  ? undefined
                  : testOut?.crashed?.message,
          checks: testOut
            ? testOut.results.filter((t) => t.passed).length +
              '/' +
              testOut.results.length +
              ' at last submit' +
              (stale ? ' · edited since' : '') +
              (current ? ' · Reading ' + current.name : first ? ' · First failure ' + first.name : '')
            : undefined,
        };
      },
    });
  });

  async function withFeedback(action: () => Promise<void>) {
    setActionError(null);
    try {
      await action();
    } catch (error) {
      setActionError((error as Error).message);
    }
  }
  const retryLoad = () => {
    setActionError(null);
    setLoadAttempt((n) => n + 1);
  };
  if (!task)
    return actionError ? (
      <div className="callout caution" role="alert">
        {actionError}{' '}
        <button className="btn" onClick={retryLoad}>
          Retry
        </button>
      </div>
    ) : null;
  const { next } = neighbors(itemKey);

  if (task.locked) {
    const after = curriculum?.modules.find((m) => m.hunt?.key === task.key)?.items.at(-1);
    const predecessor = curriculum?.modules
      .flatMap((mod) => mod.items)
      .find(
        (item) =>
          item.workspace === (after?.workspace ?? task.workspace) &&
          item.step !== undefined &&
          item.step <= (after?.step ?? (task.step ?? 0) - 1) &&
          !item.locked &&
          item.status !== 'passed',
      );
    return (
      <div className="locked-screen card">
        <Icon name={after ? 'bug' : 'lock'} size={24} />
        <h2>{after ? task.title : 'Finish the previous drill'}</h2>
        {after ? (
          <>
            <p>{task.summary}</p>
            <p>
              This optional bug hunt opens when you pass <strong>{after.title}</strong>. You’ll work on a
              separate copy of the game.
            </p>
          </>
        ) : (
          <p>This drill builds on the game code you write in the previous one.</p>
        )}
        {predecessor && (
          <p>
            <CourseLink href={`/learn/${predecessor.key}`}>Continue with {predecessor.title} →</CourseLink>
          </p>
        )}
        <button
          className="btn"
          onClick={() =>
            withFeedback(async () => {
              if (
                !confirm(
                  'Unlock every drill? Earlier drills you skipped will use the reference solution as their starting point.',
                )
              )
                return;
              await api.settings({ unlockAll: true });
              await refresh();
              setTask(null);
              retryLoad();
            })
          }
        >
          Unlock all drills anyway
        </button>
        {actionError && <p role="alert">{actionError}</p>}
      </div>
    );
  }

  const isRO = readonly.has(active);
  const compact = work.mobile;
  const focused = work.solo === 'code' && !compact;
  const tests = testOut?.results ?? [];
  const issue = previewCurrent && (previewErrors?.[0] || runtime);
  const briefActive = work.brief || work.reader.detached;
  const previewActive = work.preview || work.win.detached;
  const hasLogs = task.preview ? previewLog.length > 0 : !!runOut?.logs.length;
  const paneClass = (on: boolean) => 'pane-choice' + (on ? ' selected' : '');
  const savedTab = history.current.get(active);
  const log: RunOutput | null = !task.preview
    ? runOut
    : previewLog.length || previewErrors
      ? {
          mode: 'run',
          ok: !issue,
          ms: 0,
          logs: previewLog,
          results: [],
          compileErrors: previewErrors ?? undefined,
        }
      : null;
  const openResults = (name: BottomTab) => {
    if (bottomTab === name && work.output) work.setOutput(false);
    else {
      setBottomTab(name);
      work.showResults();
    }
  };
  const requestHelp = () => {
    const view = cmRef.current?.view;
    if (!view) return;
    const selection = view.state.selection.main;
    const first = view.state.doc.lineAt(selection.from).number;
    const last = view.state.doc.lineAt(selection.to).number;
    const where = first === last ? 'line ' + first : `lines ${first}–${last}`;
    askTutor(`Help me reason through ${where} in ${active}. Ask me one question before suggesting a change.`);
  };
  const restore = (patch: Files) => {
    // Drop stale CodeMirror documents too, including hidden tabs.
    const changed = Object.keys(patch);
    for (const path of changed) history.current.delete(path);
    if (changed.includes(activeRef.current)) renewEditor((n) => n + 1);
    changeFiles({ ...filesRef.current, ...patch });
    showVersions(false);
    const path = changed.includes(activeRef.current) ? activeRef.current : changed[0];
    if (!work.code) work.showEditor();
    if (path && path !== activeRef.current) openFile(path);
    setFormatNote({
      ok: true,
      text: changed.length === 1 ? 'Restored ' + path : 'Restored ' + changed.length + ' files',
    });
    void draftRef.current?.flush().catch(() => {
      /* The normal retry prompt stays visible. */
    });
  };
  const reset = () =>
    withFeedback(async () => {
      const detail = review
        ? 'You will lose your changes to this review file.'
        : 'Your current code will be kept in Versions under “Before last restore”.';
      if (!confirm(`Reset ${active} to its starting code? ${detail}`)) return;
      const here = filesRef.current;
      const r = await api.reset(itemKey, active, review ? task.reviewCycle : false);
      if (r.content === here[r.path]) return;
      if (!review) await api.keep(itemKey, here, 'backup');
      if (here !== filesRef.current)
        throw new Error('The file changed during reset. Check it and try again.');
      restore({ [r.path]: r.content });
    });

  return (
    <div className="workbench">
      {versions && !review && (
        <Versions
          task={task}
          active={active}
          files={files}
          close={() => showVersions(false)}
          restore={restore}
        />
      )}
      {milestone && <Milestone milestone={milestone} onClose={closeMilestone} />}
      {work.picker && (
        <FilePicker
          initial={work.picker}
          files={files}
          active={active}
          readonly={readonly}
          focus={focus}
          onOpen={jumpTo}
          onClose={() => work.setPicker(false)}
        />
      )}
      <div className="editor-bar">
        <div className="pane-choices" role="group" aria-label="Workspace layout">
          <button
            className={paneClass(briefActive)}
            aria-pressed={briefActive}
            onClick={() => work.choose('brief')}
            title={work.reader.detached ? 'Focus brief window' : compact ? 'Read the brief' : 'Toggle brief'}
          >
            <Icon name={work.reader.detached ? 'detach' : 'book'} size={15} />
            Brief
          </button>
          <button
            className={paneClass(compact ? work.code : focused)}
            aria-pressed={compact ? work.code : focused}
            title={compact ? 'Edit your code' : focused ? 'Return to split view' : 'Focus on code'}
            onClick={() => work.choose('code')}
          >
            <Icon name={focused ? 'shrink' : 'code'} size={16} />
            {compact ? 'Code' : focused ? 'Split' : 'Focus'}
          </button>
          {task.preview && (
            <button
              className={paneClass(previewActive)}
              aria-pressed={previewActive}
              onClick={() => work.choose('preview')}
              title={work.win.detached ? 'Focus preview window' : 'Toggle live preview'}
            >
              <Icon name={work.win.detached ? 'detach' : 'monitor'} size={15} />
              {compact ? 'Play' : 'Preview'}
              {issue && <i className="issue-dot" aria-label="Preview error" />}
            </button>
          )}
        </div>
        <div className="spacer" />
        {review ? (
          <span className={'save-state' + (saveError ? ' bad' : '')} role="status">
            {saveError ? 'Unsaved' : saved ? 'Saved' : 'Saving…'}
          </span>
        ) : (
          <button
            className={'save-state version-open' + (saveError ? ' bad' : '')}
            aria-label={(saveError ? 'Unsaved' : saved ? 'Saved' : 'Saving…') + ' · Code versions'}
            title="Save, compare or restore code"
            onClick={() => showVersions(true)}
            disabled={!!busy}
          >
            <Icon name="bookmark" size={14} />
            <span role="status">{saveError ? 'Unsaved' : saved ? 'Saved' : 'Saving…'}</span>
          </button>
        )}
        {formatNote && (
          <span role="status" className={'format-note' + (formatNote.ok ? '' : ' bad')}>
            {formatNote.text}
          </span>
        )}
        <button
          className="btn small run-btn"
          onClick={run}
          disabled={!!busy}
          aria-label={task.preview ? 'Restart preview' : 'Run playground'}
          title={task.preview ? 'Restart preview · Ctrl + Enter' : 'Run · Ctrl + Enter'}
        >
          {busy === 'run' ? (
            <span className="spinner" />
          ) : (
            <Icon name={task.preview ? 'refresh' : 'play'} size={15} />
          )}
          <span>{task.preview ? 'Restart' : 'Run'}</span>
        </button>
        <button
          className="btn small primary submit-btn"
          onClick={submit}
          disabled={!!busy}
          title="Run tests · Ctrl + Shift + Enter"
        >
          {busy === 'submit' ? <span className="spinner" /> : <Icon name="check" size={16} />} Submit
        </button>
        {!review && task.status === 'passed' && next && (
          <button
            className="btn small ok next-btn"
            title={next.title}
            aria-label="Next"
            onClick={() => navigate(`/learn/${next.key}`)}
          >
            <span>Next</span>
            <Icon name="right" size={15} />
          </button>
        )}
      </div>
      {(saveError || actionError) && (
        <div className="callout caution" role="alert">
          {saveError || actionError}{' '}
          {saveError && (
            <button className="btn small" onClick={() => void draftRef.current?.flush().catch(() => {})}>
              Retry save
            </button>
          )}
        </div>
      )}
      <div
        ref={taskRef}
        className={
          'task' +
          (task.preview ? ' has-preview' : '') +
          (work.brief ? ' show-brief' : '') +
          (work.code ? ' show-code' : '') +
          (work.preview ? ' show-preview' : '')
        }
        style={
          {
            '--left-w': leftW ? `${leftW}px` : undefined,
            '--preview-w': previewW ? `${previewW}px` : undefined,
          } as React.CSSProperties
        }
      >
        <div className="brief-slot" hidden={!work.brief}>
          {work.reader.render(
            <BriefPane
              ref={briefRef}
              task={task}
              files={files}
              active={active ?? ''}
              jump={jumpTo}
              review={review}
              leftTab={leftTab}
              setLeftTab={setLeftTab}
              sourceLinks={sourceLinks}
              work={work}
              plan={steps}
            />,
          )}
        </div>
        {work.brief && work.code && (
          <Splitter
            className="brief-splitter"
            axis="x"
            label="Resize brief and editor"
            onDrag={(x) => setLeftW(x - taskRef.current!.getBoundingClientRect().left)}
            onReset={() => setLeftW(null)}
          />
        )}
        <section
          className={'task-right' + (work.output ? ' output-open' : '')}
          hidden={!work.code}
          aria-label="JavaScript editor"
          ref={rightRef}
          style={{ '--bottom-h': bottomH ? `${bottomH}px` : undefined } as React.CSSProperties}
        >
          <div className="editor-pane">
            <div className="tab-strip">
              <button
                className="files-toggle icon-btn"
                aria-label="Project files"
                title="Find a project file · Ctrl + P"
                onClick={() => work.setPicker({ mode: 'Files' })}
              >
                <Icon name="folder" />
              </button>
              {previous && (
                <button
                  className="icon-btn files-back"
                  aria-label="Back to previous location"
                  title={'Back to ' + previous.file + ' · ' + previous.line}
                  onClick={jumpBack}
                >
                  <Icon name="left" size={16} />
                </button>
              )}
              <div className="file-tabs" ref={tabsRef}>
                {openTabs.map((p) => {
                  const collides = openTabs.some((q) => p !== q && shortName(p) === shortName(q));
                  return (
                    <div key={p} className={'file-tab' + (p === active ? ' active' : '')}>
                      <button
                        className="file-name"
                        onClick={() => openFile(p)}
                        aria-current={p === active}
                        title={p + ' · ' + fileRole(readonly.has(p), focus.has(p))}
                      >
                        {readonly.has(p) ? (
                          <Icon name="lock" size={13} />
                        ) : focus.has(p) ? (
                          <span className="focus-dot" />
                        ) : null}
                        {collides ? p : shortName(p)}
                      </button>
                      {openTabs.length > 1 && (
                        <button className="tab-close" aria-label={`Close ${p}`} onClick={() => closeTab(p)}>
                          <Icon name="close" size={14} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="drill-tools">
                <button
                  className="icon-btn"
                  title="Editor tools and shortcuts"
                  aria-label="Editor tools"
                  aria-expanded={work.tools}
                  onClick={() => work.setTools(!work.tools)}
                >
                  <Icon name="more" size={19} />
                </button>
                {work.tools && (
                  <DrillMenu
                    trace={canFollow ? traceLine : undefined}
                    findInProject={findInProject}
                    versions={!review && !busy ? () => showVersions(true) : undefined}
                    todo={todo}
                    size={textSize}
                    resize={setTextSize}
                    wrap={wrap}
                    toggleWrap={() => setWrap(!wrap)}
                    onDismiss={() => work.setTools(false)}
                    format={!isRO && canFormat(active) ? () => void formatActive() : undefined}
                    reset={isRO ? undefined : reset}
                    ask={requestHelp}
                    lookup={lookUp}
                    showAnswers={() => {
                      work.showBrief();
                      setLeftTab('hints');
                    }}
                  />
                )}
              </div>
            </div>
            {isRO && (
              <div className="provided-note">
                <Icon name="lock" size={13} /> Provided for reference · Read-only
              </div>
            )}
            <div className="cm-host" style={{ fontSize: textSize + 'px' }}>
              {active && (
                <CodeMirror
                  key={active + '-' + restored}
                  ref={cmRef}
                  value={files[active] ?? ''}
                  height="100%"
                  theme={dark ? oneDarkTheme : 'light'}
                  extensions={extensions}
                  editable={!isRO}
                  readOnly={isRO}
                  onChange={editActive}
                  initialState={savedTab ? { json: savedTab.json, fields: stateFields } : undefined}
                  onCreateEditor={(view) => {
                    setActiveLine(view.state.doc.lineAt(view.state.selection.main.head).number);
                    if (savedTab) view.scrollDOM.scrollTo(savedTab.left, savedTab.top);
                    if (target.current?.file === active || pendingPart.current?.file === active)
                      requestAnimationFrame(() => {
                        if (cmRef.current?.view !== view) return;
                        showPart(view, active);
                        finishJump(view, active);
                      });
                  }}
                  onUpdate={trackLine}
                  basicSetup={editorOptions}
                  indentWithTab={false}
                />
              )}
            </div>
          </div>
          {work.output && (
            <Splitter
              className="output-splitter"
              axis="y"
              label="Resize output panel"
              onDrag={(y) => setBottomH(rightRef.current!.getBoundingClientRect().bottom - y)}
              onReset={() => setBottomH(null)}
            />
          )}
          <div className="bottom-panel">
            <div className="tabs">
              <button
                className={'tab' + (work.output && bottomTab === 'console' ? ' active' : '')}
                onClick={() => openResults('console')}
                aria-expanded={work.output && bottomTab === 'console'}
              >
                <Icon name="terminal" size={14} /> Console{' '}
                {hasLogs && <span className="count">{log?.logs.length}</span>}
              </button>
              <button
                className={'tab' + (work.output && bottomTab === 'tests' ? ' active' : '')}
                onClick={() => openResults('tests')}
                aria-expanded={work.output && bottomTab === 'tests'}
              >
                Tests
                {testOut && (
                  <span className="count" style={{ color: testOut.ok ? 'var(--ok)' : 'var(--bad)' }}>
                    {tests.length ? `${tests.filter((r) => r.passed).length}/${tests.length}` : '!'}
                  </span>
                )}
              </button>
              {task.example && (
                <Trace
                  ref={traceRef}
                  source={task.example}
                  scope={task.reviewCycle ? reviewKey(itemKey, task.reviewCycle) : itemKey}
                  files={files}
                  focus={task.focus}
                  jump={jumpTo}
                />
              )}
              <div className="spacer" />
              <span className="editor-line" title={active}>
                {active} · Ln {activeLine}
              </span>
              <button
                className="icon-btn tiny"
                title={work.output ? 'Collapse output' : 'Show output'}
                aria-label="Toggle output panel"
                onClick={() => work.setOutput(!work.output)}
              >
                <Icon name={work.output ? 'down' : 'up'} size={15} />
              </button>
            </div>
            {work.output && (
              <div className="bottom-scroll" ref={testRef} role="region" aria-label="Output">
                {bottomTab === 'console' && (
                  <ConsolePanel preview={!!task.preview} files={files} out={log} onJump={jumpTo} />
                )}
                {bottomTab === 'tests' &&
                  (busy === 'submit' ? (
                    <div className="empty" role="status">
                      Running checks…
                    </div>
                  ) : (
                    <TestsPanel
                      trace={
                        task.example
                          ? (locations) => traceRef.current?.follow({ locations, fromCheck: true })
                          : undefined
                      }
                      celebrate={celebrate}
                      files={files}
                      focus={task.focus}
                      stale={stale}
                      out={testOut}
                      onJump={jumpTo}
                    />
                  ))}
              </div>
            )}
          </div>
        </section>
        {task.preview && work.preview && work.code && (
          <Splitter
            className="preview-splitter"
            axis="x"
            label="Resize preview"
            onDrag={(x) => setPreviewW(taskRef.current!.getBoundingClientRect().right - x)}
            onReset={() => setPreviewW(null)}
          />
        )}
        {task.preview && (
          <div className="preview-slot" hidden={!work.preview}>
            {work.win.render(
              <section ref={paneRef} className="preview-pane" aria-label="Game preview">
                <div className="preview-head">
                  <span className={'live-dot' + (issue ? ' bad' : '')} />
                  {runtime && runtimeSource && previewCurrent && !building ? (
                    <button
                      className="preview-fault"
                      onClick={() => jumpTo(runtimeSource)}
                      title={
                        'Open ' + runtimeSource.file + ' · line ' + runtimeSource.line + ' in the editor'
                      }
                    >
                      {shortName(runtimeSource.file)}:{runtimeSource.line}
                    </button>
                  ) : (
                    <span className="preview-status">
                      {building
                        ? 'Building…'
                        : issue
                          ? 'Check code'
                          : experiment
                            ? 'Frame lab'
                            : 'Live preview'}
                    </span>
                  )}
                  <div className="spacer" />
                  {task.workspace === 'blockfall' && (task.step ?? -1) >= 2 && (
                    <button
                      className="icon-btn tiny lab-toggle"
                      aria-label={experiment ? 'Leave frame lab' : 'Open frame lab'}
                      aria-pressed={experiment}
                      disabled={!previewUrl}
                      title={
                        experiment
                          ? 'Leave this timeline and return to live play'
                          : 'Frame lab · slow motion, record and compare'
                      }
                      onClick={() => setExperiment(!experiment)}
                    >
                      <Icon name={experiment ? 'close' : 'film'} size={16} />
                      <span>{experiment ? 'Live' : 'Lab'}</span>
                    </button>
                  )}
                  {work.win.detached ? (
                    <button
                      className="icon-btn tiny"
                      onClick={work.win.attach}
                      aria-label="Return preview to Blockfall"
                      title="Return to the editor"
                    >
                      <Icon name="attach" size={15} />
                    </button>
                  ) : (
                    <>
                      {!compact && (
                        <button
                          className="icon-btn tiny"
                          onClick={() => work.expand('preview')}
                          aria-label="Expand or restore preview"
                          title={work.solo === 'preview' ? 'Restore workspace' : 'Expand preview'}
                        >
                          <Icon name={work.solo === 'preview' ? 'shrink' : 'expand'} size={15} />
                        </button>
                      )}
                      <button
                        className="icon-btn tiny"
                        title="Pop out preview in a new window"
                        aria-label="Pop out preview"
                        onClick={work.popOut}
                      >
                        <Icon name="detach" size={15} />
                      </button>
                    </>
                  )}
                </div>
                {work.win.blocked && (
                  <p className="popup-blocked" role="alert">
                    Allow pop-ups for Blockfall to open the preview in a new window.
                  </p>
                )}
                {previewErrors && (
                  <div className="preview-errors" role="status">
                    <b>Waiting for code that compiles</b>
                    {previewErrors.slice(0, 3).map((e, i) => (
                      <div key={i}>
                        <a className="where" href="#" onClick={(ev) => (ev.preventDefault(), jumpTo(e))}>
                          {e.file}
                          {e.line ? `:${e.line}` : ''}
                        </a>{' '}
                        {e.text}
                      </div>
                    ))}
                  </div>
                )}
                {experiment && previewUrl ? (
                  <FrameLab
                    archiveKey={review ? undefined : itemKey}
                    project={
                      previewCurrent && !previewErrors && !building
                        ? {
                            files,
                            focus: task.focus,
                            jump: jumpTo,
                            scope: task.reviewCycle ? reviewKey(itemKey, task.reviewCycle) : itemKey,
                          }
                        : undefined
                    }
                    url={previewUrl}
                    detached={work.win.detached}
                    visible={work.preview && !versions}
                  />
                ) : previewUrl ? (
                  <iframe className="preview-frame" ref={frameRef} src={previewUrl} title="Live preview" />
                ) : (
                  !previewErrors && <div className="empty">Building the preview…</div>
                )}
              </section>,
            )}
          </div>
        )}
      </div>
    </div>
  );
}
