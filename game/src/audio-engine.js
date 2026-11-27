// Engine sound: one small oscillator hum that follows the throttle.
export function createEngineAudio() {
  return { context: null, oscillator: null, gain: null, started: false };
}

export function startEngineAudio(audio) {
  if (audio.started) return;
  try {
    const ContextClass = window.AudioContext || window.webkitAudioContext;
    if (!ContextClass) return;
    audio.context = new ContextClass();
    audio.oscillator = audio.context.createOscillator();
    audio.gain = audio.context.createGain();
    audio.oscillator.type = 'sawtooth';
    audio.oscillator.frequency.value = 55;
    audio.gain.gain.value = 0.015;
    const filter = audio.context.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    audio.oscillator.connect(filter); filter.connect(audio.gain); audio.gain.connect(audio.context.destination);
    audio.oscillator.start();
    audio.started = true;
  } catch { audio.started = false; }
}

export function updateEngineAudio(audio, plane) {
  if (!audio.started || !audio.oscillator) return;
  const target = 48 + plane.throttle * 85 + plane.speedKts * 0.08;
  audio.oscillator.frequency.setTargetAtTime(target, audio.context.currentTime, 0.08);
  audio.gain.gain.setTargetAtTime(plane.crashed ? 0 : 0.012 + plane.throttle * 0.03, audio.context.currentTime, 0.1);
}
