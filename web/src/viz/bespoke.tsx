import type { ComponentType } from 'react';
import { AccumulatorViz } from './AccumulatorViz';

/** Hand-built visuals referenced from lessons as ```viz <name>```. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const BESPOKE: Record<string, ComponentType<{ spec: any }>> = {
  accumulator: AccumulatorViz,
};
