/** A small, bounded description of the active Blockfall activity.
 * No DOM, credentials, arbitrary page text, transcripts, or new learner files. */
export const viewLimits = {
  lesson: 120,
  section: 140,
  experiment: 140,
  readout: 360,
  choice: 180,
  file: 130,
  cursor: 105,
  panels: 112,
  preview: 450,
  error: 200,
  checks: 215,
};
export type ViewField = keyof typeof viewLimits;
export type LearnerView = { key: string } & Partial<Record<ViewField, string>>;

export function cleanView(key: string, input: unknown): LearnerView | undefined {
  if (!input || typeof input !== 'object') return;
  const source = input as Record<string, unknown>;
  if (!key || source.key !== key) return;
  const cleaned: LearnerView = { key };
  for (const name of Object.keys(viewLimits) as ViewField[]) {
    const value = source[name];
    if (typeof value !== 'string') continue;
    const field = value
      .slice(0, 1500)
      .replace(/\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{10,}/g, '[redacted]')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, viewLimits[name]);
    if (field) cleaned[name] = field;
  }
  return Object.keys(cleaned).length > 1 ? cleaned : undefined;
}
