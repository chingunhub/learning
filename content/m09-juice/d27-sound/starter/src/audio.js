// Supplied for you: the part that talks to the browser's sound system. You don't need to change it.
//
// createBeeper() returns a function, beep(sound). Call it with an entry from SOUNDS in config.js,
// such as beep({ freq: 520, ms: 90, wave: 'sine' }), and the browser plays that tone, quietly.
//
// Browsers only allow sound after the player has pressed a key or clicked, so the sound system is
// not started until the first beep. Anywhere without sound (the task checks, for one), beep does nothing.

const VOLUME = 0.07; // out of 1. Game sounds should sit under the play, not on top of it.

export function createBeeper() {
  let audio = null;
  return function beep(sound) {
    const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AudioContext || !sound) return;
    try {
      if (!audio) audio = new AudioContext();
      if (audio.state === 'suspended') {
        // The device can refuse asynchronously even after a key press.
        audio.resume().catch(() => {});
      }
      const now = audio.currentTime;
      const seconds = sound.ms / 1000;
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.type = sound.wave;
      tone.frequency.value = sound.freq;
      // Start silent, rise quickly, and die away: a tone that starts or stops dead makes a click.
      volume.gain.setValueAtTime(0.0001, now);
      volume.gain.exponentialRampToValueAtTime(VOLUME, now + 0.008);
      volume.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
      tone.connect(volume);
      volume.connect(audio.destination);
      tone.start(now);
      tone.stop(now + seconds + 0.02);
    } catch {
      // No sound is never a reason to stop the game.
    }
  };
}
