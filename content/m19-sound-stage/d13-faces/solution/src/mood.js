export function react(face, note, age) {
  if (!note || age < 0) return 'idle';
  const show = (mood, duration) => (age < duration ? mood : 'idle');
  if (note.perfect) return show(face === 'perfect' ? 'bliss' : 'win', 1600);
  if (note.clutch) return show(face === 'counter' ? 'smug' : 'relief', 1300);
  if (note.broke >= 3 || note.lost >= 3) return show(face === 'speed' ? 'rage' : 'stun', 1100);
  if (face === 'master' && note.spin !== 'none') return show('laugh', 1000);
  if (face === 'speed' && note.chain >= 6) return show('smug', 900);
  if (face === 'wide' && note.combo >= 4) return show('hype', 900);
  if (face === 'stacker' && note.rows === 4) return show('bliss', 900);
  return note.rows ? show('hype', 600) : show('focus', 240);
}
