// All sound is synthesized with Web Audio at pull time — no audio files,
// nothing plays until the visitor both enables sound and pulls, and the
// context is only created inside a user gesture.

let ctx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (ctx) return ctx;
  try {
    ctx = new AudioContext();
  } catch {
    ctx = null;
  }
  return ctx;
}

/** A short, quiet mechanical rattle for a standard pull. */
export function playRattle(): void {
  const ac = getContext();
  if (!ac) return;
  const dur = 0.7;
  const buffer = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const t = i / data.length;
    // Sparse clicks over decaying noise, quiet throughout.
    const click = Math.random() < 0.002 ? 1 : 0;
    data[i] = (Math.random() * 2 - 1) * 0.05 * (1 - t) + click * 0.2 * (1 - t);
  }
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 1800;
  const gain = ac.createGain();
  gain.gain.value = 0.5;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start();
}

let rareStop: (() => void) | null = null;

/** A low sustained hum for a rare; quiet, and stoppable via stopRareTone. */
export function playRareTone(): void {
  const ac = getContext();
  if (!ac) return;
  stopRareTone();
  const osc = ac.createOscillator();
  osc.type = "sine";
  osc.frequency.value = 72;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.12, ac.currentTime + 0.8);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 4.5);
  osc.connect(gain).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + 4.6);
  rareStop = () => {
    try {
      gain.gain.cancelScheduledValues(ac.currentTime);
      gain.gain.setValueAtTime(0.0001, ac.currentTime);
      osc.stop();
    } catch {
      // Already stopped.
    }
    rareStop = null;
  };
  osc.onended = () => {
    rareStop = null;
  };
}

export function stopRareTone(): void {
  rareStop?.();
}
