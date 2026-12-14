import type { TraceProblem } from '../../../shared/trace';
import { api, type Files } from '../api';
import { playTrace } from './bridge';
import type { Recording } from './compare';

export type Trial = Recording | TraceProblem;

export async function record(
  text: string,
  files: Files | undefined,
  focus: string[] | undefined,
  signal: AbortSignal,
): Promise<Trial> {
  try {
    const result = await api.trace(text, files, focus);
    if ('error' in result) return result;
    if (signal.aborted) return { error: 'Closed' };
    const log = await playTrace(result, signal);
    return { ...log, points: result.points };
  } catch (error) {
    return { error: (error as Error).message };
  }
}
