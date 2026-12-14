export const keys = [
  'ArrowLeft',
  'ArrowRight',
  'ArrowDown',
  'ArrowUp',
  'x',
  'z',
  'a',
  'c',
  ' ',
  'v',
  'up:ArrowLeft',
  'up:ArrowRight',
  'up:ArrowDown',
];

export function decode(text) {
  if (typeof text !== 'string' || text.length > 512) return null;
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const { kind } = data;
  if (kind === 'leave') return { kind };
  if (kind === 'join' && typeof data.name === 'string' && typeof data.code === 'string') {
    const name = data.name.trim();
    const code = data.code.trim().toUpperCase();
    if (!/^[A-Za-z0-9_]{2,14}$/.test(name)) return null;
    if (code !== '' && !/^[A-Z0-9]{4}$/.test(code)) return null;
    return { kind, name, code };
  }
  if (kind === 'ready' && typeof data.value === 'boolean') return { kind, value: data.value };
  if (kind === 'input') {
    const { round, seq, key } = data;
    if (!Number.isSafeInteger(round) || round < 1) return null;
    if (!Number.isSafeInteger(seq) || seq < 1 || !keys.includes(key)) return null;
    return { kind, round, seq, key };
  }
  return null;
}
