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

/** Help with an accidental Ctrl+W while writing code. The editor always sends
 * pending changes, including when the browser can't offer a confirmation.
 * Register only while there is a session to lose, so ordinary reading and
 * library pages can be refreshed or left without an unrelated warning. */
export function onUnloadFlush(flush?: () => void) {
  const protect = (event: BeforeUnloadEvent) => {
    if (!allowed && navigator.userActivation?.hasBeenActive !== false) {
      event.preventDefault();
      event.returnValue = '';
    }
    flush?.();
  };
  window.addEventListener('beforeunload', protect);
  return () => window.removeEventListener('beforeunload', protect);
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
  // In the editor Ctrl+S saves code. Elsewhere keep the browser's Save Page
  // dialog from appearing on top of the workspace.
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') e.preventDefault();
  });
}
