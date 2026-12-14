import { el, on } from './wire.js';
import { label } from './netScreen.js';
import './signing.css';

// An opt-in bench for disposable practice keys. The dots represent
// a few bytes of public material. Private key bytes never leave Web Crypto.
export function signingDesk(api) {
  const { device, prove, check } = api.parts.identity;
  const dialog = document.createElement('dialog');
  dialog.id = 'signatures';
  dialog.className = 'net-panel';
  dialog.innerHTML = `<header><strong>Signature lab</strong><button id="close-keys">Done</button></header>
    <p>Make a practice key. Change one part of the signed request and check again.</p>
    <section id="pass-card">
      <span>Player</span><b id="subject">Master</b>
      <span>Challenge</span><b id="stamp">One</b>
      <span>Public key</span><canvas width="280" height="28" id="print" aria-label="Public key sample"></canvas>
      <span>Signature</span><canvas width="280" height="28" id="mark" aria-label="Signature sample"></canvas>
    </section>
    <div class="panel-actions">
      <button id="make-key">New key</button><button id="sign" disabled>Sign</button>
      <button class="primary" id="verify" disabled>Verify</button>
    </div>
    <div class="panel-actions">
      <button id="other-name">Change name</button><button id="other-stamp">Change challenge</button>
    </div>
    <output id="proof-result" role="status">Use New key to start. Nothing here is saved.</output>`;
  document.body.append(dialog);
  const button = document.createElement('button');
  button.id = 'key-lab';
  button.type = 'button';
  button.textContent = 'Signature lab';
  button.onclick = () => dialog.showModal();
  on('close-keys', () => dialog.close());
  if (api.step === 19) el('extras').append(button);
  else el('settings').querySelector('form').append(button);
  let pair = null,
    signature = null,
    name = 'Master',
    nonce = 'One',
    busy = false;
  function paint(id, value) {
    const canvas = el(id);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0a1429';
    ctx.fillRect(0, 0, 280, 28);
    if (!value) return;
    const raw = atob(value);
    for (let i = 0; i < 28; i++) {
      const n = raw.charCodeAt(i + 1);
      ctx.fillStyle = 'hsl(' + (155 + n * 0.6) + ' 80% ' + (56 + n * 0.1) + '%)';
      const height = 7 + (n % 18);
      ctx.fillRect(i * 10 + 1, (28 - height) / 2, 8, height);
    }
  }
  function update(message, ok = null) {
    label('subject', name);
    label('stamp', nonce);
    label('proof-result', message);
    el('proof-result').dataset.ok = String(ok);
    paint('print', pair?.publicKey);
    paint('mark', signature);
    el('sign').disabled = busy || !pair;
    el('verify').disabled = busy || !pair || !signature;
    el('make-key').disabled = el('other-name').disabled = el('other-stamp').disabled = busy;
  }
  async function run(action) {
    if (busy) return;
    busy = true;
    update('Working…');
    try {
      const result = await action();
      busy = false;
      update(...result);
    } catch (error) {
      busy = false;
      update('Check src/identity.js and the console.', false);
      console.error(error);
    }
  }
  on('make-key', () =>
    run(async () => {
      pair = await device();
      if (!pair?.signer || !pair.publicKey) return ['Finish device() first.'];
      return [
        signature
          ? 'New public key, old signature. Will it verify?'
          : 'Signing key ready. Sign the request.',
      ];
    }),
  );
  on('sign', () =>
    run(async () => {
      signature = await prove(pair.signer, name, nonce);
      return [signature ? 'Request signed. Try Verify.' : 'Finish prove() first.'];
    }),
  );
  on('verify', () =>
    run(async () => {
      const valid = await check(pair.publicKey, name, nonce, signature);
      return [
        valid
          ? 'Valid. Same key and same message.'
          : 'Rejected. Check the message, key and signature.',
        !!valid,
      ];
    }),
  );
  on('other-name', () => {
    name = name === 'Master' ? 'Perfect' : 'Master';
    update('Name changed. Try Verify.');
  });
  on('other-stamp', () => {
    nonce = nonce === 'One' ? 'Two' : 'One';
    update('Challenge changed. Try Verify.');
  });
  update('Use New key to start. Nothing here is saved.');
  return {};
}
