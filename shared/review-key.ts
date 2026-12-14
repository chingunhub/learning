/** Each spaced recall uses a different tutor conversation. */
export function reviewKey(key: string, cycle: string) {
  return 'recall/' + Date.parse(cycle) + '/' + key;
}
