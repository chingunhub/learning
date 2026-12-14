export type Face = 'master' | 'speed' | 'wide' | 'perfect' | 'counter' | 'adaptive' | 'stacker';
export type Mood = 'idle' | 'bliss' | 'focus' | 'win' | 'laugh' | 'stun' | 'relief' | 'smug' | 'hype' | 'rage';

export function drawAvatar(
  ctx: CanvasRenderingContext2D,
  id: Face,
  state: { mood: Mood; since: number; level?: number; beat?: { kind: string; at: number; power: number } },
  nowSeconds: number,
  facing?: number,
  reducedMotion?: boolean,
): void;
