import { useCallback, useEffect, useState } from 'react';

export function usePreference<T>(key: string | null, fallback: T, validate: (value: unknown) => value is T) {
  const [value, update] = useState(() => {
    if (key === null) return fallback;
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? 'null');
      return validate(saved) ? saved : fallback;
    } catch {
      return fallback;
    }
  });
  const set = useCallback(
    (next: T) => {
      update(next);
      if (key === null) return;
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* private session */
      }
    },
    [key],
  );
  return [value, set] as const;
}

export const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean';

export function useMedia(query: string) {
  const [matches, set] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const media = matchMedia(query);
    const update = () => set(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [query]);
  return matches;
}
