// Small synthesized sound effects, no audio files and no network: a shared AudioContext plays
// short filtered blips for the cast, the bite, the hook, the reel and the landing. Every sound is
// guarded so a browser that blocks audio before a first click stays silent without an error.

let ctx = null;

function ac() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  return ctx;
}

/** A single soft thump/blip: `freq` sweeps to `freq2`, `type` is the oscillator shape. */
function tone(freq, freq2, dur, type = 'sine', gain = 0.06) {
  const a = ac();
  if (!a) return;
  const now = a.currentTime;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq2), now + dur);
  g.gain.setValueAtTime(gain, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(g).connect(a.destination);
  osc.start(now);
  osc.stop(now + dur);
}

export const sfx = {
  cast() {
    tone(220, 90, 0.18, 'triangle', 0.05);
  },
  nibble() {
    tone(520, 420, 0.06, 'sine', 0.04);
  },
  dunk() {
    tone(180, 520, 0.12, 'square', 0.035);
  },
  hook() {
    tone(700, 900, 0.09, 'square', 0.05);
  },
  reel() {
    tone(120, 140, 0.05, 'sawtooth', 0.02);
  },
  snap() {
    tone(900, 120, 0.22, 'sawtooth', 0.07);
  },
  land() {
    tone(320, 90, 0.3, 'triangle', 0.07);
    tone(180, 70, 0.35, 'sine', 0.06);
  },
  buy() {
    tone(500, 700, 0.1, 'triangle', 0.05);
  },
};
