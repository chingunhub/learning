import { createContext } from 'react';
import type { Place } from './sourceMap';

export const SourceLinks = createContext<{
  find: (text: string) => Place | undefined;
  go: (place: Place) => void;
} | null>(null);
