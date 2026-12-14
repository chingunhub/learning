export function pressure(count) {
  const n = Math.max(0, count);
  return n / (n + 8);
}

export function counter(count, time, still = false) {
  const power = pressure(count);
  const motion = still ? 0 : power ** 2;
  const wave = 0.7 * Math.sin(time / 47) + 0.3 * Math.sin(time / 13);
  return {
    power,
    scale: 1 + 0.1 * power,
    dx: 3 * motion * wave,
    lean: 0.075 * motion * Math.sin(time / 73),
  };
}
