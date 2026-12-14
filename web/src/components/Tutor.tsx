import { lazy, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { type Face, type Mood } from '../art/avatars.js';
import { Icon } from './Icon';
import { cast, faces, Mascot } from './Mascot';
import { Feature } from './Feature';
import type { MentorItem, TutorActivity } from './MentorPanel';
import { isBoolean, useMedia, usePreference } from './preferences';
import { useFloat } from './useFloat';
import { useWindowPane } from './useWindowPane';

const MentorPanel = lazy(() => import('./MentorPanel').then((m) => ({ default: m.MentorPanel })));

const isFace = (v: unknown): v is Face => typeof v === 'string' && Object.hasOwn(cast, v);
const tip = 'Drag to move or use the arrow keys. Hold Shift for bigger steps.';

export function Tutor({
  item,
  workbench,
  library,
}: {
  item: MentorItem | null;
  workbench: boolean;
  library: boolean;
}) {
  const [preferred, setOpen] = usePreference('blockfall-mentor-open', false, isBoolean);
  // A cold library tab has no discussion yet. Never dismiss a live session during navigation.
  const [persist, setPersist] = useState(preferred && !library);
  const open = preferred && persist;
  const [face, setFace] = usePreference<Face>('blockfall-mentor-face', 'master', isFace);
  const [showAvatar, setShowAvatar] = usePreference('blockfall-show-avatar', true, isBoolean);
  const [moved, setMoved] = usePreference('blockfall-mentor-moved', false, isBoolean);
  const small = useMedia('(max-width: 720px)');
  const docked = (workbench || small) && !moved;
  const origin = useRef({ x: 0, y: 0 });
  const [picking, setPicking] = useState(false);
  const [mood, setMood] = useState<Mood>('idle');
  const [activity, setActivity] = useState<TutorActivity>('idle');
  const [question, setQuestion] = useState<{ text: string }>();
  const [unread, setUnread] = useState(false);
  const [attention, setAttention] = useState(false);
  const lastActivity = useRef(activity);
  const toggle = useRef<HTMLButtonElement>(null);
  const bubble = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const win = useWindowPane('Blockfall · Mentor', 480, 720);
  const pos = useFloat(workbench);
  const away = win.detached;
  const rememberOrigin = () => {
    const rect = bubble.current!.getBoundingClientRect();
    origin.current = {
      x: rect.left + (rect.width - pos.portrait) / 2,
      y: rect.top + (rect.height - pos.portrait) / 2,
    };
  };
  const movePortrait = (dx: number, dy: number) => {
    if (docked) pos.place(origin.current.x + dx, origin.current.y + dy);
    else pos.avatar.move(dx, dy);
    setMoved(true);
  };
  const active = activity === 'live' || activity === 'connecting';
  const title = cast[face].name;
  const looking = mood === 'idle' && activity !== 'idle' ? 'focus' : mood;

  const raise = useCallback(() => {
    setOpen(true);
    setPersist(true);
    setUnread(false);
    setPicking(false);
    win.focus();
  }, [setOpen, win.focus]);
  const hide = useCallback(() => {
    if (attention) return;
    win.attach();
    setOpen(false);
    setPicking(false);
    requestAnimationFrame(() => (bubble.current ?? toggle.current)?.focus({ preventScroll: true }));
  }, [attention, win.attach, setOpen]);
  const press = open && !away ? hide : raise;
  useEffect(() => {
    function follow() {
      if (!away && window.innerWidth < 960) hide();
    }
    window.addEventListener('blockfall:follow', follow);
    return () => window.removeEventListener('blockfall:follow', follow);
  }, [away, hide]);

  useEffect(() => {
    if (!open && lastActivity.current === 'working' && activity === 'idle') setUnread(true);
    lastActivity.current = activity;
  }, [open, activity]);
  useEffect(() => {
    if (attention) raise();
  }, [attention, raise]);
  useEffect(() => {
    let timer = 0;
    const react = (e: Event) => {
      setMood((e as CustomEvent).detail ? 'win' : 'stun');
      clearTimeout(timer);
      timer = window.setTimeout(() => setMood('idle'), 1900);
    };
    window.addEventListener('blockfall:result', react);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('blockfall:result', react);
    };
  }, []);
  useEffect(() => {
    const ask = (e: Event) => {
      setQuestion({ text: (e as CustomEvent<string>).detail });
      raise();
    };
    const key = (e: KeyboardEvent) => {
      if (
        !document.querySelector('dialog[open]') &&
        (e.ctrlKey || e.metaKey) &&
        e.shiftKey &&
        e.key.toLowerCase() === 'm'
      ) {
        e.preventDefault();
        press();
      }
    };
    window.addEventListener('keydown', key);
    window.addEventListener('blockfall:ask', ask);
    return () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('blockfall:ask', ask);
    };
  }, [press, raise]);
  useEffect(() => {
    if (!open) return;
    const host = panel.current;
    if (!host) return;
    const target = host.querySelector<HTMLElement>('.mentor-input textarea, .tutor-face');
    target?.focus({ preventScroll: true });
  }, [open, away, question]);

  const facePicker = (
    <div className="face-picker" key={away ? 'window' : 'page'} role="group" aria-label="Mentor appearance">
      <header>
        <strong>Choose your mentor</strong>
        <button className="icon-btn" aria-label="Close appearance" onClick={() => setPicking(false)}>
          <Icon name="close" />
        </button>
      </header>
      <div className="face-grid">
        {faces.map((id) => (
          <button
            key={id}
            aria-pressed={id === face}
            onClick={() => setFace(id)}
            style={{ '--portrait': cast[id].color } as React.CSSProperties}
          >
            <Mascot face={id} mood={id === face ? 'bliss' : 'idle'} size={56} still={id !== face} />
            {cast[id].name}
          </button>
        ))}
      </div>
      <label>
        <input type="checkbox" checked={showAvatar} onChange={(e) => setShowAvatar(e.target.checked)} />
        Show floating avatar when minimized
      </label>
      <button
        className="btn small"
        onClick={() => {
          pos.reset();
          setMoved(false);
        }}
      >
        Reset size and position
      </button>
    </div>
  );
  const controls = (
    <div className="tutor-titlebar">
      <button
        className="tutor-face"
        style={{ '--portrait': cast[face].color } as React.CSSProperties}
        title="Choose a mentor"
        aria-label={`Choose a mentor, currently ${title}`}
        aria-expanded={picking}
        onClick={() => setPicking(!picking)}
      >
        <Mascot key={away ? 'window' : 'page'} face={face} size={45} mood={looking} />
        <Icon name="down" size={12} />
      </button>
      {away ? (
        <b className="tutor-grip">{title}</b>
      ) : (
        <div
          className="tutor-grip"
          {...pos.handle(pos.panel.move)}
          tabIndex={0}
          role="group"
          aria-label="Move mentor with arrow keys"
          title={tip}
          onDoubleClick={pos.reset}
        >
          <b>{title}</b>
          <Icon name="drag" size={15} />
        </div>
      )}
      {away ? (
        <button
          className="icon-btn"
          title="Return to Blockfall"
          aria-label="Return mentor to Blockfall"
          onClick={win.attach}
        >
          <Icon name="attach" />
        </button>
      ) : (
        <button
          className="icon-btn"
          title="Open in a separate window and drag it to another screen"
          aria-label="Pop out mentor"
          onClick={win.detach}
        >
          <Icon name="detach" />
        </button>
      )}
      <button
        className="icon-btn"
        title={active ? 'Minimize and stay in the call' : 'Minimize mentor'}
        aria-label="Minimize mentor"
        disabled={attention}
        onClick={hide}
      >
        <Icon name="minimize" />
      </button>
    </div>
  );

  return (
    <>
      {!open && showAvatar && (
        <button
          className={'tutor-launcher' + (docked ? ' in-toolbar' : '')}
          ref={bubble}
          aria-label={unread ? 'Read mentor reply' : 'Open mentor'}
          style={
            { ...(docked ? {} : pos.avatar.style), '--portrait': cast[face].color } as React.CSSProperties
          }
          title={`${title} · Open mentor. ${tip}`}
          onPointerDownCapture={rememberOrigin}
          onKeyDownCapture={rememberOrigin}
          {...pos.handle(movePortrait)}
          onClick={(e) => {
            if (!e.detail || !pos.suppress.current) raise();
          }}
        >
          <Mascot
            face={face}
            size={docked ? 45 : pos.portrait}
            mood={looking}
            facing={pos.avatar.style.left > innerWidth / 2 ? -1 : 1}
          />
          <span className={'tutor-state ' + activity + (unread ? ' unread' : '')}>
            <Icon name={unread ? 'new' : active ? 'mic' : 'chat'} size={14} />
          </span>
        </button>
      )}
      <button
        hidden={!open && showAvatar && docked}
        className={'icon-btn mentor-btn' + (open ? ' active' : '')}
        onClick={press}
        ref={toggle}
        aria-expanded={open}
        aria-label={away ? 'Focus mentor window' : 'Mentor'}
        title={away ? 'Focus mentor window' : 'Mentor · Ctrl + Shift + M'}
      >
        <Icon name={active ? 'mic' : away ? 'detach' : 'chat'} />
        <span>{active ? 'In call' : 'Mentor'}</span>
        {(unread || active) && <i className="attention-dot" />}
      </button>
      {createPortal(
        <>
          {persist && (
            <div className="tutor-position" hidden={!open || away} style={pos.panel.style}>
              {win.render(
                <div
                  className={'tutor-window' + (away ? ' detached' : '')}
                  role="dialog"
                  aria-label="Blockfall mentor"
                  ref={panel}
                  onKeyDown={(e) => {
                    if (
                      e.key === 'Escape' &&
                      !e.defaultPrevented &&
                      !(e.target as Element).closest('dialog[open]')
                    ) {
                      e.stopPropagation();
                      if (picking) setPicking(false);
                      else if (away) win.attach();
                      else hide();
                    }
                  }}
                >
                  {controls}
                  {picking && facePicker}
                  {win.blocked && (
                    <p role="alert" className="popup-blocked">
                      Your browser blocked the new window. Allow pop-ups for Blockfall and try again.
                    </p>
                  )}
                  <Feature name="mentor">
                    <MentorPanel
                      item={item}
                      visible={open}
                      detached={away}
                      question={question}
                      onActivity={setActivity}
                      onAttention={setAttention}
                      onOpen={raise}
                    />
                  </Feature>
                  {!away && (
                    <div
                      className={'tutor-size ' + pos.corner}
                      {...pos.handle(pos.resize)}
                      role="group"
                      tabIndex={0}
                      aria-label="Resize mentor with arrow keys"
                      title="Drag to resize or use the arrow keys"
                    >
                      <Icon name="resize" size={17} />
                    </div>
                  )}
                </div>,
              )}
            </div>
          )}
        </>,
        document.body,
      )}
    </>
  );
}
