import { createContext, useLayoutEffect, useState } from 'react';
import type { CourseHit } from '../../../shared/search';

const openReference = 'blockfall:reference';
export const findTerm = 'blockfall:find';
export const requestSearch = (text: string) =>
  window.dispatchEvent(new CustomEvent(findTerm, { detail: text }));

/** Keep lesson results alongside a drill when an inline reader is
 * available. A locked drill or a review can fall back to the normal URL. */
export function offerReference(hit: CourseHit) {
  return !window.dispatchEvent(new CustomEvent<CourseHit>(openReference, { detail: hit, cancelable: true }));
}

// The outline is interactive even while the editor chunk or project is
// loading. Keep the most recent destination on that route until its reader
// mounts. Navigating elsewhere always retires the request.
export const InlineLesson = createContext<CourseHit | undefined>(undefined);

export function useInlineLesson(path: string, enabled: boolean) {
  const [pending, receive] = useState<{ path: string; hit: CourseHit }>();
  useLayoutEffect(() => {
    if (!enabled) return;
    const show = (event: Event) => {
      const hit = (event as CustomEvent<CourseHit>).detail;
      if (!hit?.key) return;
      event.preventDefault();
      receive({ path, hit: { ...hit } });
    };
    window.addEventListener(openReference, show);
    return () => {
      window.removeEventListener(openReference, show);
      receive(undefined);
    };
  }, [path, enabled]);
  return enabled && pending?.path === path ? pending.hit : undefined;
}

export function seekHeading(article: HTMLElement, section: number) {
  const win = article.ownerDocument.defaultView;
  if (!win) return;
  const scroll = article.closest<HTMLElement>('.task-scroll,.main');
  const target = section ? article.querySelectorAll<HTMLElement>('.prose > h2')[section - 1] : undefined;
  if (!scroll) return;
  if (!target) {
    scroll.scrollTop = 0;
    return;
  }
  // Only move the owning reader. scrollIntoView can also pan the drill.
  const offset = article.querySelector('.reading-bar')?.getBoundingClientRect().height ?? 46;
  scroll.scrollTop += target.getBoundingClientRect().top - scroll.getBoundingClientRect().top - offset - 12;
  for (const el of article.querySelectorAll('[data-found]')) el.removeAttribute('data-found');
  target.dataset.found = 'true';
  const id = win.setTimeout(() => target.removeAttribute('data-found'), 2400);
  return () => {
    win.clearTimeout(id);
    target.removeAttribute('data-found');
  };
}
