import { useEffect } from 'react';

let allowed = false;
const interruptions = new Map<symbol, string>();

/** Unlike editor buffers, these activities cannot be flushed to a learning run. */
export function interruptionWarning() {
  return Array.from(new Set(interruptions.values())).join(' ');
}

/** The app already asked and saved before switching runs or shutting down. */
export function allowUnload() {
  allowed = true;
}

/** Ask only about work that can still be lost. A closed or restored page
 * can skip beforeunload, so persist the latest edit on pagehide. */
export function onUnloadFlush(flush?: () => void, atRisk: () => boolean = () => true) {
  const protect = (event: BeforeUnloadEvent) => {
    if (!allowed && atRisk() && navigator.userActivation?.hasBeenActive !== false) {
      event.preventDefault();
      event.returnValue = '';
    }
  };
  window.addEventListener('beforeunload', protect);
  if (flush) window.addEventListener('pagehide', flush);
  return () => {
    window.removeEventListener('beforeunload', protect);
    if (flush) window.removeEventListener('pagehide', flush);
  };
}

/** Chat and the reading pane share the main window even when detached. */
export function useProtectWork(active: boolean, warning: string) {
  useEffect(() => {
    if (!active) return;
    const token = Symbol();
    interruptions.set(token, warning);
    const release = onUnloadFlush();
    return () => {
      interruptions.delete(token);
      release();
    };
  }, [active, warning]);
}

export function installUnloadGuard() {
  window.addEventListener('pageshow', () => {
    allowed = false;
  });
  // In the editor Ctrl+S saves code. Elsewhere keep the browser's Save Page
  // dialog from appearing on top of the workspace.
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') e.preventDefault();
  });
}
