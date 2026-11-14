/**
 * Tells the server this window is open, and says goodbye when it closes. A server started from the
 * desktop shortcut stops itself once the last window has gone; any other server ignores both calls.
 */
export function installPresence() {
  const alive = () => {
    void fetch('/api/alive', { method: 'POST', keepalive: true }).catch(() => {});
  };
  alive();
  window.setInterval(alive, 5000);
  // A page coming back from the background speaks up at once, in case its timers were being held back.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') alive();
  });
  // pagehide fires for a closed window and for a reload. The server waits a moment to tell them apart.
  window.addEventListener('pagehide', () => {
    navigator.sendBeacon('/api/goodbye');
  });
  // A page restored from the back-forward cache is open again.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) alive();
  });
}
