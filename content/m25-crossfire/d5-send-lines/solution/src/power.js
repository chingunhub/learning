// These are the rules of our arena. Scoring and sending garbage are separate.
export function power(note) {
  if (!note?.rows) return { base: 0, extra: 0, charge: 0, total: 0 };
  const charge = note.broke >= 4 ? note.broke : 0;
  if (note.perfect) return { base: 10, extra: 0, charge, total: 10 + charge };

  const clear = note.spin === 'full' ? 2 * note.rows : [0, 0, 1, 2, 4][note.rows];
  const base = clear + Number(note.spin === 'mini') + Number(note.chain >= 2);
  const links = Math.max(0, note.combo - 1);
  let extra = 0;
  if (base > 0) extra = Math.floor((base * links) / 4);
  else if (links >= 15) extra = 3;
  else if (links >= 5) extra = 2;
  else if (links >= 1) extra = 1;
  return { base, extra, charge, total: base + extra + charge };
}
