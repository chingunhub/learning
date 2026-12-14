import { movedPane } from './observePane';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/**
 * A second display for one existing React tree. The owner tab keeps the draft,
 * WebRTC connection and readers. Moving this host leaves them mounted even when
 * the window manager closes the companion. No new app, provider or account.
 */
export function useWindowPane(title: string, width: number, height: number) {
  const [host] = useState(() => document.createElement('div'));
  const slot = useRef<HTMLDivElement>(null);
  const remote = useRef<Window | null>(null);
  const [detached, setDetached] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const dispose = useRef<() => void>(() => {});
  const attach = useCallback(() => dispose.current(), []);

  useLayoutEffect(() => {
    host.className = 'window-host';
    if (!remote.current && slot.current && host.parentElement !== slot.current) {
      slot.current.append(host);
    }
  });
  useEffect(() => {
    window.addEventListener('pagehide', attach);
    window.addEventListener('blockfall:stop', attach);
    return () => {
      window.removeEventListener('pagehide', attach);
      window.removeEventListener('blockfall:stop', attach);
      attach();
    };
  }, [attach]);

  const focus = useCallback(() => remote.current?.focus(), []);
  function detach() {
    if (remote.current && !remote.current.closed) return focus();
    const child = window.open('', '_blank', `popup=yes,width=${width},height=${height},resizable=yes`);
    if (!child || child.closed) {
      setBlocked(true);
      return;
    }
    const doc = child.document;
    doc.title = title;
    doc.documentElement.lang = document.documentElement.lang;
    doc.body.className = 'window-body';
    const base = doc.createElement('base');
    base.href = document.baseURI;
    doc.head.append(base);
    // Copy only presentation. Slot callbacks, key storage and network requests live in the owner.
    document
      .querySelectorAll('head style, head link[rel="stylesheet"], head link[rel="icon"]')
      .forEach((node) => {
        // Production CSS lives in a hashed asset. An about:blank child can
        // miss its request (and layout would race the network in any case).
        // Copy the already parsed local rules before measuring the new panel.
        if (node instanceof HTMLLinkElement && node.rel === 'stylesheet' && node.sheet) {
          try {
            const css = doc.createElement('style');
            css.textContent = Array.from(node.sheet.cssRules, (rule) => rule.cssText).join('\n');
            css.media = node.media;
            doc.head.append(css);
            return;
          } catch {
            // The CSSOM of a cross-origin sheet may be inaccessible.
          }
        }
        doc.head.append(doc.importNode(node, true));
      });
    function sync() {
      const theme = document.documentElement.dataset.theme;
      if (theme) doc.documentElement.dataset.theme = theme;
      else delete doc.documentElement.dataset.theme;
    }
    sync();
    const theme = new MutationObserver(sync);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    doc.body.append(host);
    host.dispatchEvent(new Event(movedPane));
    remote.current = child;
    setBlocked(false);
    setDetached(true);

    function restore() {
      if (remote.current !== child) return;
      dispose.current = () => {};
      remote.current = null;
      theme.disconnect();
      child!.removeEventListener('pagehide', restore);
      // Use the original document even if the slot is temporarily hidden.
      document.adoptNode(host);
      slot.current?.append(host);
      host.dispatchEvent(new Event(movedPane));
      setDetached(false);
    }
    child.addEventListener('pagehide', restore);
    dispose.current = () => {
      restore();
      if (!child.closed) child.close();
    };
    child.focus();
  }

  return {
    attach,
    detach,
    focus,
    detached,
    blocked,
    render: (body: ReactNode) => (
      <>
        <div ref={slot} className="window-slot" />
        {createPortal(body, host)}
      </>
    ),
  };
}
