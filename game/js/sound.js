// Cinder Clash — synthesized sound effects. WebAudio only, no audio files,
// no network. The context is created lazily on the first user gesture so
// headless loads and autoplay policies never throw.

let audio = null;

function context() {
  if (audio) return audio;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audio = new AC();
  } catch {
    audio = null;
  }
  return audio;
}

function tone(freq, dur, type, gain, slideTo) {
  const ac = context();
  if (!ac) return;
  const t0 = ac.currentTime;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type || 'square';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain || 0.12, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain, lowpass) {
  const ac = context();
  if (!ac) return;
  const t0 = ac.currentTime;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain || 0.15, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  let node = src;
  if (lowpass) {
    const f = ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lowpass;
    src.connect(f);
    node = f;
  }
  node.connect(g);
  g.connect(ac.destination);
  src.start(t0);
}

const PLAYERS = {
  hit() { tone(180, 0.09, 'square', 0.16, 90); noise(0.08, 0.14, 2400); },
  boltHit() { tone(320, 0.12, 'sawtooth', 0.14, 110); noise(0.1, 0.12, 3200); },
  block() { tone(620, 0.07, 'triangle', 0.12, 520); tone(930, 0.05, 'triangle', 0.07); },
  bolt() { tone(420, 0.18, 'sawtooth', 0.1, 900); },
  sweep() { noise(0.14, 0.13, 900); tone(120, 0.12, 'sine', 0.14, 70); },
  jump() { tone(260, 0.12, 'sine', 0.08, 520); },
  ko() { noise(0.5, 0.22, 1200); tone(90, 0.5, 'sine', 0.2, 40); },
  bell() { tone(880, 0.7, 'sine', 0.16); tone(1320, 0.5, 'sine', 0.06); },
  win() {
    // A short rising arpeggio; scheduled with timers so one call plays the phrase.
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => tone(f, 0.22, 'triangle', 0.14), i * 110);
    });
  },
  round() { tone(660, 0.12, 'triangle', 0.1, 880); },
};

export function playEvent(name) {
  const fn = PLAYERS[name];
  if (fn) {
    try { fn(); } catch { /* audio is decoration; a failure must never break the game */ }
  }
}

// Call from any real gesture so later sounds are allowed to play.
export function unlockAudio() {
  const ac = context();
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
}
