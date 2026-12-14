// A selection applies to this tab until it explicitly switches. Another tab
// can compare the old course without redirecting saves or grading requests.
import { allowUnload } from './unloadGuard';
const pin = 'blockfall-active-run';
function initialId() {
  if (typeof window === 'undefined') return 'main';
  const query = new URL(location.href).searchParams.get('run');
  try {
    return query ?? sessionStorage.getItem(pin) ?? localStorage.getItem(pin) ?? 'main';
  } catch {
    return query ?? 'main';
  }
}
export const runId = initialId();
// A popup portal keeps its owner's JS realm. A separately loaded tab gets
// a distinct ID even if it inherited the same sessionStorage and URL.
export const deskId = crypto.randomUUID();
export function runUrl(path: string) {
  if (runId === 'main') return path;
  return path + (path.includes('?') ? '&' : '?') + 'run=' + encodeURIComponent(runId);
}
export function rememberRun(id: string) {
  try {
    sessionStorage.setItem(pin, id);
  } catch {
    /* the URL can still pin a run */
  }
}
export function switchRun(id: string) {
  rememberRun(id);
  try {
    localStorage.setItem(pin, id);
  } catch {
    /* the current tab still has the selection */
  }
  window.dispatchEvent(new Event('blockfall:stop'));
  allowUnload();
  location.replace('/?run=' + encodeURIComponent(id));
}
