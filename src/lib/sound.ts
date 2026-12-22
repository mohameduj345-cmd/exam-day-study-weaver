// Sounds made on the device itself, so they work with no internet.
let ctx: AudioContext | null = null;

/** Browsers allow sound only after a touch; call this from one. */
export function unlockAudio() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
  } catch {
    // No sound on this device.
  }
}

function tone(freq: number, start: number, length: number, volume: number, type: OscillatorType) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const at = ctx.currentTime + start;
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + length + 0.05);
}

export function playTone(freq: number, length = 0.25) {
  unlockAudio();
  tone(freq, 0, length, 0.25, "sine");
}

/** Rings until the returned function is called. The wake-up alarm gets louder each round. */
export function startRinging(kind: "wake" | "bed"): () => void {
  unlockAudio();
  let round = 0;
  const play = () => {
    round += 1;
    if (kind === "wake") {
      const volume = Math.min(0.9, 0.25 + round * 0.06);
      for (const start of [0, 0.16, 0.32, 0.48]) tone(988, start, 0.11, volume, "square");
      try {
        navigator.vibrate([250, 120, 250]);
      } catch {
        // No vibration on this device.
      }
    } else {
      [523.25, 659.25, 783.99].forEach((freq, i) => tone(freq, i * 0.35, 0.9, 0.3, "sine"));
    }
  };
  play();
  const timer = window.setInterval(play, kind === "wake" ? 1000 : 4000);
  return () => window.clearInterval(timer);
}
