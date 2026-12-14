export function strength(distance) {
  const fraction = Math.min(1, Math.max(0, distance / 16));
  return 2 + 6 * fraction;
}

export function offset(distance, age, still = false) {
  if (still || age < 0 || age >= 400) return 0;
  const wave = Math.sin((age * Math.PI) / 100);
  const envelope = Math.exp(-age / 95);
  return strength(distance) * wave * envelope;
}
