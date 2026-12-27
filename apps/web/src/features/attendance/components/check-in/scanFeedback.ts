/**
 * Physical feedback for a scan result on the assistant's phone: a short vibration and an optional
 * tone, so the assistant knows the outcome without looking away from the student's screen.
 * The tone is synthesized (no audio asset) and only plays after the camera start gesture.
 */
let audio: AudioContext | null = null;

function tone(frequency: number, durationMs: number, startOffsetMs = 0) {
  const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  audio ??= new AudioCtx();
  const start = audio.currentTime + startOffsetMs / 1000;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.12, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationMs / 1000);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + durationMs / 1000 + 0.02);
}

/** Resumes the audio context inside a user gesture (browsers start it suspended). */
export function primeScanAudio() {
  try {
    const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    audio ??= new AudioCtx();
    void audio.resume();
  } catch {
    // Audio is a nicety; scanning works without it.
  }
}

export function signalScanResult(status: "success" | "error", withSound: boolean) {
  try {
    navigator.vibrate?.(status === "success" ? 60 : [90, 70, 90]);
  } catch {
    // Not supported (iOS Safari, desktop): the on-screen result still shows.
  }
  if (!withSound) return;
  try {
    if (status === "success") {
      tone(880, 90);
      tone(1320, 110, 95);
    } else {
      tone(240, 220);
    }
  } catch {
    // ignore
  }
}

const SOUND_KEY = "ev-scan-sound";
export function readScanSoundPref(): boolean {
  return localStorage.getItem(SOUND_KEY) !== "0";
}
export function writeScanSoundPref(on: boolean) {
  localStorage.setItem(SOUND_KEY, on ? "1" : "0");
}
