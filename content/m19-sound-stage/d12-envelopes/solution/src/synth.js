export function play(audio, notes, muted = false) {
  if (muted || !audio || !notes.length) return 0;
  const origin = audio.currentTime;
  for (const note of notes) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = note.type;
    osc.frequency.value = note.hz;
    osc.connect(gain);
    gain.connect(audio.destination);
    const start = origin + note.at / 1000;
    const end = start + note.ms / 1000;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(note.peak, start + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    gain.gain.linearRampToValueAtTime(0, end + 0.008);
    osc.start(start);
    osc.stop(end + 0.008);
  }
  return notes.length;
}
