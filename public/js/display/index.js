import { bindWs } from "ws-primitive-bindings";
import { createWsActions } from "../shared/ws-actions.js";
import {
  announceAppointment,
  isSoundEnabled,
  isVoiceEnabled,
  playChime,
  setSoundEnabled,
  setVoiceEnabled,
  unlockAudio,
} from "../shared/audioNotifier.js";
import {
  renderNowServing,
  renderRecentHistory,
  renderWaitingList,
} from "./renderer.js";

function updateClock() {
  const el = document.getElementById("display-clock");
  if (!el) return;
  el.textContent = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function updateConnectionBadge({ connected, label }) {
  const dot = document.getElementById("display-ws-dot");
  const text = document.getElementById("display-ws-label");
  if (dot) dot.className = connected ? "live-dot" : "live-dot offline";
  if (text) text.textContent = label;
}

function applyDisplayState(data, flash = false) {
  renderNowServing(data.currentCalled || null, flash);
  renderWaitingList(data.upNext || []);
  renderRecentHistory(data.recentlyCompleted || []);

  const waitingBadge = document.getElementById("display-waiting-count");
  if (waitingBadge && data.stats) {
    waitingBadge.textContent = `${data.stats.waiting} Waiting`;
  }
}

function setupAudioControls() {
  const soundBtn = document.getElementById("toggle-sound-btn");
  const voiceBtn = document.getElementById("toggle-voice-btn");
  const testBtn = document.getElementById("test-sound-btn");

  const syncLabels = () => {
    const soundOn = isSoundEnabled();
    const voiceOn = isVoiceEnabled();
    if (soundBtn) {
      soundBtn.textContent = soundOn ? "Sound: ON" : "Sound: MUTED";
      soundBtn.className = soundOn ? "btn btn-sm btn-success" : "btn btn-sm btn-outline-light";
    }
    if (voiceBtn) {
      voiceBtn.textContent = voiceOn ? "Voice: ON" : "Voice: OFF";
      voiceBtn.className = voiceOn ? "btn btn-sm btn-info" : "btn btn-sm btn-outline-light";
    }
  };

  soundBtn?.addEventListener("click", () => {
    setSoundEnabled(!isSoundEnabled());
    syncLabels();
    if (isSoundEnabled()) playChime();
  });

  voiceBtn?.addEventListener("click", () => {
    unlockAudio();
    setVoiceEnabled(!isVoiceEnabled());
    syncLabels();
  });

  testBtn?.addEventListener("click", () => {
    unlockAudio();
    playChime();
  });

  // Unlock browser audio cleanly on first click anywhere on the display page.
  document.body.addEventListener("click", unlockAudio, { once: true });

  syncLabels();
}

function setupScreenLabel() {
  const params = new URLSearchParams(window.location.search);
  const screenName = params.get("screen")?.trim() || "Main Waiting Lobby";
  const badge = document.getElementById("display-screen-name");
  if (badge) badge.textContent = screenName;
}

async function connectWebSocket(wsBindings) {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  const socket = new WebSocket(`${protocol}//${window.location.host}/ws`);

  const wsActions = createWsActions({
    onState: (payload) => applyDisplayState(payload, false),
    onCalled: (appointment, payload) => {
      applyDisplayState(payload, true);
      announceAppointment(appointment);
    },
    onConnection: updateConnectionBadge,
  });

  bindWs(socket, wsBindings, wsActions);

  socket.addEventListener("close", () => {
    setTimeout(() => connectWebSocket(wsBindings), 2500);
  });
}

async function initDisplay() {
  setupScreenLabel();
  setupAudioControls();
  updateClock();
  setInterval(updateClock, 1000);

  const [wsBindings, currentSnapshot] = await Promise.all([
    fetch("./js/shared/ws-bindings.json").then((r) => r.json()),
    fetch("/api/appointments/current").then((r) => r.json()),
  ]);

  // Recover current appointment immediately on initial load / browser refresh.
  applyDisplayState(currentSnapshot, false);
  connectWebSocket(wsBindings);
}

initDisplay().catch((err) => {
  console.error("Failed to initialize Display screen:", err);
  updateConnectionBadge({ connected: false, label: "Offline" });
});
