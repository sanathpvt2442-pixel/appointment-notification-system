/**
 * Web Audio chime + optional Speech Synthesis announcement helper for Display screen.
 */
const SOUND_KEY = "clinic_sound_enabled";
const VOICE_KEY = "clinic_voice_enabled";

let sharedAudioCtx = null;

function getAudioContext() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function isSoundEnabled() {
  const saved = localStorage.getItem(SOUND_KEY);
  return saved === null ? true : saved === "true";
}

export function setSoundEnabled(enabled) {
  localStorage.setItem(SOUND_KEY, String(Boolean(enabled)));
  if (enabled) getAudioContext();
}

export function isVoiceEnabled() {
  return localStorage.getItem(VOICE_KEY) === "true";
}

export function setVoiceEnabled(enabled) {
  localStorage.setItem(VOICE_KEY, String(Boolean(enabled)));
}

export function unlockAudio() {
  getAudioContext();
}

export function playChime() {
  if (!isSoundEnabled()) return false;
  const ctx = getAudioContext();
  if (!ctx) return false;

  const now = ctx.currentTime;
  const notes = [
    { freq: 587.33, start: 0, duration: 0.22 }, // D5
    { freq: 880.0, start: 0.18, duration: 0.42 }, // A5
  ];

  for (const note of notes) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(note.freq, now + note.start);

    gain.gain.setValueAtTime(0.001, now + note.start);
    gain.gain.exponentialRampToValueAtTime(0.24, now + note.start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + note.start + note.duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + note.start);
    osc.stop(now + note.start + note.duration + 0.02);
  }
  return true;
}

export function announceAppointment(appointment) {
  if (!appointment) return;
  playChime();

  if (!isVoiceEnabled() || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const spokenToken = String(appointment.appointmentNo || "").replace("-", " ");
    const utterance = new SpeechSynthesisUtterance(
      `Appointment ${spokenToken}, ${appointment.patientName}, please proceed to the doctor room.`
    );
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors on restricted browsers
  }
}
