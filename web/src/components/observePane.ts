/** The same nodes may move to another document without React unmounting
 * them. Chromium stops sending size changes to the first window's observer
 * after that move. Bind to the document actually doing layout each time. */
export const movedPane = 'blockfall:moved-pane';

export function observePane(read: () => void, first: Element, ...rest: Element[]) {
  const host = first.closest('.window-host');
  let observer: ResizeObserver;
  function bind() {
    observer?.disconnect();
    const Observer = first.ownerDocument.defaultView?.ResizeObserver ?? ResizeObserver;
    observer = new Observer(read);
    observer.observe(first);
    for (const element of rest) observer.observe(element);
  }
  bind();
  host?.addEventListener(movedPane, bind);
  return () => {
    host?.removeEventListener(movedPane, bind);
    observer.disconnect();
  };
}
