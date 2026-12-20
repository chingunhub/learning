import { runId } from './learningRun';
import { startTransition, useEffect, useState } from 'react';

const listeners = new Set<() => void>();
const guards = new Set<() => Promise<void>>();
let currentPath = location.pathname;
let navigating = 0;

/** Native links, copied addresses and newly opened tabs all name the same run,
 * even if another tab has since changed the browser's default. */
export function courseHref(path: string) {
  const target = new URL(path, location.href);
  if (target.origin !== location.origin) return path;
  target.searchParams.set('run', runId);
  return target.pathname + target.search + target.hash;
}

if (!new URL(location.href).searchParams.has('run')) {
  history.replaceState(history.state, '', courseHref(location.href));
}
export function beforeNavigate(flush: () => Promise<void>) {
  guards.add(flush);
  return () => {
    guards.delete(flush);
  };
}
export async function flushEditors() {
  await Promise.all([...guards].map((flush) => flush()));
}

export async function navigate(to: string) {
  const target = new URL(to, location.href);
  if (target.origin !== location.origin) return;
  const { pathname: path, hash } = target;
  if (path === currentPath && hash === location.hash) {
    if (hash) window.dispatchEvent(new Event('blockfall:anchor'));
    return;
  }
  const request = ++navigating;
  try {
    await flushEditors();
  } catch {
    return;
  } // The editor keeps the draft and shows its save error.
  if (request !== navigating) return;
  history.pushState(null, '', courseHref(to));
  currentPath = path;
  listeners.forEach((l) => l());
  window.dispatchEvent(new Event('blockfall:anchor'));
}

window.addEventListener('popstate', async () => {
  const request = ++navigating;
  const target = location.pathname;
  try {
    await flushEditors();
  } catch {
    if (request === navigating) history.pushState(null, '', courseHref(currentPath));
    return;
  }
  if (request !== navigating) return;
  currentPath = target;
  listeners.forEach((l) => l());
  window.dispatchEvent(new Event('blockfall:anchor'));
});

export function usePath() {
  const [path, setPath] = useState(location.pathname);
  useEffect(() => {
    const l = () => startTransition(() => setPath(location.pathname));
    listeners.add(l);
    return () => void listeners.delete(l);
  }, []);
  return path;
}

/** Intercept clicks on same-origin links so navigation stays client-side. */
export function onLinkClick(e: React.MouseEvent<HTMLAnchorElement>) {
  const href = e.currentTarget.getAttribute('href');
  if (!href || !href.startsWith('/') || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)
    return;
  if (/^\/(preview|launch|reference|mine)\//.test(href)) return;
  e.preventDefault();
  navigate(href);
}
