import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  initStorage,
  getDashboardSnapshot,
  registerAppointment,
  callAppointment,
  updateAppointmentStatus,
  removeAppointment,
} from "../src/services/appointmentService.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataFile = path.resolve(__dirname, "..", "data", "appointments.json");

test("Appointment CRUD and queue state transitions via @keshavsoft/kschema", () => {
  const backup = fs.readFileSync(dataFile, "utf-8");

  try {
    initStorage();

    // Validate malformed registration rejects cleanly
    assert.throws(() => registerAppointment({ patientName: "A", mobile: "123" }));

    const created = registerAppointment({
      patientName: "Test Patient",
      mobile: "9876543219",
    });
    assert.match(created.appointmentNo, /^APT-\d{3,}$/);
    assert.equal(created.status, "Waiting");

    const called = callAppointment(created.pk);
    assert.equal(called.status, "Called");

    const snapAfterCall = getDashboardSnapshot();
    assert.equal(snapAfterCall.currentCalled?.pk, created.pk);

    const completed = updateAppointmentStatus(created.pk, "Completed");
    assert.equal(completed.status, "Completed");

    const deleted = removeAppointment(created.pk);
    assert.equal(deleted.pk, created.pk);
  } finally {
    fs.writeFileSync(dataFile, backup, "utf-8");
  }
});
