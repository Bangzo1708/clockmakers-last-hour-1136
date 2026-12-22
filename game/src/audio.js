// audio.js — every sound in the workshop is synthesized with WebAudio:
// clicks, ratchet turns, the bell, locks. No audio files, no network.

let ctx = null;
let master = null;

function ensureContext() {
  if (typeof window === 'undefined') return null; // headless logic tests
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

// One struck partial: a sine/triangle tone with a fast attack and long decay,
// the building block for bells, chimes and metal.
function partial(freq, { type = 'sine', gain = 0.2, decay = 0.6, delay = 0 } = {}) {
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const env = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.008);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + decay + 0.05);
}

// Short filtered noise burst: paper, wood, a drawer sliding.
function noise({ gain = 0.12, decay = 0.15, freq = 900, delay = 0 } = {}) {
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * decay));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const env = ac.createGain();
  env.gain.value = gain;
  src.connect(filter).connect(env).connect(master);
  src.start(t0);
}

export const sfx = {
  click() { partial(1400, { type: 'square', gain: 0.05, decay: 0.05 }); },
  pickup() {
    partial(880, { gain: 0.12, decay: 0.25 });
    partial(1318, { gain: 0.1, decay: 0.35, delay: 0.07 });
  },
  paper() { noise({ gain: 0.1, decay: 0.25, freq: 2400 }); },
  drawer() { noise({ gain: 0.16, decay: 0.45, freq: 420 }); },
  ratchet() {
    for (let i = 0; i < 4; i++) partial(2200 - i * 250, { type: 'square', gain: 0.045, decay: 0.04, delay: i * 0.045 });
  },
  screw() {
    for (let i = 0; i < 6; i++) partial(3000 - i * 180, { type: 'square', gain: 0.03, decay: 0.03, delay: i * 0.06 });
  },
  keypadDigit() { partial(1046, { type: 'triangle', gain: 0.14, decay: 0.18 }); },
  denied() {
    partial(196, { type: 'sawtooth', gain: 0.09, decay: 0.3 });
    partial(185, { type: 'sawtooth', gain: 0.09, decay: 0.4, delay: 0.16 });
  },
  unlock() {
    partial(660, { type: 'triangle', gain: 0.16, decay: 0.2 });
    noise({ gain: 0.14, decay: 0.12, freq: 3200, delay: 0.05 });
    partial(990, { type: 'triangle', gain: 0.16, decay: 0.45, delay: 0.14 });
  },
  bell() {
    // Inharmonic partials, like a real cast bell.
    for (const [mult, gain, decay] of [[1, 0.3, 2.6], [2.02, 0.18, 1.9], [2.74, 0.12, 1.3], [3.76, 0.07, 0.8], [5.4, 0.04, 0.45]]) {
      partial(392 * mult, { gain, decay });
    }
  },
  chime() {
    [523, 659, 784, 1046].forEach((f, i) => partial(f, { gain: 0.13, decay: 0.9, delay: i * 0.13 }));
  },
  door() {
    noise({ gain: 0.2, decay: 0.9, freq: 240 });
    partial(98, { type: 'triangle', gain: 0.2, decay: 1.1, delay: 0.1 });
  },
  tick() { partial(1900, { type: 'square', gain: 0.025, decay: 0.03 }); },
};

// A soft room tone once the player has interacted: the great clock's tick,
// alternating pitch like a real escapement, under everything else.
let roomToneTimer = null;
export function startRoomTone() {
  if (roomToneTimer || !ensureContext()) return;
  let tock = false;
  roomToneTimer = setInterval(() => {
    partial(tock ? 1500 : 1900, { type: 'square', gain: 0.012, decay: 0.03 });
    tock = !tock;
  }, 1200);
}
