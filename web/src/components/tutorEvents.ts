/** Open a question for editing. Only an explicit Send starts a provider request. */
export function askTutor(text: string) {
  window.dispatchEvent(new CustomEvent('blockfall:ask', { detail: text }));
}
export function reactToWork(ok: boolean) {
  window.dispatchEvent(new CustomEvent('blockfall:result', { detail: ok }));
}
