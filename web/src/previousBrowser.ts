type Previous = { entries: [string, string][] };

async function readPrevious(): Promise<Previous> {
  const response = await fetch('/api/previous-browser', { method: 'POST', headers: { 'X-Course-Import': '1' } });
  if (!response.ok) throw Error('The previous course port is busy. Close the old app and retry.');
  const { url, nonce } = await response.json();
  return new Promise((resolve, reject) => {
    const frame = document.createElement('iframe');
    frame.hidden = true;
    frame.title = 'Read saved study data';
    frame.referrerPolicy = 'no-referrer';
    const timeout = window.setTimeout(() => finish(), 12_000);
    function finish(result?: Previous) {
      window.clearTimeout(timeout);
      window.removeEventListener('message', receive);
      frame.remove();
      if (result) resolve(result);
      else reject(Error('This browser could not read the older course data.'));
    }
    function receive(event: MessageEvent) {
      if (event.source !== frame.contentWindow || event.origin !== new URL(url).origin || event.data?.nonce !== nonce)
        return;
      finish(event.data.error ? undefined : event.data);
    }
    window.addEventListener('message', receive);
    frame.src = url;
    document.body.appendChild(frame);
  });
}

export async function importPrevious() {
  const { entries } = await readPrevious();
  let added = 0;
  for (const [key, value] of entries) {
    if (!/^blockfall(:reading:|:examples:|:parts:|-tape:)/.test(key) || localStorage.getItem(key) !== null) continue;
    localStorage.setItem(key, value);
    added++;
  }
  return added;
}
