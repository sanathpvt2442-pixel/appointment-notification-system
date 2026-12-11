import { bindEvents } from "dom-primitive-bindings";
import { bindWs } from "ws-primitive-bindings";
import { createWsActions } from "../shared/ws-actions.js";
import { createDoctorDomActions } from "./dom-actions.js";
import {
  renderDoctorStats,
  renderCurrentCalledBanner,
  renderDoctorQueueTable,
  renderDirectoryWithJsonRenderers,
} from "./renderer.js";

const state = {
  appointments: [],
  currentCalled: null,
  stats: { total: 0, waiting: 0, called: 0, completed: 0 },
  statusFilter: "All",
  searchQuery: "",
  showDirectory: false,
};

function showAlert(message, variant = "success") {
  const box = document.getElementById("doctor-feedback");
  if (!box) return;
  box.className = `alert alert-${variant} py-2 px-3 small mb-3`;
  box.textContent = message;
  box.classList.remove("d-none");
  clearTimeout(showAlert._timer);
  showAlert._timer = setTimeout(() => box.classList.add("d-none"), 3500);
}

function updateConnectionIndicator({ connected, label }) {
  const dot = document.getElementById("doctor-ws-dot");
  const text = document.getElementById("doctor-ws-label");
  if (dot) dot.className = connected ? "live-dot" : "live-dot offline";
  if (text) text.textContent = label;
}

function updateFilterButtons() {
  document.querySelectorAll("[data-action='filter-status']").forEach((btn) => {
    const active = btn.dataset.status === state.statusFilter;
    btn.classList.toggle("btn-primary", active);
    btn.classList.toggle("btn-outline-secondary", !active);
  });
}

function renderAll() {
  renderDoctorStats(state.stats);
  renderCurrentCalledBanner(state.currentCalled, state.stats.waiting > 0);
  const filtered = renderDoctorQueueTable(
    state.appointments,
    state.statusFilter,
    state.searchQuery
  );
  updateFilterButtons();

  if (state.showDirectory) {
    renderDirectoryWithJsonRenderers(filtered);
  }
}

function applySnapshot(snapshot) {
  state.appointments = Array.isArray(snapshot.appointments) ? snapshot.appointments : [];
  state.currentCalled = snapshot.currentCalled || null;
  state.stats = snapshot.stats || state.stats;
  renderAll();
}

async function apiRequest(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

const controller = {
  setStatusFilter(status) {
    state.statusFilter = status;
    renderAll();
  },

  setSearchQuery(query) {
    state.searchQuery = query;
    renderAll();
  },

  toggleDirectoryView() {
    state.showDirectory = !state.showDirectory;
    const section = document.getElementById("directory-card");
    const btn = document.getElementById("toggle-directory-btn");
    if (section) section.classList.toggle("d-none", !state.showDirectory);
    if (btn) {
      btn.textContent = state.showDirectory
        ? "Hide json-renderers Directory"
        : "Show json-renderers Directory";
    }
    if (state.showDirectory) {
      renderAll();
    }
  },

  async submitRegistration(form) {
    const nameInput = document.getElementById("patientName");
    const mobileInput = document.getElementById("patientMobile");
    const patientName = nameInput?.value.trim() || "";
    const mobile = mobileInput?.value.replace(/\D/g, "") || "";

    if (patientName.length < 2) {
      showAlert("Please enter a valid patient name (at least 2 characters).", "danger");
      nameInput?.focus();
      return;
    }
    if (!/^[0-9]{10}$/.test(mobile)) {
      showAlert("Please enter a valid 10-digit mobile number.", "danger");
      mobileInput?.focus();
      return;
    }

    try {
      const data = await apiRequest("/api/appointments", {
        method: "POST",
        body: JSON.stringify({ patientName, mobile }),
      });
      form.reset();
      nameInput?.focus();
      applySnapshot(data);
      showAlert(
        `Registered ${data.appointment.appointmentNo} for ${data.appointment.patientName}.`,
        "success"
      );
    } catch (err) {
      showAlert(err.message, "danger");
    }
  },

  async callAppointment(pk) {
    try {
      const data = await apiRequest(`/api/appointments/${pk}/call`, { method: "PATCH" });
      applySnapshot(data);
      showAlert(
        `Calling ${data.appointment.appointmentNo} (${data.appointment.patientName}) on Display.`,
        "info"
      );
    } catch (err) {
      showAlert(err.message, "danger");
    }
  },

  async callNextWaiting() {
    const next = state.appointments.find((a) => a.status === "Waiting");
    if (!next) {
      showAlert("No waiting patients in the queue.", "warning");
      return;
    }
    await controller.callAppointment(next.pk);
  },

  async updateStatus(pk, status) {
    try {
      const data = await apiRequest(`/api/appointments/${pk}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      applySnapshot(data);
      showAlert(`Updated ${data.appointment.appointmentNo} to ${status}.`, "success");
    } catch (err) {
      showAlert(err.message, "danger");
    }
  },

  async deleteAppointment(pk) {
    try {
      const data = await apiRequest(`/api/appointments/${pk}`, { method: "DELETE" });
      applySnapshot(data);
      showAlert("Appointment removed from JSON storage.", "secondary");
    } catch (err) {
      showAlert(err.message, "danger");
    }
  },
};

async function connectWebSocket(wsBindings) {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  const wsUrl = `${protocol}//${window.location.host}/ws`;
  const socket = new WebSocket(wsUrl);

  const wsActions = createWsActions({
    onState: applySnapshot,
    onConnection: updateConnectionIndicator,
  });

  bindWs(socket, wsBindings, wsActions);

  socket.addEventListener("close", () => {
    setTimeout(() => connectWebSocket(wsBindings), 2500);
  });
}

async function initDoctorConsole() {
  const [domBindings, wsBindings, initialSnapshot] = await Promise.all([
    fetch("./js/doctor/dom-bindings.json").then((r) => r.json()),
    fetch("./js/shared/ws-bindings.json").then((r) => r.json()),
    apiRequest("/api/appointments"),
  ]);

  // KeshavSoft dom-primitive-bindings: single delegated listener setup (3-file pattern)
  bindEvents("doctor-workspace", domBindings, createDoctorDomActions(controller));

  applySnapshot(initialSnapshot);
  connectWebSocket(wsBindings);
}

initDoctorConsole().catch((err) => {
  console.error("Failed to initialize Doctor Console:", err);
  showAlert("Could not connect to server: " + err.message, "danger");
});
