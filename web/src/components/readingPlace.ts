import { useLayoutEffect, useSyncExternalStore, type RefObject } from 'react';
import { runId } from '../learningRun';
import type { CourseHit } from '../../../shared/search';

type Place = { i: number; key: string; dy: number; bottom: boolean };
const prefix = 'blockfall:reading:' + runId + ':';
const markKey = prefix + 'bookmarks';
const changes = 'blockfall:bookmarks';

function get(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Save the visible paragraph, since its pixel offset changes when a
 * sidebar opens or the reader moves to a different screen. The keys are
 * public heading text and block positions, never a quiz answer or note. */
function blocks(page: HTMLElement) {
  let key = '',
    i = 0;
  return Array.from(page.querySelectorAll<HTMLElement>(':scope > .prose > *'), (node) => {
    if (node.tagName === 'H2') {
      key = node.textContent;
      i = 0;
    }
    return { node, key, i: i++ };
  });
}

export function useReadingPlace(article: RefObject<HTMLElement | null>, key: string, active: boolean) {
  useLayoutEffect(() => {
    const page = article.current;
    const pane = page?.closest<HTMLElement>('.main');
    if (!active || !page || !pane) return;
    const storageKey = prefix + key;
    const items = blocks(page);
    if (!items.length) return;
    const reference = () =>
      pane.getBoundingClientRect().top + (page.querySelector('.reading-bar')?.clientHeight ?? 48) + 12;
    function measure(): Place | null {
      if (!pane || pane.scrollTop < 95) return null;
      const y = reference();
      const index = items.findIndex((item) => item.node.getBoundingClientRect().bottom > y);
      const { node, key, i } = items[index < 0 ? items.length - 1 : index];
      const rect = node.getBoundingClientRect();
      // For a very tall example, keep the same fraction of the way through.
      const dy = (y - rect.top) / Math.max(rect.height, 48);
      return { i, key, dy, bottom: pane.scrollHeight - pane.clientHeight - pane.scrollTop <= 2 };
    }
    let place: Place | null = null;
    let dirty = false;
    let timer = 0;
    function persist() {
      if (!dirty) return;
      try {
        if (place) localStorage.setItem(storageKey, JSON.stringify(place));
        else localStorage.removeItem(storageKey);
        dirty = false;
      } catch {
        /* private browsing still supports navigation */
      }
    }
    function restore(where: Place) {
      if (!pane || !pane.clientHeight) return;
      const found =
        items.find((v) => v.key === where.key && v.i === where.i) ?? items.find((v) => v.key === where.key);
      if (!found) return;
      const rect = found.node.getBoundingClientRect();
      if (where.bottom) pane.scrollTop = pane.scrollHeight;
      else pane.scrollTop += rect.top - reference() + where.dy * Math.max(rect.height, 48);
    }
    if (!location.hash) {
      try {
        const saved = JSON.parse(get(storageKey) ?? 'null');
        if (
          saved &&
          typeof saved.key === 'string' &&
          Number.isInteger(saved.i) &&
          Number.isFinite(saved.dy)
        ) {
          place = saved;
          restore(saved);
        }
      } catch {
        /* start at the introduction */
      }
    }
    function read() {
      // WebKit and Firefox may deliver automatic scroll anchoring before
      // ResizeObserver. Keep the last stable block until reflow finishes.
      if (!pane?.clientHeight || width !== page?.clientWidth) return;
      place = measure();
      dirty = true;
      clearTimeout(timer);
      timer = window.setTimeout(persist, 320);
    }
    let width = page.clientWidth;
    const observer = new ResizeObserver(() => {
      if (width !== page.clientWidth) {
        width = page.clientWidth;
        if (place) restore(place);
      }
    });
    observer.observe(page);
    pane.addEventListener('scroll', read, { passive: true });
    window.addEventListener('pagehide', persist);
    return () => {
      clearTimeout(timer);
      pane.removeEventListener('scroll', read);
      window.removeEventListener('pagehide', persist);
      observer.disconnect();
      persist();
    };
  }, [article, key, active]);
}

export type Mark = Required<Pick<CourseHit, 'key' | 'heading' | 'section'>>;
let transient: string | null = null;
function current() {
  return transient ?? get(markKey);
}
function listen(change: () => void) {
  function changed(e: StorageEvent) {
    if (e.key === markKey) {
      transient = null;
      change();
    }
  }
  window.addEventListener('storage', changed);
  window.addEventListener(changes, change);
  return () => {
    window.removeEventListener('storage', changed);
    window.removeEventListener(changes, change);
  };
}
function parse(raw: string | null): Mark[] {
  try {
    const value = JSON.parse(raw ?? '[]');
    if (Array.isArray(value))
      return value.filter(
        (entry) =>
          typeof entry?.key === 'string' &&
          typeof entry.heading === 'string' &&
          Number.isInteger(entry.section) &&
          entry.section >= 0,
      );
  } catch {
    /* A corrupt bookmark should not break the reader. */
  }
  return [];
}

export function useMarks() {
  return parse(useSyncExternalStore(listen, current));
}

export function toggleMark(mark: Mark) {
  const old = parse(current());
  const rest = old.filter((m) => m.key !== mark.key || m.section !== mark.section);
  if (rest.length === old.length) rest.unshift(mark);
  const next = JSON.stringify(rest);
  try {
    localStorage.setItem(markKey, next);
    transient = null;
  } catch {
    transient = next;
  }
  window.dispatchEvent(new Event(changes));
}
