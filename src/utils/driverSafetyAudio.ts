let sharedAudioCtx: AudioContext | null = null;
let backgroundMusicInterval: number | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === "suspended") {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function playDrowsySirenAlarm(muted = false): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sawtooth";

  // Urgent dual-tone wake-up alarm (780Hz <-> 1080Hz across 1.6s)
  osc.frequency.setValueAtTime(780, now);
  osc.frequency.setValueAtTime(1080, now + 0.2);
  osc.frequency.setValueAtTime(780, now + 0.4);
  osc.frequency.setValueAtTime(1080, now + 0.6);
  osc.frequency.setValueAtTime(780, now + 0.8);
  osc.frequency.setValueAtTime(1080, now + 1.0);
  osc.frequency.setValueAtTime(780, now + 1.2);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.28, now + 0.05);
  gain.gain.setValueAtTime(0.28, now + 1.35);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 1.55);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 1.6);
}

export function playHazardBeep(muted = false): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  for (let i = 0; i < 3; i += 1) {
    const start = now + i * 0.19;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(980, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.24, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.15);
  }
}

export function playSosCountdownTick(muted = false): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(660, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.14, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.13);
}

const DRIVING_RADIO_CHORDS = [
  [261.63, 329.63, 392.0], // C major calm
  [220.0, 261.63, 329.63], // A minor warm
  [174.61, 220.0, 261.63], // F major warm
  [196.0, 246.94, 293.66], // G major warm
];

export function startSafeDrivingAudioStream(muted = false): void {
  stopSafeDrivingAudioStream();
  if (muted || typeof window === "undefined") return;
  let step = 0;

  const playGentleChord = () => {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = DRIVING_RADIO_CHORDS[step % DRIVING_RADIO_CHORDS.length];
    step += 1;

    chord.forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.032, now + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.85);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.9);
    });
  };

  playGentleChord();
  backgroundMusicInterval = window.setInterval(playGentleChord, 2000);
}

export function stopSafeDrivingAudioStream(): void {
  if (backgroundMusicInterval !== null && typeof window !== "undefined") {
    window.clearInterval(backgroundMusicInterval);
    backgroundMusicInterval = null;
  }
}
