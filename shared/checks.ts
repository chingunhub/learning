/** A small description of the first observable mismatch, independent of
 * the assertion library. Raw values and hidden test code stay in the runner. */
export interface CheckReading {
  path: string;
  expected: string;
  actual: string;
  matrix?: {
    rows: number;
    columns: number;
    different: number[];
  };
}
export interface CheckLink {
  file: string;
  name: string;
}
export interface TestResult {
  name: string;
  passed: boolean;
  ms: number;
  message?: string;
  stack?: string;
  hint?: string;
  reading?: CheckReading;
  links?: CheckLink[];
}
