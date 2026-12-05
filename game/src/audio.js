// All sound is synthesised with WebAudio: scan pings, discovery chords, soft alarms.
export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;
  function ensureContext() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return true;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    context = new AudioCtor();
    master = context.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(context.destination);
    return true;
  }
  function tone(frequency, seconds, type, volume, slideTo, delay) {
    if (!ensureContext()) return;
    const start = context.currentTime + (delay || 0);
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type || 'sine';
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume || 0.12, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.05);
  }
  return {
    unlock() { ensureContext(); },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted() { return muted; },
    scanPing() { tone(880, 0.7, 'sine', 0.1, 1760); tone(440, 0.9, 'sine', 0.05, 660, 0.08); },
    discoveryChord() {
      tone(523.25, 0.8, 'triangle', 0.12);
      tone(659.25, 0.8, 'triangle', 0.1, null, 0.12);
      tone(783.99, 1.1, 'triangle', 0.12, null, 0.24);
      tone(1046.5, 1.3, 'sine', 0.08, null, 0.36);
    },
    collect() { tone(720, 0.25, 'triangle', 0.1, 1080); },
    warning() { tone(220, 0.35, 'square', 0.05, 196); },
    thud() { tone(90, 0.4, 'sine', 0.22, 45); },
    dock() { tone(330, 0.5, 'triangle', 0.1); tone(495, 0.7, 'triangle', 0.09, null, 0.15); },
    fanfare() {
      [392, 523.25, 659.25, 783.99, 1046.5].forEach((note, index) => {
        tone(note, 0.9, 'triangle', 0.12, null, index * 0.16);
      });
    },
  };
}
