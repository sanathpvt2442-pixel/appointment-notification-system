import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";

import {
  initStorage,
  getDashboardSnapshot,
  registerAppointment,
  callAppointment,
  updateAppointmentStatus,
  removeAppointment,
} from "./src/services/appointmentService.js";
import { createSocketHub } from "./src/ws/socketHub.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

initStorage();

const app = express();
app.use(express.json());

// Serve static HTML/CSS/JS interfaces and local KeshavSoft npm packages for browser ESM import maps.
app.use(express.static(path.join(__dirname, "public")));
app.use("/vendor", express.static(path.join(__dirname, "node_modules")));

const server = http.createServer(app);
const { broadcast } = createSocketHub(server, getDashboardSnapshot);

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "appointment-notification-system" });
});

app.get("/api/appointments", (_req, res) => {
  try {
    res.json(getDashboardSnapshot());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/appointments/current", (_req, res) => {
  try {
    const snap = getDashboardSnapshot();
    res.json({
      currentCalled: snap.currentCalled,
      upNext: snap.upNext,
      recentlyCompleted: snap.recentlyCompleted,
      stats: snap.stats,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/appointments", (req, res) => {
  try {
    const created = registerAppointment({
      patientName: req.body?.patientName,
      mobile: req.body?.mobile,
    });
    broadcast("appointment:registered", { appointment: created });
    res.status(201).json({ appointment: created, ...getDashboardSnapshot() });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.patch("/api/appointments/:pk/call", (req, res) => {
  try {
    const called = callAppointment(req.params.pk);
    broadcast("appointment:called", { appointment: called });
    res.json({ appointment: called, ...getDashboardSnapshot() });
  } catch (err) {
    const status = err.message.includes("not found") ? 404 : 400;
    res.status(status).json({ error: err.message });
  }
});

app.patch("/api/appointments/:pk/status", (req, res) => {
  try {
    const updated = updateAppointmentStatus(req.params.pk, req.body?.status);
    const eventType = updated.status === "Called" ? "appointment:called" : "appointment:updated";
    broadcast(eventType, { appointment: updated });
    res.json({ appointment: updated, ...getDashboardSnapshot() });
  } catch (err) {
    const status = err.message.includes("not found") ? 404 : 400;
    res.status(status).json({ error: err.message });
  }
});

app.delete("/api/appointments/:pk", (req, res) => {
  try {
    const deleted = removeAppointment(req.params.pk);
    broadcast("appointment:updated", { deleted });
    res.json({ deleted, ...getDashboardSnapshot() });
  } catch (err) {
    const status = err.message.includes("not found") ? 404 : 400;
    res.status(status).json({ error: err.message });
  }
});

server.listen(PORT, () => {
  console.log(`Appointment Notification System running at http://localhost:${PORT}`);
  console.log(`  - Doctor / Registration Interface: http://localhost:${PORT}/`);
  console.log(`  - Waiting Room Display Interface : http://localhost:${PORT}/display.html`);
});
