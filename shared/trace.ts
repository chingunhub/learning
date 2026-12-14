/** A trace is an observation of one example run, separate from grading. */
export type TraceKind =
  'call' | 'each' | 'test' | 'step' | 'set' | 'return' | 'throw' | 'break' | 'continue' | 'wait' | 'resume';
export interface TracePoint {
  file: string;
  line: number;
  scope: string;
  kind: TraceKind;
  names: string[];
  expression?: string;
}
export interface TraceProgram {
  script: string;
  points: TracePoint[];
}
export interface TraceProblem {
  error: string;
  file?: string;
  line?: number;
}
export type TraceBuild = TraceProgram | TraceProblem;
export interface TraceStep {
  point: number;
  /** Index into calls, including across await. Missing at module scope. */
  call?: number;
  /** One entry per visible binding, plus the result of a test or return. */
  values: Sample[];
  turn: number;
  output: number;
  /** Number of commands applied to the practice canvas at this step. */
  drawn?: number;
}
export type PaintCommand =
  | { kind: 'size'; w: number; h: number }
  | {
      kind: 'fillRect' | 'clearRect';
      x: number;
      y: number;
      w: number;
      h: number;
      ink: string;
      alpha: number;
    };
/** Object identities survive across steps. Samples only hold plain data. */
export type Sample =
  | number
  | boolean
  | string
  | null
  | {
      type: string;
      id?: number;
      entries?: [string, Sample][];
      size?: number;
    };
/** Inclusive turn numbers. An unresolved invocation has no closing turn. */
export interface TraceCall {
  point: number;
  first: number;
  last?: number;
  mode: 'sync' | 'async' | 'generator';
}
export interface TraceChecks {
  total: number;
  failed: number;
  /** The next observation after the first failed console.assert. */
  first?: { turn: number; message: string };
}
export interface TraceLog {
  steps: TraceStep[];
  count: number;
  output: string[];
  error?: string;
  near?: number;
  paint?: PaintCommand[];
  calls?: TraceCall[];
  checks?: TraceChecks;
}
export const EXAMPLE = 'example.js';
