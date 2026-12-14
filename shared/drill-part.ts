/** Public destinations for the numbered sections of a longer brief.
 * Symbols may still be missing. Never infer a destination from a solution. */
export interface DrillPart {
  title: string;
  file: string;
  symbol: string;
  /** A public fragment inside the declaration, e.g. a starter callback or TODO. */
  cue?: string;
}
