// Tiny WebAudio sound kit: pickup and delivery chimes, footsteps, gulls, sea wash.
// Everything is synthesised; no audio files ship with the game.
let context = null;
let muted = false;
let seaGain = null;

export function setMuted(value) { muted = value; if (seaGain) seaGain.gain.value = muted ? 0 : 0.035; }
export function isMuted() { return muted; }

/** Create the context on the first user gesture (browser autoplay rules). */
export function unlockAudio() {
  if (context) { if (context.state === 'suspended') context.resume(); return; }
  const Factory = window.AudioContext || window.webkitAudioContext;
  if (!Factory) return;
  context = new Factory();
  const length = context.sampleRate * 2;
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i += 1) { last = last * 0.97 + (Math.random() * 2 - 1) * 0.05; data[i] = last * 2.4; }
  const source = context.createBufferSource();
  source.buffer = buffer; source.loop = true;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 520;
  seaGain = context.createGain(); seaGain.gain.value = muted ? 0 : 0.035;
  source.connect(filter).connect(seaGain).connect(context.destination);
  source.start();
}

function tone(freq, when, length, type = 'sine', volume = 0.12) {
  if (!context || muted) return;
  const osc = context.createOscillator();
  const gain = context.createGain();
  const start = context.currentTime + when;
  osc.type = type; osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(gain).connect(context.destination);
  osc.start(start); osc.stop(start + length + 0.02);
}

export function playPickup() { tone(660, 0, 0.16, 'triangle'); tone(880, 0.09, 0.2, 'triangle'); }
export function playDelivery() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.3, 'triangle', 0.13)); }
export function playMount() { tone(392, 0, 0.14, 'square', 0.05); tone(587, 0.08, 0.18, 'square', 0.05); }
export function playGull() { tone(1180, 0, 0.22, 'sawtooth', 0.02); tone(940, 0.16, 0.26, 'sawtooth', 0.018); }
export function playStep() { tone(140 + Math.random() * 40, 0, 0.06, 'sine', 0.03); }
export function playWin() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.16, 0.5, 'triangle', 0.14)); }
export function playLose() { [392, 330, 262].forEach((f, i) => tone(f, i * 0.24, 0.5, 'triangle', 0.12)); }
