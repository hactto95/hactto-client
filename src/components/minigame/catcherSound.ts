const MUTE_STORAGE_KEY = 'hactto_catcher_sfx_muted_v1';

type AudioContextConstructor = typeof AudioContext;

interface WindowWithWebkitAudio extends Window {
  webkitAudioContext?: AudioContextConstructor;
}

let audioCtx: AudioContext | null = null;
let cachedMuted: boolean | null = null;

export function getCatcherMuted(): boolean {
  if (cachedMuted !== null) return cachedMuted;
  try {
    cachedMuted = localStorage.getItem(MUTE_STORAGE_KEY) === '1';
  } catch {
    cachedMuted = false;
  }
  return cachedMuted;
}

export function setCatcherMuted(muted: boolean): void {
  cachedMuted = muted;
  try {
    localStorage.setItem(MUTE_STORAGE_KEY, muted ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

function getOrCreateAudioContext(): AudioContext | null {
  try {
    if (typeof window === 'undefined') return null;
    if (!audioCtx) {
      const Ctor =
        window.AudioContext ||
        (window as WindowWithWebkitAudio).webkitAudioContext;
      if (!Ctor) return null;
      audioCtx = new Ctor();
    }
    if (
      audioCtx.state === 'suspended' ||
      (audioCtx.state as string) === 'interrupted'
    ) {
      void audioCtx.resume().catch(() => {
        // ignore iOS/in-app browser resume rejection
      });
    }
    return audioCtx;
  } catch {
    return null;
  }
}

export function unlockCatcherAudio(): void {
  if (getCatcherMuted()) return;
  getOrCreateAudioContext();
}

function playTone(
  ctx: AudioContext,
  freq: number,
  durationSec: number,
  options: {
    type?: OscillatorType;
    gain?: number;
    delaySec?: number;
    endFreq?: number;
  } = {},
): void {
  const { type = 'sine', gain = 0.12, delaySec = 0, endFreq } = options;
  const start = ctx.currentTime + delaySec;
  const end = start + durationSec;

  const osc = ctx.createOscillator();
  const amp = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), end);
  }

  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.linearRampToValueAtTime(gain, start + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, end);

  osc.connect(amp);
  amp.connect(ctx.destination);

  osc.start(start);
  osc.stop(end + 0.02);
}

const COMBO_PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export function playCatchSound(combo: number): void {
  if (getCatcherMuted()) return;
  try {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return;
    const idx = Math.min(
      COMBO_PENTATONIC_HZ.length - 1,
      Math.max(0, combo - 1),
    );
    const root = COMBO_PENTATONIC_HZ[idx];
    playTone(ctx, root, 0.14, { type: 'sine', gain: 0.14 });
    playTone(ctx, root * 1.5, 0.11, {
      type: 'triangle',
      gain: 0.06,
      delaySec: 0.025,
    });
  } catch {
    // non-blocking audio fallback
  }
}

export function playMissSound(): void {
  if (getCatcherMuted()) return;
  try {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return;
    playTone(ctx, 175, 0.16, {
      type: 'triangle',
      gain: 0.13,
      endFreq: 105,
    });
  } catch {
    // non-blocking audio fallback
  }
}

export function playUrgentTickSound(): void {
  if (getCatcherMuted()) return;
  try {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return;
    playTone(ctx, 920, 0.045, {
      type: 'sine',
      gain: 0.055,
      endFreq: 760,
    });
  } catch {
    // non-blocking audio fallback
  }
}

export function playWinFanfare(): void {
  if (getCatcherMuted()) return;
  try {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((hz, i) => {
      playTone(ctx, hz, i === notes.length - 1 ? 0.28 : 0.13, {
        type: 'triangle',
        gain: 0.12,
        delaySec: i * 0.075,
      });
    });
  } catch {
    // non-blocking audio fallback
  }
}

export function playLoseSound(): void {
  if (getCatcherMuted()) return;
  try {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return;
    playTone(ctx, 329.63, 0.16, { type: 'sine', gain: 0.1 });
    playTone(ctx, 246.94, 0.24, {
      type: 'sine',
      gain: 0.1,
      delaySec: 0.14,
    });
  } catch {
    // non-blocking audio fallback
  }
}
