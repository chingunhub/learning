import { cleanView, type LearnerView } from '../../../shared/learnerView';
import type { Place } from './sourceMap';

interface Reader {
  key: string;
  read: (quiet: boolean) => LearnerView;
  find: (text: string) => Place | undefined;
  go: (place: Place) => void;
}
let drill: Reader | null = null;
export function registerReader(reader: Reader) {
  drill = reader;
  return () => {
    if (drill === reader) drill = null;
  };
}

/** Inline source references open on a click. Never interpret tutor output as markup or code. */
export function mentorLinks(key: string) {
  return {
    find(text: string) {
      if (!drill || drill.key !== key) return;
      const m = text.match(/^([\w./-]+\.[cm]?[jt]sx?)(?::(?:L)?(\d+)(?:[-–]\d+)?)?$/);
      if (!m) return;
      const file = drill.find(m[1]);
      if (file) return { ...file, line: Number(m[2]) || undefined };
    },
    go(place: Place) {
      if (drill?.key !== key) return;
      window.dispatchEvent(new Event('blockfall:follow'));
      drill.go(place);
    },
  };
}

function onScreen(page: HTMLElement, selector: string) {
  const viewport = page.closest('.task-scroll, .main')?.getBoundingClientRect();
  const start = (viewport?.top ?? 0) + 45;
  const end = viewport?.bottom ?? window.innerHeight;
  const centre = start + (end - start) * 0.47;
  let winner: HTMLElement | undefined;
  let distance = Infinity;
  for (const el of page.querySelectorAll<HTMLElement>(selector)) {
    const { top, bottom } = el.getBoundingClientRect();
    const visible = Math.min(bottom, end) - Math.max(top, start);
    const d = Math.abs((top + bottom) / 2 - centre);
    if (visible >= 50 && d < distance) {
      winner = el;
      distance = d;
    }
  }
  return winner;
}

export function readBrief(key: string, pane: HTMLElement | null, quiet: boolean) {
  const brief = pane?.querySelector<HTMLElement>('.task-scroll:not([hidden])');
  if (!brief) return;
  const view = inspectLesson(key, brief, true);
  return inspectTrace(key, view, brief.ownerDocument, quiet);
}

function inspectLesson(key: string, lesson: HTMLElement, brief = false): LearnerView {
  const section = lesson.querySelector<HTMLElement>('.reading-bar')?.dataset.section;
  const exp = onScreen(lesson, brief ? '.viz' : '.lab, .quiz, .viz, .prose > .codeblock');
  if (!exp) return { key, section };
  if (exp.classList.contains('viz')) {
    const step = exp.querySelector('.stepper .count')?.textContent;
    const caption = exp.querySelector('.stepper .caption')?.textContent;
    const probe = exp.querySelector<HTMLElement>('[data-probe]')?.dataset.probe;
    const n = Array.from(lesson.querySelectorAll('.viz')).indexOf(exp) + 1;
    const route = exp.querySelector('.flow-options')?.textContent;
    const choices = route
      ? Array.from(exp.querySelectorAll('.flow-options>button'))
          .map((b) =>
            [b.querySelector('span')?.textContent, b.querySelector('b')?.textContent]
              .filter(Boolean)
              .join(' → '),
          )
          .join(', ')
      : '';
    return {
      key,
      section,
      experiment:
        'Diagram ' +
        n +
        ' · ' +
        (exp.querySelector('.viz-title')?.textContent || section || (brief ? 'Brief' : 'Lesson')),
      choice: [step && 'Step ' + step, probe].filter(Boolean).join(' · '),
      readout: choices ? 'Available paths · ' + choices : (caption ?? undefined),
    };
  }
  if (exp.classList.contains('codeblock')) {
    const list = Array.from(lesson.querySelectorAll('.prose > .codeblock'));
    const count = exp.querySelectorAll('pre .line').length;
    return {
      key,
      section,
      experiment: 'Lesson example ' + (list.indexOf(exp) + 1) + ' · ' + count + ' lines',
      choice: exp.querySelector('.trace-link') ? 'Step through available' : undefined,
    };
  }
  if (exp.classList.contains('quiz')) {
    const chosen = exp.querySelector('.quiz-opt[aria-pressed="true"]');
    const readout = Array.from(exp.querySelectorAll('.quiz-opt'))
      .map((option, n) => n + 1 + '. ' + option.textContent)
      .join(' · ');
    return {
      key,
      section,
      readout,
      experiment: exp.querySelector('.quiz-q')?.textContent ?? 'Question',
      choice: chosen
        ? (chosen.classList.contains('right') ? 'Correct · ' : 'Try again · ') + chosen.textContent
        : 'No answer selected',
    };
  }
  const options = Array.from(
    exp.querySelectorAll('button[aria-pressed=true]:not(.cell, .vault-tile),input[type=range]'),
  )
    .slice(0, 5)
    .map((n) =>
      n.tagName === 'INPUT'
        ? (n.getAttribute('aria-label') ?? 'Slider') +
          ' ' +
          (n.getAttribute('aria-valuetext') ?? (n as HTMLInputElement).value)
        : n.textContent,
    )
    .filter(Boolean);
  return {
    key,
    section,
    experiment: exp.dataset.lab,
    readout: exp.querySelector('.lab-result')?.textContent ?? '',
    choice: options.join(' · '),
  };
}

// Take a reading on a question or a call. A popup still belongs to this window.
export function readView(key: string, quiet = false, tutor?: Document) {
  const lesson = document.querySelector<HTMLElement>('.lesson-page, .review-warmup[data-lesson]');
  const data =
    drill?.key === key
      ? drill.read(quiet)
      : lesson?.dataset.lesson === key
        ? inspectLesson(key, lesson)
        : undefined;
  if (!data) return;
  const picker = document.querySelector<HTMLElement>('.file-picker[open]');
  if (picker) {
    const file = picker.querySelector<HTMLSelectElement>('.import-controls select')?.value;
    const paths = file
      ? Array.from(picker.querySelectorAll('.import-route'))
          .map((path) =>
            Array.from(path.querySelectorAll('b,button,strong'))
              .map((el) => el.textContent)
              .join(' → '),
          )
          .join(' / ')
      : undefined;
    // Searches can contain any text the learner pasted. Only share the names
    // in the displayed path through the project, never the query or results.
    return cleanView(key, {
      key,
      file,
      panels: 'Project files',
      section: file ? 'Inspecting imports' : 'Finding project code',
      readout: paths,
    });
  }
  const versions = document.querySelector<HTMLElement>('.code-versions[open]');
  if (versions) {
    const view = versions.querySelector<HTMLElement>('.version-film');
    const file = versions.querySelector<HTMLSelectElement>('.diff-bar select')?.value;
    // The name and the saved code itself are private. The mentor's read_file
    // tool can see only the version in the editor.
    return cleanView(key, {
      key,
      panels: view ? 'Comparing two versions in Frame lab' : 'Comparing versions',
      file,
      experiment: view ? 'A is saved, B is current' : file ? 'Changed file' : 'Saved versions',
      preview: readPreview(view, quiet),
    });
  }
  return inspectTrace(key, data, tutor?.querySelector('.trace-player[open]') ? tutor : document, quiet);
}

export function readReference(key: string, pane: HTMLElement | null, quiet: boolean) {
  const lesson = pane?.querySelector<HTMLElement>('.reading-pane:not([hidden]) .inline-lesson');
  if (!lesson) return;
  const view = inspectLesson(key, lesson);
  view.lesson = lesson.dataset.lesson;
  const title = lesson.querySelector('h1')?.textContent;
  view.section = [title, view.section].filter((text, i) => text && (!i || text !== title)).join(' · ');
  return inspectTrace(key, view, lesson.ownerDocument, quiet);
}

export function readSolution(key: string, pane: HTMLElement | null, quiet: boolean) {
  const opened = pane?.querySelector<HTMLElement>('.solution-review');
  if (!opened) return;
  const select = opened.querySelector<HTMLSelectElement>('.solution-picker select');
  const file = select?.value ?? opened.querySelector('.solution-picker code')?.textContent;
  const comparing = opened.querySelector('.source-diff,.solution-same');
  const section = [comparing ? 'Comparing with the revealed solution' : 'Reading the revealed solution', file]
    .filter(Boolean)
    .join(' · ');
  return inspectTrace(key, { key, section }, opened.ownerDocument, quiet);
}

function inspectTrace(key: string, data: LearnerView, doc: Document, quiet: boolean) {
  const trace = doc.querySelector<HTMLElement>('.trace-player[open]');
  if (trace) {
    const editing = trace.dataset.editing === 'true';
    const moving = quiet && trace.dataset.playing === 'true';
    // Never send a scratch draft or console output as activity.
    data.experiment = editing
      ? 'Editing a trace example'
      : moving
        ? 'Playing a JavaScript trace'
        : 'JavaScript trace · ' + trace.dataset.trace;
    if (trace.querySelector('.sample-outcome')) {
      const side = trace.dataset.version === 'pinned' ? 'reference' : 'learner';
      data.experiment += ' · Same input, ' + side + ' code';
    }
    data.readout = editing || moving ? '' : trace.dataset.reading;
    data.choice = undefined;
  }
  return cleanView(key, data);
}

export function readPreview(pane: HTMLElement | null, quiet: boolean) {
  if (!pane) return;
  const lab = pane.querySelector<HTMLElement>('.frame-lab');
  const copied = lab?.ownerDocument.querySelector<HTMLDialogElement>('.move-lab[open]');
  if (copied) {
    const trace = inspectTrace('move', { key: 'move' }, copied.ownerDocument, quiet);
    return ['Board copy', copied.dataset.case, trace?.experiment, trace?.readout].filter(Boolean).join(' · ');
  }
  // The values inside a playing preview change every frame. Voice follows the
  // stable controls and paused readings. Chat can ask about a specific instant.
  if (quiet && lab?.dataset.live === 'true') return 'Running frame lab';
  const players = Array.from(pane.querySelectorAll('iframe'));
  const info = players
    .map((frame, i) => {
      try {
        const doc = frame.contentDocument;
        if (!doc) return '';
        const result = describePreview(doc, quiet && !lab).slice(0, players.length > 1 ? 180 : 425);
        if (!result) return '';
        return players.length === 1 ? result : (i ? 'B current · ' : 'A pinned · ') + result;
      } catch {
        return '';
      }
    })
    .filter(Boolean);
  const stamp = lab?.querySelector<HTMLElement>('.film-views')?.dataset.frame;
  const watch = lab?.querySelector<HTMLElement>('.frame-inspector')?.dataset.reading;
  return [stamp ? 'Frame ' + stamp : '', watch, info.join(' / ')].filter(Boolean).join(' · ');
}

/** The preview is a different app in each course. Limit observations to the
 * status controls and diagrams that ship with that preview. Keep multiplayer
 * names, profiles, codes and message history out of both chat and voice. */
export function describePreview(doc: Document, quiet = false) {
  const find = (selector: string) => doc.querySelector<HTMLElement>(selector);
  const text = (selector: string) => find(selector)?.textContent?.trim();
  const select = (id: string) =>
    find('select#' + id)
      ?.querySelector('option:checked')
      ?.textContent?.trim();
  const pressed = (id: string) => find('input#' + id)?.matches(':checked');
  const combine = (...words: (string | null | undefined | false)[]) => words.filter(Boolean).join(' · ');
  const number = (key: string, selector: string) => {
    const value = text(selector);
    if (value && /^\d+(?:\.\d+)?(?:\s*ms)?$/.test(value)) return key + ' ' + value;
  };
  const match = (selector: string, pattern: RegExp) => text(selector)?.match(pattern)?.[0];
  // A learner can paste a complete board or recording into the lab. Report the
  // visible exercise and outcome without sending the contents of either field.
  const station = find('#desk[data-mode]')?.dataset.mode;
  if (station && ['workshop','replay','trial','race'].includes(station)) {
    const goal = match('#goal-tag', /^(T-spin|Perfect) · [IJLOSTZ]{1,4}$/);
    const verdict = match('#message', /^(Solved|Impossible|Limit reached) · \d+ boards?\b|^\d+ legal landings\b|^(Invalid tape|Invalid board code|Goal missed|Goal verified|Personal best|Proof failed|Search cancelled|Search stopped)\b/);
    if (station === 'workshop') {
      const budget = doc.querySelector<HTMLInputElement>('input#budget')?.value;
      return combine(
        'Replay lab · Workshop', goal, match('#filled', /^\d+ blocks?$/),
        find('button#erase[aria-pressed=true]') ? 'Erase' : 'Paint',
        find('#solve:not([hidden])') && budget && /^\d{1,3}$/.test(budget) && 'Budget ' + budget,
        find('#solve[aria-busy=true]') && 'Searching', verdict,
      );
    }
    if (find('#frame-log:not([hidden])')) {
      return combine(
        'Replay lab · Input recorder',
        number('Frames', '#frame-count'),
        number('Quiet', '#quiet-count'),
        number('Events', '#input-count'),
        match('#pressed', /^(Left|Right|Drop|Turn|CCW|180°|Slide|Down|Hold) · [LRXCZASDH]$/),
      );
    }
    const live = match('#state', /^(Playing|REC)$/);
    const stable = !quiet || !live;
    const label = match('#run', /^(Stack study|Free play|Route proof|Saved duel|Imported duel|Demo duel|Input recorder|Imported run)$/);
    const left = find('#primary-field')?.getAttribute('aria-label');
    return combine(
      'Replay lab', station === 'replay' ? label ?? 'Replay' : station === 'race' ? 'Race' : 'Practice',
      station !== 'replay' && goal, live,
      stable && match('#position', /^Frame \d+( \/ \d+)?$/),
      stable && match('#pressed', /^(Left|Right|Drop|Turn|CCW|180°|Slide|Down|Hold) · [LRXCZASDH]$/),
      stable && left?.match(/\b[IJLOSTZ] row -?\d+, column -?\d+\b/)?.[0],
      stable && match('#primary-result', /^(Perfect clear|T-spin|Mini|[IJLOSTZ] locked)( · \d+ lines?)?$/),
      find('#diff:not([hidden])') && match('#delta', /^Frame \d+ · [a-z]{1,12}$|^No difference found\.$/i),
      station === 'race' && match('#race-vs', /^(You win|Dead heat|(Your best|Tape|Demo) wins)$/),
      verdict,
    );
  }
  // The networking demos contain text entered by other players. Read only
  // the public clock, counters and known states. Never copy handles, keys,
  // room codes, JSON, messages, sign-in fields or arbitrary status text.
  if (find('#link, #connection, #arrival, #peer')) {
    const link =
      match(
        '#signal,#link',
        /^(Online|Offline|Connecting|Opening|Joining|Reconnecting|Connected|Closed)\b/,
      ) ?? 'Multiplayer';
    if (find('#tally')) {
      return combine(
        link,
        'Server clock',
        number('Tick', '#tick'),
        number('Game', '#time'),
        number('Carry', '#carry'),
        ...[0, 1].map((i) =>
          combine(
            'Seat ' + (i ? 'B' : 'A'),
            match('#what' + i, /^[IJLOSTZ] · row -?\d+ · col -?\d+$/),
            number('Sent', '#sent' + i),
            number('Blocked', '#blocked' + i),
            number('Incoming', '#coming' + i),
            number('Queued', '#pending' + i),
            number('Ack', '#ack' + i),
          ),
        ),
      );
    }
    if (find('#sides')) {
      return combine(
        link,
        'Pairing',
        match('#place', /^(Waiting · #\d+|Live|Paired|Together|\d+ waiting)$/),
        ...[0, 1].map((i) =>
          combine('Seat ' + (i ? 'B' : 'A'), match('#what' + i, /^(Ready|Deciding|Empty|Paired)$/)),
        ),
        select('rule'),
      );
    }
    if (find('#circuit')) {
      return combine(
        link,
        find('#protocol:not([hidden])')
          ? 'Packet inspector'
          : find('#timing:not([hidden])')
            ? 'Round trips'
            : find('#hits:not([hidden])')
              ? 'Relay'
              : 'Socket echo',
        find('#delay:not([hidden])') && number('One way', '#ms'),
        number('Last', '#last'),
        number('Median', '#median'),
        number('Range', '#range'),
      );
    }
    if (find('#talk[open]')) return combine(link, 'Chat panel open');
    if (find('#profiles[open]')) return combine(link, 'Practice league panel open');
    if (find('#cinema:not([hidden])')) {
      const tick = doc.querySelector<HTMLInputElement>('#frame');
      const moving = text('#play-film') === 'Pause';
      const edited = doc.querySelector<HTMLSelectElement>('#edit')?.value !== '-1';
      return combine(
        link,
        'Replay',
        moving ? 'Playing' : 'Paused',
        select('speed'),
        moving && quiet ? undefined : tick && 'Tick ' + Number(tick.value) + ' / ' + Number(tick.max),
        edited ? 'Omitting an input' : 'Original',
        match(
          '#film-state',
          /^(First visible difference at tick \d+|No visible difference in the next \d+ ticks|Both final boards match the server|Replay differs from the final server picture|First six minutes only)/,
        ),
      );
    }
    // Network readings are deliberately numeric. A player can put arbitrary
    // text into a room, including the names drawn above the wells.
    const lobby = !!find('#home:not([hidden])');
    const network = !!find('#connection:not([hidden])');
    return combine(
      link,
      lobby && match('#title', /^(Looking for a match|Ready to play\?|Find a duel)$/),
      lobby &&
        [0, 1]
          .map((i) => match('#status' + i, /^(Ready|You|Deciding|Open seat)$/))
          .filter(Boolean)
          .join(' / '),
      select('rule'),
      select('scene'),
      number('Last', '#last'),
      number('Median', '#median'),
      number('Range', '#range'),
      find('#delay:not([hidden])') && number('One way', '#delay-ms,#ms'),
      network && find('#guess:not([hidden])') ? 'Prediction ' + (pressed('predict') ? 'on' : 'off') : '',
      network && !quiet && number('Tick', '#clock'),
      network && !quiet && number('Sent', '#tx'),
      network && !quiet && number('Received', '#rx'),
      network && number('Applied', '#ack'),
      ...['left', 'right'].map((side) => {
        const description = find('canvas#' + side + ':not([hidden])')?.getAttribute('aria-label');
        const score = description?.match(/\b\d+ lines?\. \d+ points?\b/);
        return score && side + ' ' + score[0];
      }),
    );
  }
  if (find('#forecast') && find('#states')) {
    const numbers = Array.from(doc.querySelectorAll('#states > div')).map((node) => {
      const title = node.querySelector('strong')?.textContent;
      const masks = Array.from(node.querySelectorAll('span'))
        .map((n) => n.textContent)
        .join(', ');
      return title + ' top down [' + masks + ']';
    });
    return combine(
      select('case'),
      select('shape'),
      number('Ceiling', '#cap'),
      text('#n'),
      text('#forecast'),
      ...numbers,
    );
  }
  if (find('#result') && find('.bench-tools')) {
    return combine(
      select('seat'),
      select('wait'),
      select('count'),
      select('profile'),
      select('policy'),
      text('#result'),
      text('#history li:first-child'),
      text('#note'),
    );
  }
  if (find('#choices') && find('#poster')) {
    const options = !!find('#wardrobe[open]');
    if (options && find('#control-body:not([hidden])')) {
      const values = Array.from(doc.querySelectorAll('#layout label')).map((row) => {
        const action = row.firstChild?.textContent;
        const key = row.querySelector('button')?.textContent;
        return action + ' = ' + key;
      });
      return combine('Arcade controls', ...values);
    }
    if (options)
      return combine(
        'Arcade appearance',
        select('look-scene'),
        select('look-skin'),
        select('look-board'),
        'Guide ' + select('look-guide'),
        'Garbage ' + select('look-garbage'),
        pressed('look-still') ? 'Reduced motion' : 'Full motion',
        pressed('look-sound') ? 'Sound on' : 'Sound off',
      );
    return combine(
      'Arcade',
      text('[data-shelf][aria-pressed=true]'),
      text('#game-name'),
      doc.querySelectorAll('#choices button').length + ' choices',
      text('#menu-help'),
      text('#save-notice'),
    );
  }
  if (find('#audit[open]')) {
    const rows = Array.from(doc.querySelectorAll('#audit tbody tr')).map((row) =>
      Array.from(row.querySelectorAll('td'))
        .map((n) => n.textContent)
        .join(' '),
    );
    return combine('Scene exit · live → left', ...rows, text('#audit p'));
  }
  if (find('#results[open]')) {
    return combine(
      'Results',
      text('#topics [aria-pressed=true]'),
      find('#race-table [aria-pressed=true]')?.getAttribute('aria-label'),
      text('#details p'),
    );
  }
  if (find('#tank'))
    return combine(
      text('.head b'),
      text('#device'),
      text('#play') === 'Pause' && 'Playing',
      text('#heatValue') && 'Heat ' + text('#heatValue'),
      quiet && text('#play') === 'Pause' ? undefined : text('#readout')?.slice(0, 220),
    );
  if (quiet && (text('#pause') === 'Pause' || text('#play') === 'Pause')) return 'Preview running';
  if (find('#fixture'))
    return combine(
      select('fixture'),
      select('scene'),
      text('#device'),
      text('#readout'),
      text('#pause') === 'Resume' && find('#scrub')
        ? 'Paused at ' + (find('#scrub') as HTMLInputElement).value + ' ms'
        : '',
      pressed('old') && 'Old timing',
    );
  const boards = Array.from(
    doc.querySelectorAll<HTMLElement>('canvas[aria-label]:not([aria-hidden=true],[hidden])'),
  )
    .filter((el) => el.clientWidth > 0)
    .slice(0, 3)
    .map((el) => el.getAttribute('aria-label'));
  return combine(
    select('mode'),
    select('pose'),
    select('join'),
    text('#alive'),
    select('pace'),
    select('scene'),
    select('skin'),
    text('#why'),
    text('.stage-status,#notice,#status'),
    ...boards,
    boards.length ? undefined : text('.stage-say'),
  );
}
