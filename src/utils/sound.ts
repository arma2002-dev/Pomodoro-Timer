let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioContext) {
    sharedAudioContext = new AudioCtx();
  }
  if (sharedAudioContext.state === 'suspended') {
    sharedAudioContext.resume().catch(() => {
      // Ignore autoplay restriction errors until next user gesture
    });
  }
  return sharedAudioContext;
}

/**
 * Unlock / warm up Web Audio context on user interaction (e.g. clicking Start)
 */
export function prepareAudio(): void {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

/**
 * Plays a gentle, pleasant multi-note marimba/chime sound using Web Audio API.
 */
export function playCompletionChime(isMuted: boolean): void {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    // Warm pentatonic ascending chime: C5 -> E5 -> G5 -> C6
    const notes = [
      { freq: 523.25, delay: 0, duration: 0.75, gain: 0.16 },
      { freq: 659.25, delay: 0.16, duration: 0.85, gain: 0.15 },
      { freq: 783.99, delay: 0.32, duration: 1.0, gain: 0.14 },
      { freq: 1046.5, delay: 0.5, duration: 1.4, gain: 0.12 },
    ];

    notes.forEach(({ freq, delay, duration, gain: peakGain }) => {
      const startTime = now + delay;

      // Fundamental sine oscillator
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      // Soft harmonic overtone for bell warmth
      const harmonic = ctx.createOscillator();
      harmonic.type = 'triangle';
      harmonic.frequency.setValueAtTime(freq * 2, startTime);

      const masterGain = ctx.createGain();
      const harmonicGain = ctx.createGain();

      masterGain.gain.setValueAtTime(0.0001, startTime);
      masterGain.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.025);
      masterGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      harmonicGain.gain.setValueAtTime(0.0001, startTime);
      harmonicGain.gain.exponentialRampToValueAtTime(peakGain * 0.22, startTime + 0.015);
      harmonicGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.45);

      osc.connect(masterGain);
      harmonic.connect(harmonicGain);
      harmonicGain.connect(masterGain);
      masterGain.connect(ctx.destination);

      osc.start(startTime);
      harmonic.start(startTime);
      osc.stop(startTime + duration + 0.05);
      harmonic.stop(startTime + duration + 0.05);
    });
  } catch {
    // Fail silently if audio context cannot play
  }
}

/**
 * Subtle mechanical tick click when dragging dial minutes
 */
export function playDialTick(isMuted: boolean): void {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.022);

    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.03);
  } catch {
    // Ignore
  }
}

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!isNotificationSupported()) return 'denied';
  if (Notification.permission === 'granted') return 'granted';
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export function sendBrowserNotification(title: string, body: string): void {
  if (!isNotificationSupported()) return;
  if (Notification.permission !== 'granted') return;
  try {
    new Notification(title, {
      body,
      silent: true, // We handle sound with Web Audio API
    });
  } catch {
    // Ignore environments where Notification constructor is restricted
  }
}
