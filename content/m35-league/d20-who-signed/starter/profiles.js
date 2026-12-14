import { findDevice } from './keybag.js';
import { el, on } from './wire.js';
import { label } from './netScreen.js';
import './profiles.css';

export function node(tag, text = '', cls = '') {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  n.textContent = text;
  return n;
}
export function action(text, run) {
  const button = node('button', text);
  button.type = 'button';
  button.onclick = run;
  return button;
}

export function profiles(api) {
  const ranked = api.step >= 21;
  const panel = node('dialog', '', 'net-panel');
  panel.id = 'profiles';
  panel.innerHTML = `<header><strong>Practice league</strong><button id="close-profile">Done</button></header>
    <div id="account"></div>
    <form id="signin">
      <label>Practice name<input id="handle" maxlength="14" autocapitalize="off" autocomplete="off" placeholder="Your handle"></label>
      <button id="claim-profile" class="primary">Sign in or join</button>
    </form>
    <p id="device-note">Use a made-up name. Your practice key stays in this browser. This drill has its own local league.</p>
    <output id="identity-status" role="status"></output>
    <section id="people">
      <header><b id="table-name">Players</b><input id="search" type="search" placeholder="Find player" aria-label="Find player" maxlength="14" autocomplete="off"></header>
      <div id="directory"></div>
    </section>
    <section id="history" hidden><strong>Recent ranked games</strong><div id="rank-games"></div></section>`;
  document.body.append(panel);
  const launcher = action('League', () => {
    if (!api.online()) api.connect();
    if (!el('handle').value) el('handle').value = el('name').value;
    panel.showModal();
  });
  launcher.id = 'league';
  el('setup').before(launcher);
  on('close-profile', () => panel.close());
  const selection = node('div');
  selection.id = 'pool';
  selection.innerHTML = `<span id="badge"></span>
    <label><input type="checkbox" id="ladder"> Ranked duel</label>`;
  el('arrival').after(selection);
  const result = node('div');
  result.id = 'payout';
  result.hidden = true;
  el('leave').before(result);
  if (ranked) label('table-name', 'Standings');

  let scope = null,
    request = null,
    current = {},
    lastName = null,
    checking = false,
    first = null;
  let cached = '';
  const status = (message) => label('identity-status', message);
  api.profile = {
    panel,
    status,
    refresh: () => {
      cached = '';
      render(api.state());
    },
  };
  function finish(message) {
    checking = false;
    request = null;
    el('claim-profile').disabled = false;
    status(message);
  }
  async function identify() {
    const ask = request;
    if (!ask || !scope || checking) return;
    checking = true;
    try {
      const pair = await findDevice(scope, ask.name, api.parts.identity.device);
      if (request !== ask) return;
      ask.signer = pair.signer;
      if (!api.send({ kind: 'identify', name: ask.name, publicKey: pair.publicKey }))
        finish('Reconnect and try again.');
    } catch {
      finish('Could not open the local device store. Check browser storage or play as a guest.');
    }
  }
  async function sign(p) {
    const ask = request;
    if (!ask?.signer || p.name !== ask.name || typeof p.nonce !== 'string' || p.nonce.length > 120)
      return;
    try {
      const proof = await api.parts.identity.prove(ask.signer, ask.name, p.nonce);
      if (request === ask && !api.send({ kind: 'prove', signature: proof }))
        finish('Reconnect and try again.');
    } catch {
      finish('Could not sign the practice request.');
    }
  }
  el('signin').onsubmit = (e) => {
    e.preventDefault();
    const name = el('handle').value.trim();
    if (!/^[A-Za-z0-9_]{2,14}$/.test(name)) {
      status('Use 2–14 letters, digits or underscores.');
      return;
    }
    if (checking) return;
    status('Checking this browser…');
    el('claim-profile').disabled = true;
    request = { name };
    if (api.online()) identify();
    else api.connect();
  };
  function showRows() {
    if (!current.league) return;
    const search = el('search').value.trim().toLowerCase();
    const entries = current.league.filter((p) => p.name.toLowerCase().includes(search));
    const list = el('directory');
    list.replaceChildren();
    for (const p of entries) {
      const row = node('div', '', 'person');
      const name = node('div');
      name.append(node('strong', p.name), node('span', p.status));
      row.append(name);
      if (ranked) row.append(node('b', p.rating + ''));
      api.emit('person', row, p, current);
      list.append(row);
    }
    if (!entries.length)
      list.append(
        node('span', search ? 'No matching players.' : 'No accounts yet. Sign in above.'),
      );
  }
  el('search').oninput = showRows;
  function history(recent) {
    el('history').hidden = !recent?.length;
    if (!recent?.length) return;
    const list = el('rank-games');
    list.replaceChildren();
    for (const { names, delta, score } of recent) {
      const box = node('div');
      const win = score === 0.5 ? 'Drew' : score ? 'Won' : 'Lost';
      box.append(
        node('span', names[0] + ' · ' + win + ' vs ' + names[1]),
        node('b', (delta > 0 ? '+' : '') + delta),
      );
      list.append(box);
    }
  }
  function matchType() {
    const active = !!(current.me && ranked && el('ladder').checked);
    el('code').disabled = active;
    if (active) el('code').value = '';
    label('join', active ? 'Play ranked' : 'Join queue');
  }
  el('ladder').onchange = matchType;
  function render(data) {
    current = data;
    const { me } = data;
    const idle = data.phase === 'idle' && el('returning').hidden;
    launcher.hidden = !idle;
    selection.hidden = !idle || !me;
    result.hidden = !data.rating;
    if (data.rating) {
      const { names, ratings, delta } = data.rating;
      result.textContent = names
        .map((name, i) => {
          const step = i ? -delta : delta;
          return name + '  ' + ratings[i] + ' (' + (step > 0 ? '+' : '') + step + ')';
        })
        .join('    ·    ');
    }
    if (!idle && panel.open) panel.close();
    if (data.phase === 'lobby') {
      el('rule').disabled = data.ranked || data.seat !== 0;
      if (data.ranked) {
        label('group', 'Ranked duel · Room ' + data.round);
        if (!data.away)
          label('prompt', 'Both players confirm. Ranked uses the standard duel rules.');
      }
      data.players.forEach((p, i) => {
        if (!p.ready)
          label(
            'status' + i,
            (data.seat === i ? 'You · ' : '') + (p.signed ? 'Signed in' : 'Guest'),
          );
      });
    }
    if (data.band)
      label('prompt', 'Ranked · #' + data.place + ' in line · ' + data.band + ' rating range.');
    if (!idle) return;
    const signed = me?.name ?? '';
    if (signed !== lastName) {
      if (signed) {
        first = el('name').value;
        el('name').value = signed;
        el('name').dispatchEvent(new Event('input'));
      } else if (lastName) {
        el('name').value = first || 'Guest';
        el('name').dispatchEvent(new Event('input'));
      }
      el('ladder').checked = false;
      el('name').disabled = !!me;
      lastName = signed;
    }
    label('league', me ? (ranked ? 'League · ' + me.rating : 'My profile') : 'League');
    selection.querySelector('label').hidden = !ranked;
    matchType();
    if (me) label('badge', me.name + (ranked ? ' · ' + me.rating : ' · Signed in'));
    const hash = JSON.stringify([data.me, data.league, data.recent]);
    if (cached === hash) return;
    cached = hash;
    el('signin').hidden = el('device-note').hidden = !!me;
    el('account').replaceChildren();
    if (me) {
      const about = node('div');
      about.append(node('strong', me.name));
      if (ranked)
        about.append(
          node(
            'span',
            me.rating + ' rating · ' + me.won + 'W  ' + me.lost + 'L  ' + me.drawn + 'D',
          ),
        );
      el('account').append(
        about,
        action('Sign out', () => api.send({ kind: 'signout' })),
      );
    }
    el('people').hidden = !data.league;
    showRows();
    history(data.recent);
  }
  return {
    view: render,
    join(command) {
      command.ranked = !!(ranked && current.me && el('ladder').checked);
    },
    packet(data) {
      if (data.kind === 'league-info') {
        scope = data.scope;
        identify();
        return true;
      }
      if (data.kind === 'nonce') {
        sign(data);
        return true;
      }
      if (data.kind === 'league') {
        finish(data.message);
        if (!panel.open) api.tell(data.message);
        return true;
      }
      return false;
    },
    lost() {
      scope = null;
      finish('Connection closed.');
    },
    offline() {
      scope = null;
      finish('Connection closed.');
    },
  };
}
