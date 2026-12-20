import { DraftSketch, StudentMessage } from './MentorSketch';
import { MentorLibrary, type MentorDraft } from './MentorLibrary';
import { deskId, runUrl } from '../learningRun';
import { useProtectWork } from '../unloadGuard';
// This component owns a single conversation and media session across all window layouts.
import { createPortal } from 'react-dom';
import { flushEditors } from '../router';
import { Icon } from './Icon';
import { useEffect, useRef, useState } from 'react';
import { hasString, t, type StringKey } from '../i18n';
import { Markdown, SourceLinks } from './Markdown';
import { readView, mentorLinks } from './learnerView';
import { usePreference, isBoolean } from './preferences';
import { addDelta, cleanSpeech, type SpokenTurn } from '../../../shared/transcript';

type ProviderId = 'anthropic' | 'openai';
type Step = { kind: 'thinking' | 'note' | 'tool'; text: string };
interface Msg {
  role: 'user' | 'assistant';
  text: string;
  steps?: Step[];
  effort?: string;
  model?: string;
  cost?: number | null;
  error?: string;
  /** The error's code and vars from the server, so it shows in the current language. */
  errorCode?: string;
  errorVars?: Record<string, string>;
  /** On a learner message: the project step they had moved on to. */
  moved?: string;
  /** Token counts of the last request, for the cost line's tooltip. Not saved. */
  usage?: string;
  /** Said out loud in a voice call. */
  voice?: boolean;
}

/** A voice call as the server reports it. */
interface CallView {
  id: string;
  seconds: number;
  maxSeconds: number;
  voiceCost: number;
  voiceModel: string;
  backendCost: number | null;
  cost: number | null;
  backend: string;
  tools: string[];
  /** Snippets the mentor put in the panel, in order. */
  codes: string[];
  /** Set while the call waits for "keep going?": the cost it passed. */
  capAsk: number | null;
  askSeconds: number;
  /** The cost at which it asks next. */
  capAt: number;
  ended: string | null;
  error: ServerError | null;
}
interface Call {
  phase: 'connecting' | 'live' | 'ended';
  id?: string;
  /** What was said so far, from the call's data channel. Saved into the thread when it ends. */
  turns: SpokenTurn[];
  seconds: number;
  muted: boolean;
  view?: CallView;
  reason?: string;
  error?: string;
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Waits until the browser has gathered its network candidates, so the offer is complete. */
function iceGathered(pc: RTCPeerConnection, ms = 3000) {
  if (pc.iceGatheringState === 'complete') return Promise.resolve();
  return new Promise<void>((resolve) => {
    const done = () => {
      if (pc.iceGatheringState !== 'complete') return;
      pc.removeEventListener('icegatheringstatechange', done);
      resolve();
    };
    pc.addEventListener('icegatheringstatechange', done);
    setTimeout(resolve, ms);
  });
}

function endedText(reason: string | undefined, maxSeconds = 600) {
  const min = Math.round(maxSeconds / 60);
  switch (reason) {
    case 'limit':
      return t('mentor.voice.endedCap', { min });
    case 'cap':
      return t('mentor.voice.endedNoAnswer');
    case 'idle':
      return t('mentor.voice.endedIdle');
    case 'expired':
      return t('mentor.voice.endedExpired');
    case 'connection_lost':
      return t('mentor.voice.endedLost');
    default:
      return t('mentor.voice.ended');
  }
}
interface ProviderStatus {
  id: ProviderId;
  name: string;
  keyPlaceholder: string;
  hasKey: boolean;
  remembered: boolean;
  models: string[];
  defaultModel: string;
  efforts: string[];
  defaultEffort: string;
}
interface Status {
  provider: ProviderId;
  model: string;
  providers: ProviderStatus[];
  keystore: { kind: 'dpapi' | 'keychain' | 'none'; where: string };
  summaries: boolean;
  session: { cost: number; unknown: boolean; replies: number };
}

/** What the drawer is about: the open item, if any. */
export interface MentorItem {
  key: string;
  kind: 'lesson' | 'task';
  title: string;
  /** "Module 3 · Board resolver" or "Taskforge step 2 · Board resolver". */
  label: string;
  /** The thread: the item key, or project-<workspace> for a forge project. */
  scope: string;
}

const KEY_PAGES: Record<ProviderId, string> = {
  anthropic: 'console.anthropic.com',
  openai: 'platform.openai.com',
};

const STARTERS: Record<'task' | 'lesson', [StringKey, StringKey][]> = {
  task: [
    ['mentor.starter.task1', 'mentor.prompt.task1'],
    ['mentor.starter.task2', 'mentor.prompt.task2'],
    ['mentor.starter.task3', 'mentor.prompt.task3'],
  ],
  lesson: [
    ['mentor.starter.lesson1', 'mentor.prompt.lesson1'],
    ['mentor.starter.lesson2', 'mentor.prompt.lesson2'],
    ['mentor.starter.lesson3', 'mentor.prompt.lesson3'],
  ],
};

const effortHelp = (e: string) =>
  ['none', 'low', 'medium', 'high', 'xhigh', 'max'].includes(e) ? t(`mentor.effort.${e}` as StringKey) : '';

/** A server error as the server sends it: English text, plus a code and vars to translate it. */
interface ServerError {
  error?: string;
  code?: string;
  vars?: Record<string, string>;
}

/** The error in the learner's language, or the server's English when there is no string for its code. */
function errorText(e: ServerError, fallback = '') {
  const key = `mentor.err.${e.code}`;
  return e.code && hasString(key) ? t(key, e.vars ?? {}) : (e.error ?? fallback);
}

async function json<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(runUrl(url), {
    ...init,
    headers: init?.body ? { 'content-type': 'application/json' } : undefined,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(errorText(body ?? {}, `HTTP ${res.status}`));
  }
  // A connection can close after HTTP 200 and before the body arrives.
  // Never substitute a successful empty status or thread for a failed read.
  return res.json().catch(() => {
    throw new Error('The mentor response was incomplete. Try again.');
  });
}

type KeyAdded = ProviderStatus & { model: string; warning?: ServerError };

const money = (n?: number | null) =>
  n === null
    ? t('mentor.costUnknown')
    : n === undefined
      ? ''
      : n < 0.01
        ? `$${n.toFixed(4)}`
        : `$${n.toFixed(3)}`;

const stored = (name: string) => {
  try {
    return localStorage.getItem(name);
  } catch {
    return null;
  }
};
const store = (name: string, value: string) => {
  try {
    localStorage.setItem(name, value);
  } catch {
    /* private window: keep it for this visit only */
  }
};

const threadUrl = (itemKey: string, provider: ProviderId) =>
  `/api/mentor/thread?item=${encodeURIComponent(itemKey)}&provider=${provider}`;

function Steps({ steps, live }: { steps: Step[]; live: boolean }) {
  return (
    <>
      {steps.map((s, i) =>
        s.kind === 'tool' ? (
          <div key={i} className="mentor-tool">
            {s.text}
          </div>
        ) : s.kind === 'note' ? (
          <div key={i} className="mentor-step-note">
            {s.text}
          </div>
        ) : s.text.trim() ? (
          <details key={i} className="mentor-thinking" open={live && i === steps.length - 1}>
            <summary>{t('mentor.thinking')}</summary>
            <Markdown text={s.text} />
          </details>
        ) : null,
      )}
    </>
  );
}

function KeyForm({
  status,
  initial,
  onDone,
  onCancel,
}: {
  status: Status;
  initial: ProviderId;
  onDone: (p: KeyAdded) => void;
  onCancel?: () => void;
}) {
  const [provider, setProvider] = useState<ProviderId>(initial);
  const [key, setKey] = useState('');
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  useProtectWork(checking || key.length > 0, 'Unfinished key entry will be discarded.');
  const p = status.providers.find((x) => x.id === provider)!;
  const canRemember = status.keystore.kind !== 'none';

  async function submit() {
    setChecking(true);
    setError('');
    try {
      const r = await json<KeyAdded>('/api/mentor/key', {
        method: 'POST',
        body: JSON.stringify({ provider, key, remember: canRemember && remember }),
      });
      setKey('');
      onDone(r);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setChecking(false);
    }
  }

  return (
    <form
      className="mentor-key"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <label className="mentor-field">
        {t('mentor.provider')}
        <select value={provider} onChange={(e) => setProvider(e.target.value as ProviderId)}>
          {status.providers.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
              {x.hasKey ? t('mentor.keyAdded') : ''}
            </option>
          ))}
        </select>
      </label>
      <p>{t('mentor.keyIntro', { name: p.name, page: KEY_PAGES[provider] })}</p>
      <input
        type="password"
        autoComplete="off"
        spellCheck={false}
        placeholder={p.keyPlaceholder}
        aria-label={t('mentor.keyLabel', { name: p.name })}
        value={key}
        onChange={(e) => setKey(e.target.value)}
      />
      {canRemember && (
        <label className="mentor-check">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          <span>
            {t('mentor.remember')}
            <small>
              {remember ? t('mentor.rememberOn', { where: status.keystore.where }) : t('mentor.rememberOff')}
            </small>
          </span>
        </label>
      )}
      <div className="mentor-key-actions">
        <button className="btn primary small" disabled={!key.trim() || checking}>
          {checking ? t('mentor.checking') : t('mentor.useKey')}
        </button>
        {onCancel && (
          <button type="button" className="btn small" onClick={onCancel}>
            {t('mentor.cancel')}
          </button>
        )}
      </div>
      {error && <p className="mentor-error">{error}</p>}
    </form>
  );
}

function Settings({
  status,
  busy,
  onAdd,
  onForget,
  onDeleteAll,
}: {
  status: Status;
  busy: boolean;
  onAdd: (id: ProviderId) => void;
  onForget: (id: ProviderId) => void;
  onDeleteAll: () => Promise<string>;
}) {
  const [result, setResult] = useState('');
  const { session } = status;
  return (
    <div className="mentor-settings">
      <section>
        <h4>{t('mentor.set.keys')}</h4>
        {status.providers.map((p) => (
          <div key={p.id} className="mentor-key-row">
            <div>
              <b>{p.name}</b>
              <small>
                {!p.hasKey
                  ? t('mentor.set.noKey')
                  : p.remembered
                    ? t('mentor.set.keyRemembered', { where: status.keystore.where })
                    : t('mentor.set.keySession')}
              </small>
            </div>
            <button className="btn small" onClick={() => onAdd(p.id)} disabled={busy}>
              {p.hasKey ? t('mentor.set.replace') : t('mentor.set.add')}
            </button>
            {p.hasKey && (
              <button className="btn small" onClick={() => onForget(p.id)} disabled={busy}>
                {t('mentor.set.forget')}
              </button>
            )}
          </div>
        ))}
      </section>
      <section>
        <h4>{t('mentor.set.sentTitle')}</h4>
        <p>{t('mentor.set.sent')}</p>
      </section>
      <section>
        <h4>{t('mentor.set.spendTitle')}</h4>
        <p>
          {t('mentor.set.spend', { cost: money(session.cost), n: session.replies })}
          {session.unknown ? ' ' + t('mentor.set.spendUnknown') : ''} {t('mentor.set.spendNote')}
        </p>
      </section>
      <section>
        <h4>{t('mentor.set.convTitle')}</h4>
        <p>{t('mentor.set.convNote')}</p>
        <button
          className="btn small danger"
          disabled={busy}
          onClick={async () => {
            if (!confirm(t('mentor.set.deleteConfirm'))) return;
            setResult(await onDeleteAll());
          }}
        >
          {t('mentor.set.deleteAll')}
        </button>
        {result && <p className="mentor-note-inline">{result}</p>}
      </section>
    </div>
  );
}

export type TutorActivity = 'idle' | 'working' | 'connecting' | 'live';

interface PanelProps {
  item: MentorItem | null;
  visible: boolean;
  detached: boolean;
  question?: { text: string };
  onActivity: (activity: TutorActivity) => void;
  onAttention: (ask: boolean) => void;
  onOpen: () => void;
}

function ContextBar({
  item,
  enabled,
  toggle,
}: {
  item: MentorItem;
  enabled: boolean;
  toggle: (on: boolean) => void;
}) {
  const [show, open] = useState(false);
  const [data, update] = useState<ReturnType<typeof readView>>();
  useEffect(() => {
    if (!show) return;
    const inspect = () => update(readView(item.key));
    inspect();
    const interval = setInterval(inspect, 1200);
    return () => clearInterval(interval);
  }, [item.key, show]);
  return (
    <>
      <div className="mentor-about">
        <span title={item.label}>{item.label}</span>
        <button
          type="button"
          onClick={() => open(!show)}
          aria-expanded={show}
          title="What can the mentor see?"
        >
          Context <Icon name={show ? 'up' : 'down'} size={13} />
        </button>
      </div>
      {show && (
        <section className="mentor-context">
          <label>
            <input type="checkbox" checked={enabled} onChange={(e) => toggle(e.currentTarget.checked)} />{' '}
            Include activity details
          </label>
          <p>
            Questions already include the lesson or drill, its files and progress. This adds your current view
            when you send a message or join a call. Calls also follow changes as you work.
          </p>
          {enabled && data?.key === item.key && (
            <dl>
              {Object.entries(data)
                .filter(([name]) => name !== 'key')
                .map(([name, value]) => (
                  <div key={name}>
                    <dt>{name}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
            </dl>
          )}
        </section>
      )}
    </>
  );
}

export function MentorPanel({
  item: current,
  visible,
  detached,
  question,
  onActivity,
  onAttention,
  onOpen,
}: PanelProps) {
  const [status, setStatus] = useState<Status | null>(null);
  const [share, setShare] = usePreference('blockfall-mentor-activity', true, isBoolean);
  const attachView = (key: string) =>
    share ? readView(key, false, logRef.current?.ownerDocument) : undefined;
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<'chat' | 'settings'>('chat');
  /** Showing the key form for this provider. */
  const [adding, setAdding] = useState<ProviderId | null>(null);
  const [notice, setNotice] = useState('');
  const [messages, setMessages] = useState<Msg[]>([]);
  /** The item the thread's last message was about, to mark a move to another project step. */
  const [lastItem, setLastItem] = useState<string | null>(null);
  /** provider|scope of the thread on screen. */
  const [loaded, setLoaded] = useState('');
  // Keep unsent questions local to this window and the project they belong to.
  const [drafts, setDrafts] = useState<Record<string, MentorDraft>>({});
  const input = useRef<HTMLTextAreaElement>(null);
  const [busy, setBusy] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [efforts, setEfforts] = useState<Record<string, string | null>>(() => ({
    anthropic: stored('forge-mentor-effort-anthropic'),
    openai: stored('forge-mentor-effort-openai') ?? stored('forge-mentor-effort'),
  }));
  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const [call, setCall] = useState<Call | null>(null);
  const rtc = useRef<{
    pc: RTCPeerConnection;
    stream: MediaStream;
    audio: HTMLAudioElement;
    id?: string;
  } | null>(null);
  const inCall = !!call && call.phase !== 'ended';
  /** The Nudges switch: on, the mentor may speak up when the learner seems stuck. */
  const [nudgesOn, setNudgesOn] = useState(() => stored('forge-mentor-nudges') !== 'off');
  const locked = busy || inCall;
  useProtectWork(inCall, 'The mentor call will end.');
  useProtectWork(busy, 'The mentor reply will stop.');
  useProtectWork(
    Object.values(drafts).some(({ text }) => text.length > 0),
    'Unsent mentor questions will be lost.',
  );
  const sequence = useRef(0);
  const lastItemRef = useRef(current);
  if (current) lastItemRef.current = current;
  const item = current ?? (inCall ? lastItemRef.current : null);
  const scope = item?.scope ?? '';
  const draft = drafts[scope]?.text ?? '';
  const setDraft = (text: string) => {
    if (item) setDrafts((all) => ({ ...all, [scope]: { item, text } }));
  };
  const discard = (key: string) =>
    setDrafts((all) => {
      const remaining = { ...all };
      delete remaining[key];
      return remaining;
    });
  const costing = inCall && call.view?.capAsk != null;
  useEffect(() => {
    onActivity(inCall ? (call.phase === 'connecting' ? 'connecting' : 'live') : busy ? 'working' : 'idle');
  }, [inCall, call?.phase, busy, onActivity]);
  useEffect(() => {
    onAttention(costing);
  }, [costing, onAttention]);
  useEffect(() => {
    if (!question) return;
    setView('chat');
    setAdding(null);
    setDraft(draft ? draft + '\n' + question.text : question.text);
    requestAnimationFrame(() => input.current?.focus());
  }, [question]);
  useEffect(() => {
    if (costing) {
      setView('chat');
      setAdding(null);
    }
  }, [costing]);

  const statusRequest = useRef(0);
  async function loadStatus() {
    const request = ++statusRequest.current;
    try {
      const next = await json<Status>('/api/mentor/status');
      if (request !== statusRequest.current) return;
      if (!next?.providers?.some((p) => p.id === next.provider) || !next.session || !next.keystore)
        throw new Error('Incomplete mentor status');
      setStatus(next);
      setFailed(false);
    } catch {
      if (request === statusRequest.current) setFailed(true);
    }
  }
  useEffect(() => {
    void loadStatus();
  }, []);

  const provider = status?.providers.find((p) => p.id === status.provider) ?? null;
  const model = status?.model ?? '';

  // Refresh the model list once the panel knows a key works; the status only has the suggestions after a restart.
  useEffect(() => {
    if (!provider?.hasKey) return;
    const id = provider.id;
    json<{ models: string[] }>(`/api/mentor/models?provider=${id}`).then(
      (r) =>
        setStatus((s) =>
          s ? { ...s, providers: s.providers.map((p) => (p.id === id ? { ...p, models: r.models } : p)) } : s,
        ),
      () => {},
    );
  }, [provider?.id, provider?.hasKey]);

  // Load the thread for the open item. Steps of one project share a thread, so moving between them
  // keeps the conversation on screen. A reply still streaming finishes into the thread it started in.
  const want = item && provider ? `${provider.id}|${item.scope}` : '';
  const screenRef = useRef({ item, provider, want, busy, inCall });
  screenRef.current = { item, provider, want, busy, inCall };
  const threadRequest = useRef(0);
  useEffect(() => {
    if (locked || want === loaded) return;
    const request = ++threadRequest.current;
    setLoaded(want);
    setMessages([]);
    setLastItem(null);
    if (!item || !provider) return;
    json<{ messages: Msg[]; lastItem: string | null }>(threadUrl(item.key, provider.id)).then(
      (r) => {
        if (request !== threadRequest.current || screenRef.current.want !== want) return;
        setMessages(r.messages);
        setLastItem(r.lastItem);
      },
      () => {},
    );
  }, [want, locked]);

  // Stick to the bottom like a chat app: new text keeps the log at the bottom while the learner is
  // there, and leaves it alone once they scroll up to read something.
  const logRef = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  const toBottom = () => {
    const el = logRef.current;
    if (el) el.scrollTop = !messages.length && !inCall && !call?.turns.length ? 0 : el.scrollHeight;
  };
  const onLogScroll = () => {
    const el = logRef.current;
    if (el) pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
  };
  useEffect(() => {
    if (pinned.current) toBottom();
  }, [messages, call?.turns, call?.view?.tools.length, call?.view?.codes.length, call?.phase]);
  // Another thread, or back from the settings: start at the bottom.
  useEffect(() => {
    pinned.current = true;
    toBottom();
  }, [view, loaded]);
  useEffect(() => {
    if (visible && pinned.current) toBottom();
  }, [visible, detached]);

  useEffect(() => {
    if (!busy) return;
    const start = Date.now();
    setElapsed(0);
    const id = setInterval(() => setElapsed(Math.round((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(id);
  }, [busy]);

  const wanted = provider ? efforts[provider.id] : null;
  const chosenEffort =
    provider && wanted && provider.efforts.includes(wanted) ? wanted : (provider?.defaultEffort ?? 'medium');
  const setEffort = (e: string) => {
    if (!provider) return;
    setEfforts((all) => ({ ...all, [provider.id]: e }));
    store(`forge-mentor-effort-${provider.id}`, e);
  };

  const patchLast = (fn: (m: Msg) => Msg) =>
    setMessages((ms) => (ms.length ? [...ms.slice(0, -1), fn(ms[ms.length - 1])] : ms));

  const confirmHere = (text: string) => (logRef.current?.ownerDocument.defaultView ?? window).confirm(text);

  async function choose(next: ProviderId, nextModel: string, s: Status | null = status) {
    if (!s || busy) return;
    if (next === s.provider && nextModel === s.model) return;
    const restarts = next === s.provider && messages.length > 0;
    if (restarts && !confirmHere(t('mentor.switchModel'))) return;
    try {
      if (restarts && item) {
        await json(threadUrl(item.key, next), { method: 'DELETE' });
        if (want === screenRef.current.want) {
          threadRequest.current++;
          setMessages([]);
          setLastItem(null);
        }
      }
      await json('/api/mentor/prefs', {
        method: 'PUT',
        body: JSON.stringify({ provider: next, model: nextModel }),
      });
      statusRequest.current++;
      setStatus({ ...s, provider: next, model: nextModel });
      setFailed(false);
      setNotice('');
    } catch (e) {
      setNotice((e as Error).message);
      void loadStatus();
    }
  }

  function keyAdded(p: KeyAdded) {
    statusRequest.current++;
    setFailed(false);
    setStatus((s) =>
      s
        ? {
            ...s,
            provider: p.id,
            model: p.model,
            providers: s.providers.map((x) => (x.id === p.id ? { ...p } : x)),
          }
        : s,
    );
    setAdding(null);
    setNotice(p.warning ? errorText(p.warning) : '');
  }

  async function forgetKey(id: ProviderId) {
    if (!status) return;
    const r = await json<ProviderStatus>(`/api/mentor/key?provider=${id}`, { method: 'DELETE' }).catch(
      (e: Error) => {
        setNotice(e.message);
        return null;
      },
    );
    if (!r) return void loadStatus();
    statusRequest.current++;
    const providers = status.providers.map((x) => (x.id === id ? r : x));
    const next = { ...status, providers };
    setStatus(next);
    // Forgetting the key in use moves to the other provider when it has one.
    const other = providers.find((x) => x.hasKey);
    if (id === status.provider && other) void choose(other.id, other.defaultModel, next);
  }

  async function deleteAll(): Promise<string> {
    try {
      await json('/api/mentor/threads', { method: 'DELETE' });
      threadRequest.current++;
      setMessages([]);
      setLastItem(null);
      return t('mentor.set.deleted');
    } catch (e) {
      return (e as Error).message;
    }
  }

  async function newChat() {
    if (
      !item ||
      locked ||
      !provider ||
      !confirmHere('Start a fresh conversation? This clears the current chat.')
    )
      return;
    try {
      await json(threadUrl(item.key, provider.id), { method: 'DELETE' });
      if (want !== screenRef.current.want) return;
      threadRequest.current++;
      setMessages([]);
      setLastItem(null);
      setNotice('');
    } catch (e) {
      if (want === screenRef.current.want) setNotice('Could not confirm the reset. ' + (e as Error).message);
    }
  }

  /** In a call, a typed message goes to the call: the mentor answers it out loud. */
  const sendingTyped = useRef(false);
  async function sendTyped() {
    const text = draft.trim();
    const id = rtc.current?.id;
    if (!text || !id || call?.phase !== 'live' || call.view?.capAsk != null || sendingTyped.current) return;
    sendingTyped.current = true;
    setDraft('');
    pinned.current = true;
    setCall((c) => (c ? { ...c, turns: [...c.turns, { role: 'user', kind: 'typed', text }] } : c));
    try {
      await flushEditors();
      if (rtc.current?.id !== id || screenRef.current.item?.key !== item?.key) throw new Error('Call moved');
      const response = await json<{ ok?: boolean }>('/api/mentor/voice/event', {
        method: 'POST',
        body: JSON.stringify({
          id,
          type: 'typed',
          itemKey: item?.key,
          text,
          activity: current ? attachView(current.key) : undefined,
        }),
      });
      if (response.ok === false) throw new Error('Call unavailable');
    } catch {
      if (item)
        setDrafts((all) => ({
          ...all,
          [scope]: { item, text: [text, all[scope]?.text].filter(Boolean).join('\n') },
        }));
      setNotice('The call did not receive your message. Your draft is here to try again.');
      setCall((c) =>
        c && c.id === id
          ? {
              ...c,
              turns: c.turns.filter(
                (t, i) => !(i === c.turns.length - 1 && t.kind === 'typed' && t.text === text),
              ),
            }
          : c,
      );
    } finally {
      sendingTyped.current = false;
    }
  }

  async function send(text?: string) {
    if (inCall) return void (text === undefined && sendTyped());
    const message = (text ?? draft).trim();
    if (!message || !item || busy || !provider) return;
    // Include the last keystroke even if autosave is still waiting on its timer.
    setBusy(true);
    try {
      await flushEditors();
    } catch {
      setNotice('Save your changes first so the mentor can see them.');
      setBusy(false);
      return;
    }
    if (item.key !== screenRef.current.item?.key) {
      setBusy(false);
      return;
    }
    if (text === undefined) setDraft('');
    // Sending is a sign of being at the conversation's end: follow the reply.
    pinned.current = true;
    setNotice('');
    const moved = messages.length > 0 && !!lastItem && lastItem !== item.key;
    setLastItem(item.key);
    setMessages((ms) => [
      ...ms,
      { role: 'user', text: message, ...(moved ? { moved: item.title } : {}) },
      { role: 'assistant', text: '', steps: [], effort: chosenEffort, model },
    ]);
    threadRequest.current++; // An older thread fetch must not replace a new streamed reply.
    const ctl = new AbortController();
    abortRef.current = ctl;
    try {
      const res = await fetch(runUrl('/api/mentor/chat'), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          itemKey: item.key,
          activity: attachView(item.key),
          message,
          effort: chosenEffort,
          provider: provider.id,
          model,
        }),
        signal: ctl.signal,
      });
      if (!res.ok || !res.body) {
        const body = await res.json().catch(() => ({}));
        throw new Error(errorText(body, `HTTP ${res.status}`));
      }
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buf = '';
      let complete = false;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += value;
        let cut: number;
        while ((cut = buf.indexOf('\n\n')) >= 0) {
          const chunk = buf.slice(0, cut);
          buf = buf.slice(cut + 2);
          if (!chunk.startsWith('data: ')) continue;
          const ev = JSON.parse(chunk.slice(6));
          if (ev.type === 'done' || ev.type === 'error') complete = true;
          if (ev.type === 'text') patchLast((m) => ({ ...m, text: m.text + ev.delta }));
          else if (ev.type === 'step')
            patchLast((m) => {
              const steps = [...(m.steps ?? [])];
              const last = steps.at(-1);
              if (ev.append && last && last.kind === ev.kind)
                steps[steps.length - 1] = { ...last, text: last.text + ev.text };
              else steps.push({ kind: ev.kind, text: ev.text });
              return { ...m, steps };
            });
          else if (ev.type === 'usage') {
            if (ev.input === undefined) {
              patchLast((m) => ({ ...m, cost: ev.cost }));
              continue;
            }
            const pct = ev.input ? Math.round(((ev.cached ?? 0) / ev.input) * 100) : 0;
            const usage =
              `Last request: ${ev.input ?? 0} tokens in, ${pct}% cached, ${ev.output ?? 0} out` +
              (ev.reasoning !== undefined ? ` (${ev.reasoning} reasoning)` : '') +
              (ev.cacheMiss ? `. Cache miss: ${ev.cacheMiss}` : '');
            patchLast((m) => ({ ...m, cost: ev.cost, usage }));
          } else if (ev.type === 'error')
            patchLast((m) => ({ ...m, error: ev.message, errorCode: ev.code, errorVars: ev.vars }));
        }
      }
      if (!complete) throw new Error('The reply was interrupted. Only part of it may have arrived.');
    } catch (e) {
      const stopped = (e as Error).name === 'AbortError';
      // A stopped request is still billed for what it produced, and no one reports how much.
      patchLast((m) => ({
        ...m,
        error: stopped ? t('mentor.stopped') : (e as Error).message,
        ...(stopped ? { errorCode: 'stopped' } : {}),
        ...(stopped ? { cost: null } : {}),
      }));
    } finally {
      abortRef.current = null;
      setBusy(false);
      // The settings show the session total.
      void loadStatus();
    }
  }

  /** Stops the microphone and the connection. The server saves the call when OpenAI closes it. */
  function hangUp() {
    ++sequence.current;
    const r = rtc.current;
    rtc.current = null;
    if (!r) return;
    r.stream.getTracks().forEach((tr) => tr.stop());
    r.pc.close();
    r.audio.srcObject = null;
  }

  /** After a call: reload the thread, which now holds what was said. */
  function callEnded(reason?: string) {
    hangUp();
    setCall((c) => (c ? { ...c, phase: 'ended', reason: c.reason ?? reason } : c));
    void loadStatus();
    const afterCall = threadRequest.current;
    setTimeout(() => {
      if (afterCall !== threadRequest.current) return;
      const screen = screenRef.current;
      if (!screen.item || screen.provider?.id !== 'openai' || screen.busy || screen.inCall) return;
      const request = ++threadRequest.current;
      const url = threadUrl(screen.item.key, 'openai');
      json<{ messages: Msg[]; lastItem: string | null }>(url).then(
        (r) => {
          if (
            request !== threadRequest.current ||
            screenRef.current.want !== screen.want ||
            screenRef.current.busy ||
            screenRef.current.inCall
          )
            return;
          setMessages(r.messages);
          setLastItem(r.lastItem);
          setCall((c) => (c && c.phase === 'ended' ? { ...c, turns: [] } : c));
        },
        () => {},
      );
    }, 1500);
  }

  function onCallEvent(ev: { type: string; [k: string]: unknown }) {
    if (ev.type === 'session.input_transcript.delta' || ev.type === 'session.output_transcript.delta') {
      const role = ev.type === 'session.input_transcript.delta' ? 'user' : 'assistant';
      const delta = String(ev.delta ?? '');
      const start = typeof ev.start_ms === 'number' ? ev.start_ms : undefined;
      const end = typeof ev.end_ms === 'number' ? ev.end_ms : undefined;
      setCall((c) => {
        if (!c) return c;
        const turns = c.turns.map((tu) => ({ ...tu }));
        addDelta(turns, role, delta, start, end);
        return { ...c, turns };
      });
    } else if (ev.type === 'session.started') {
      setCall((c) => (c && c.phase === 'connecting' ? { ...c, phase: 'live' } : c));
    } else if (ev.type === 'session.closed') {
      callEnded(String(ev.reason ?? ''));
    }
  }

  async function startCall() {
    if (!item || locked) return;
    const ticket = ++sequence.current;
    const stale = () => sequence.current !== ticket;
    setNotice('');
    pinned.current = true;
    setCall({ phase: 'connecting', turns: [], seconds: 0, muted: false });
    let stream: MediaStream;
    try {
      await flushEditors().catch(() => {
        throw new Error('save');
      });
      if (stale()) return;
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch (e) {
      if (stale()) return;
      const name = (e as Error).name;
      const error =
        (e as Error).message === 'save'
          ? 'Save your changes before starting a call.'
          : name === 'NotFoundError'
            ? t('mentor.voice.noMic')
            : name === 'NotReadableError'
              ? t('mentor.voice.micBusy')
              : t('mentor.voice.micBlocked');
      setCall({ phase: 'ended', turns: [], seconds: 0, muted: false, error });
      return;
    }
    // A learner can press End before the permission prompt returns.
    if (stale()) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    const pc = new RTCPeerConnection();
    const audio = new Audio();
    audio.autoplay = true;
    rtc.current = { pc, stream, audio };
    try {
      stream.getTracks().forEach((tr) => pc.addTrack(tr, stream));
      pc.onconnectionstatechange = () => {
        if (pc.connectionState !== 'failed' || rtc.current?.pc !== pc) return;
        void endCall().then(() => setCall((c) => (c ? { ...c, error: t('mentor.voice.connectFailed') } : c)));
      };
      pc.ontrack = (e) => {
        audio.srcObject = e.streams[0];
      };
      // The events channel has to exist before the offer.
      const channel = pc.createDataChannel('oai-events');
      channel.onmessage = (m) => {
        if (stale()) return;
        try {
          onCallEvent(JSON.parse(String(m.data)));
        } catch {
          /* not JSON: ignore */
        }
      };
      await pc.setLocalDescription(await pc.createOffer());
      await iceGathered(pc);
      if (stale()) return;
      const r = await json<{ id: string; sdp: string }>('/api/mentor/voice/session', {
        method: 'POST',
        body: JSON.stringify({
          desk: deskId,
          itemKey: screenRef.current.item?.key ?? item.key,
          activity: attachView(screenRef.current.item?.key ?? item.key),
          sdp: pc.localDescription?.sdp,
          effort: efforts.openai ?? 'medium',
          nudges: nudgesOn,
        }),
      });
      if (stale()) {
        void json('/api/mentor/voice/end', { method: 'POST', body: JSON.stringify({ id: r.id }) }).catch(
          () => {},
        );
        return;
      }
      if (rtc.current) rtc.current.id = r.id;
      setCall((c) => (c ? { ...c, id: r.id } : c));
      await pc.setRemoteDescription({ type: 'answer', sdp: r.sdp });
    } catch (e) {
      if (stale()) return;
      const id = rtc.current?.id;
      hangUp();
      if (id)
        void json('/api/mentor/voice/end', { method: 'POST', body: JSON.stringify({ id }) }).catch(() => {});
      setCall({ phase: 'ended', turns: [], seconds: 0, muted: false, error: (e as Error).message });
    }
  }

  async function endCall() {
    const id = rtc.current?.id ?? call?.id;
    hangUp();
    if (!id) return setCall((c) => (c ? { ...c, phase: 'ended' } : c));
    const v = await json<CallView>('/api/mentor/voice/end', {
      method: 'POST',
      body: JSON.stringify({ id }),
    }).catch(() => null);
    if (rtc.current) return; // A new call took over while the previous usage settled.
    setCall((c) => (c?.id === id ? { ...c, view: v ?? c.view, seconds: v?.seconds ?? c.seconds, reason: 'close_requested' } : c));
    callEnded('close_requested');
  }

  function toggleNudges(on: boolean) {
    setNudgesOn(on);
    store('forge-mentor-nudges', on ? 'on' : 'off');
    const id = rtc.current?.id;
    if (id)
      void json('/api/mentor/voice/nudges', { method: 'POST', body: JSON.stringify({ id, on }) }).catch(
        () => {},
      );
  }

  // Navigation belongs to this document, even when another tab opens
  // the same project. The sequence also covers moves during call setup.
  const focusSequence = useRef(0);
  useEffect(() => {
    if (call?.phase !== 'live' || !call.id || !current?.key) return;
    const id = call.id,
      itemKey = current.key;
    let retry = 0,
      closed = false;
    function focus() {
      if (closed) return;
      const order = ++focusSequence.current;
      void json('/api/mentor/voice/event', {
        method: 'POST',
        body: JSON.stringify({ id, type: 'focus', itemKey, order }),
      }).catch(() => {
        if (!closed && !retry) retry = window.setTimeout(focus, 850);
      });
    }
    focus();
    return () => {
      closed = true;
      window.clearTimeout(retry);
    };
  }, [call?.phase, call?.id, current?.key]);

  // Only a live call follows changing activity. Avoid sending animation frames,
  // every cursor tick or repeated readings of the same experiment.
  useEffect(() => {
    if (!share || call?.phase !== 'live' || !call.id || !current || costing) return;
    const id = call.id,
      key = current.key;
    let last = '',
      candidate = '',
      busy = false;
    const look = () => {
      if (busy) return;
      const activity = readView(key, true, logRef.current?.ownerDocument);
      const digest = JSON.stringify(activity);
      if (!activity || digest === last) return;
      if (digest !== candidate) {
        candidate = digest;
        return;
      }
      busy = true;
      void json('/api/mentor/voice/event', {
        method: 'POST',
        body: JSON.stringify({ id, type: 'view', activity }),
      })
        .then(
          () => {
            last = digest;
          },
          () => {},
        )
        .finally(() => {
          busy = false;
        });
    };
    look();
    const interval = setInterval(look, 800);
    return () => clearInterval(interval);
  }, [call?.phase, call?.id, current?.key, share, costing]);

  async function keepGoing() {
    const id = rtc.current?.id ?? call?.id;
    if (!id) return;
    const v = await json<CallView>('/api/mentor/voice/continue', {
      method: 'POST',
      body: JSON.stringify({ id }),
    }).catch(() => null);
    if (v) setCall((c) => (c ? { ...c, view: v } : c));
  }

  function toggleMute() {
    const track = rtc.current?.stream.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setCall((c) => (c ? { ...c, muted: !track.enabled } : c));
  }

  // While a call runs, the server's view adds the tool lines and the backend model's cost.
  useEffect(() => {
    if (!call?.id || call.phase === 'ended') return;
    const id = call.id;
    const tick = setInterval(() => {
      json<CallView>(`/api/mentor/voice/session?id=${encodeURIComponent(id)}`).then(
        (v) => {
          setCall((c) => (c && c.id === id ? { ...c, view: v, seconds: Math.max(c.seconds, v.seconds) } : c));
          if (v.ended && rtc.current?.id === id) callEnded(v.ended);
        },
        () => {},
      );
    }, 1000);
    return () => clearInterval(tick);
  }, [call?.id, call?.phase]);

  // Only unmounting the owner ends a call. A minimized call always has visible controls.
  useEffect(
    () => () => {
      const id = rtc.current?.id;
      hangUp();
      if (id)
        void fetch(runUrl('/api/mentor/voice/end'), {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ id }),
        });
    },
    [],
  );

  // A reload or a closed tab can't run the cleanup above, so the page says goodbye on its way out.
  useEffect(() => {
    const bye = () => {
      const id = rtc.current?.id;
      if (id)
        navigator.sendBeacon(
          runUrl('/api/mentor/voice/end'),
          new Blob([JSON.stringify({ id })], { type: 'application/json' }),
        );
    };
    window.addEventListener('pagehide', bye);
    const stop = () => {
      bye();
      hangUp();
    };
    window.addEventListener('blockfall:stop', stop);
    return () => {
      window.removeEventListener('pagehide', bye);
      window.removeEventListener('blockfall:stop', stop);
    };
  }, []);

  const openaiKey = !!status?.providers.find((p) => p.id === 'openai')?.hasKey;
  const unknownCost = messages.some((m) => m.cost === null);
  const total = messages.reduce((s, m) => s + (m.cost ?? 0), 0);
  const withKeys = status?.providers.filter((p) => p.hasKey) ?? [];
  const showForm = status && (adding || (view === 'chat' && !provider?.hasKey));
  const ready = status && provider?.hasKey && !adding && view === 'chat' && item;
  const project = item ? item.scope !== item.key : false;

  return (
    <aside className={'mentor-panel' + (inCall ? ' talking' : '')} aria-label={t('mentor.title')}>
      {inCall &&
        (!visible || detached) &&
        createPortal(
          <div className="call-dock" aria-label="Live mentor controls">
            <button className="btn small" onClick={onOpen}>
              <span className="call-dot" />
              {costing ? 'Cost check' : call.phase === 'connecting' ? 'Connecting' : clock(call.seconds)}
            </button>
            <button
              className="icon-btn"
              onClick={toggleMute}
              disabled={call.phase !== 'live'}
              aria-label={call.muted ? t('mentor.voice.unmute') : t('mentor.voice.mute')}
            >
              <Icon name={call.muted ? 'muted' : 'mic'} />
            </button>
            <button className="btn small danger" onClick={() => void endCall()}>
              End call
            </button>
          </div>,
          document.body,
        )}
      <header className="mentor-head">
        {(!ready || showForm) && (
          <b>{view === 'settings' ? 'Settings' : showForm ? 'Connect a provider' : 'Mentor'}</b>
        )}
        {status && withKeys.length > 0 && !showForm && view === 'chat' && (
          <select
            className="mentor-pick"
            aria-label={t('mentor.model')}
            value={`${status.provider}|${model}`}
            disabled={locked}
            onChange={(e) => {
              const [p, m] = e.target.value.split('|') as [ProviderId | 'add', string];
              if (p === 'add') setAdding(m as ProviderId);
              else void choose(p, m);
            }}
          >
            {withKeys.map((p) => (
              <optgroup key={p.id} label={p.name}>
                {(p.models.includes(model) || p.id !== status.provider ? p.models : [model, ...p.models]).map(
                  (m) => (
                    <option key={m} value={`${p.id}|${m}`}>
                      {m}
                    </option>
                  ),
                )}
              </optgroup>
            ))}
            {status.providers
              .filter((p) => !p.hasKey)
              .map((p) => (
                <option key={p.id} value={`add|${p.id}`}>
                  {t('mentor.addKeyOption', { name: p.name })}
                </option>
              ))}
          </select>
        )}
        <div className="spacer" />
        {ready && (
          <button
            className="icon-btn"
            onClick={newChat}
            disabled={locked || !messages.length}
            title={t('mentor.newChat')}
            aria-label={t('mentor.newChat')}
          >
            <Icon name="new" />
          </button>
        )}
        {status && (
          <button
            disabled={inCall}
            className={'icon-btn' + (view === 'settings' ? ' active' : '')}
            onClick={() => {
              setAdding(null);
              setView((v) => (v === 'settings' ? 'chat' : 'settings'));
              if (view === 'chat') void loadStatus();
            }}
            title={view === 'settings' ? t('mentor.set.back') : t('mentor.settings')}
            aria-label={view === 'settings' ? t('mentor.set.back') : t('mentor.settings')}
          >
            <Icon name={view === 'settings' ? 'left' : 'settings'} />
          </button>
        )}
      </header>
      {item && view === 'chat' && !showForm && (
        <ContextBar key={item.key} item={item} enabled={share} toggle={setShare} />
      )}

      {failed && (
        <div className="mentor-note" role="status">
          {t('mentor.unreachable')}{' '}
          <button className="btn small" onClick={() => void loadStatus()}>
            Retry
          </button>
        </div>
      )}
      {!status ? null : showForm ? (
        <KeyForm
          status={status}
          initial={adding ?? status.provider}
          onDone={keyAdded}
          onCancel={withKeys.length || view === 'settings' ? () => setAdding(null) : undefined}
        />
      ) : view === 'settings' ? (
        <>
          {notice && <p className="mentor-error mentor-notice">{notice}</p>}
          <Settings
            status={status}
            busy={busy}
            onAdd={setAdding}
            onForget={(id) => void forgetKey(id)}
            onDeleteAll={deleteAll}
          />
        </>
      ) : !item ? (
        <MentorLibrary drafts={drafts} discard={discard} />
      ) : (
        <>
          {notice && <p className="mentor-error mentor-notice">{notice}</p>}
          <SourceLinks.Provider value={mentorLinks(item.key)}>
            <div
              className="mentor-log"
              role="log"
              aria-label="Conversation"
              ref={logRef}
              onScroll={onLogScroll}
            >
              {!messages.length && !inCall && (
                <div className="mentor-empty">
                  <p className="mentor-note">
                    {item.kind === 'lesson' ? t('mentor.askLesson') : t('mentor.askTask')}
                  </p>
                  {STARTERS[item.kind].map(([k, prompt]) => (
                    <button
                      key={k}
                      className="mentor-starter"
                      onClick={() => {
                        setDraft(draft ? draft + '\n' + t(prompt) : t(prompt));
                        input.current?.focus();
                      }}
                    >
                      {t(k)}
                    </button>
                  ))}
                  {project && <p className="mentor-note mentor-project-note">{t('mentor.projectNote')}</p>}
                </div>
              )}
              {messages.map((m, i) => {
                const live = busy && i === messages.length - 1;
                return (
                  <div key={i} className="mentor-msg-wrap">
                    {m.moved && <div className="mentor-moved">{t('mentor.movedTo', { title: m.moved })}</div>}
                    <div className={'mentor-msg ' + m.role + (m.voice ? ' voice' : '')}>
                      {m.voice && <div className="mentor-voice-tag">🎙 {t('mentor.voice.said')}</div>}
                      {m.steps && <Steps steps={m.steps} live={live && !m.text} />}
                      {m.role === 'user' ? (
                        <StudentMessage text={m.text} />
                      ) : m.text ? (
                        <Markdown text={m.text} mentor={!live && !m.error} />
                      ) : live && !m.error ? (
                        <p className="mentor-note">{t('mentor.working', { s: elapsed })}</p>
                      ) : null}
                      {m.error && (
                        <p className="mentor-error">
                          {errorText({ error: m.error, code: m.errorCode, vars: m.errorVars })}
                        </p>
                      )}
                      {m.role === 'assistant' && !live && (m.cost === null || (m.cost ?? 0) > 0) && (
                        <div className="mentor-cost" title={m.usage}>
                          {m.model ? `${m.model} · ` : ''}
                          {m.effort ? `${m.effort} · ` : ''}
                          {money(m.cost)}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              {call && call.turns.length > 0 && (
                <>
                  {call.turns.map((tu, i) =>
                    cleanSpeech(tu.text) ? (
                      <div key={`call-${i}`} className="mentor-msg-wrap">
                        <div className={'mentor-msg voice ' + tu.role}>
                          {tu.kind === 'typed' ? (
                            <StudentMessage text={tu.text} />
                          ) : (
                            <p>{cleanSpeech(tu.text)}</p>
                          )}
                        </div>
                      </div>
                    ) : null,
                  )}
                </>
              )}
              {call && call.phase !== 'ended'
                ? call.view?.codes.map((code, i) => (
                    <div key={`code-${i}`} className="mentor-msg-wrap">
                      <div className="mentor-msg assistant voice">
                        <Markdown text={code} mentor />
                      </div>
                    </div>
                  ))
                : null}
              {call?.view?.tools.length ? (
                <div className="mentor-call-tools">
                  {call.view.tools.map((line, i) => (
                    <div key={i} className="mentor-tool">
                      {line}
                    </div>
                  ))}
                </div>
              ) : null}
              <div ref={endRef} />
            </div>
          </SourceLinks.Provider>
          {call && (
            <div className={'mentor-call' + (inCall ? ' live' : '')}>
              <div className="mentor-call-row">
                <b>
                  {call.phase === 'connecting'
                    ? t('mentor.voice.connecting')
                    : call.phase === 'live'
                      ? `● ${t('mentor.voice.live')} ${clock(call.seconds)}`
                      : call.error
                        ? ''
                        : endedText(call.reason, call.view?.maxSeconds)}
                </b>
                <div className="spacer" />
                {inCall && (
                  <>
                    <label className="mentor-nudges" title={t('mentor.voice.nudgesTitle')}>
                      <input
                        type="checkbox"
                        checked={nudgesOn}
                        onChange={(e) => toggleNudges(e.target.checked)}
                      />
                      {t('mentor.voice.nudges')}
                    </label>
                    <button className="btn small" onClick={toggleMute} disabled={call.phase !== 'live'}>
                      {call.muted ? t('mentor.voice.unmute') : t('mentor.voice.mute')}
                    </button>
                    <button className="btn small danger" onClick={() => void endCall()}>
                      {t('mentor.voice.end')}
                    </button>
                  </>
                )}
                {!inCall && (
                  <button className="icon-btn" onClick={() => setCall(null)} aria-label={t('mentor.close')}>
                    ✕
                  </button>
                )}
              </div>
              {inCall && call.view?.capAsk != null && (
                <div className="mentor-cap" role="alert">
                  <b>{t('mentor.voice.capAsk', { cost: money(call.view.cost) })}</b>
                  <small>{t('mentor.voice.capWait', { s: call.view.askSeconds })}</small>
                  <div className="mentor-key-actions">
                    <button className="btn primary small" onClick={() => void keepGoing()}>
                      {t('mentor.voice.keepGoing')}
                    </button>
                    <button className="btn small" onClick={() => void endCall()}>
                      {t('mentor.voice.end')}
                    </button>
                  </div>
                </div>
              )}
              {call.error && <p className="mentor-error">{call.error}</p>}
              {call.view?.error && <p className="mentor-error">{errorText(call.view.error)}</p>}
              {(call.view || call.seconds > 0) && (
                <details className="mentor-call-about">
                  <summary>
                    Call · {money(call.view?.cost)}
                    {inCall && ' · check at $' + (call.view?.capAt ?? 2).toFixed(2)}
                  </summary>
                  <div className="mentor-meta">
                    {t('mentor.voice.cost', {
                      time: clock(call.seconds),
                      voiceModel: call.view?.voiceModel ?? '',
                      voice: money(call.view?.voiceCost),
                      backend: call.view?.backend ?? '',
                      backendCost: money(call.view ? call.view.backendCost : 0),
                    })}
                  </div>
                  {inCall && (
                    <div className="mentor-foot">
                      {t('mentor.voice.note')}{' '}
                      {t('mentor.voice.limit', { cap: `$${(call.view?.capAt ?? 2).toFixed(2)}` })}
                    </div>
                  )}
                </details>
              )}
            </div>
          )}
          {(total > 0 || unknownCost) && !inCall && (
            <div className="mentor-meta">
              {t('mentor.thisChat', { cost: money(total) })}
              {unknownCost ? t('mentor.plusUnknown') : ''}
            </div>
          )}
          <form
            className="mentor-input"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <DraftSketch text={draft} />
            <textarea
              ref={input}
              aria-label="Message the mentor"
              rows={2}
              value={draft}
              placeholder={t(inCall ? 'mentor.voice.placeholder' : 'mentor.placeholder')}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  void send();
                }
              }}
            />
            <div className="mentor-actions">
              {!inCall && (
                <select
                  value={chosenEffort}
                  onChange={(e) => setEffort(e.target.value)}
                  title={`${t('mentor.effort')}. ${effortHelp(chosenEffort)}`}
                  aria-label={t('mentor.effort')}
                >
                  {provider!.efforts.map((e) => (
                    <option key={e} value={e} title={effortHelp(e)}>
                      {e}
                    </option>
                  ))}
                </select>
              )}
              {busy ? (
                <button type="button" className="btn small" onClick={() => abortRef.current?.abort()}>
                  {t('mentor.stop')}
                </button>
              ) : (
                <button
                  className="btn primary small"
                  disabled={!draft.trim() || (inCall && (call.phase !== 'live' || call.view?.capAsk != null))}
                >
                  {t('mentor.send')} <Icon name="send" size={15} />
                </button>
              )}
              {openaiKey && !inCall && (
                <button
                  type="button"
                  className="btn small"
                  onClick={() => void startCall()}
                  disabled={busy}
                  title={t('mentor.voice.talkTitle')}
                >
                  <Icon name="mic" size={15} /> {t('mentor.voice.talk')}
                </button>
              )}
            </div>
          </form>
          {!inCall && <div className="mentor-foot">{effortHelp(chosenEffort)}</div>}
        </>
      )}
    </aside>
  );
}
