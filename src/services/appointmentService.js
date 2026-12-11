import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { kschema } from "@keshavsoft/kschema";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..", "..");
const dataDir = path.join(projectRoot, "data");
const schemaDir = path.join(projectRoot, "config", "schemas");

const TABLE_NAME = "appointments";
const VALID_STATUSES = new Set(["Waiting", "Called", "Completed"]);

// Initialize KeshavSoft kschema with local JSON storage and schema folders.
export function initStorage() {
  fs.mkdirSync(dataDir, { recursive: true });
  const dataFile = path.join(dataDir, `${TABLE_NAME}.json`);
  if (!fs.existsSync(dataFile)) {
    fs.writeFileSync(dataFile, "[]", "utf-8");
  }

  kschema.loadConfig({
    DataPath: dataDir,
    SchemaPath: schemaDir,
  });
}

function getTable() {
  return kschema.table(TABLE_NAME);
}

function formatAppointmentNo(nextSeq) {
  return `APT-${String(nextSeq).padStart(3, "0")}`;
}

function computeNextAppointmentNo(rows) {
  let maxSeq = 0;
  for (const row of rows) {
    const match = String(row.appointmentNo || "").match(/(\d+)$/);
    const num = match ? Number.parseInt(match[1], 10) : Number(row.pk) || 0;
    if (num > maxSeq) maxSeq = num;
  }
  return formatAppointmentNo(maxSeq + 1);
}

export function getDashboardSnapshot() {
  const appointments = getTable().query.findAll();

  const currentCalled =
    appointments
      .filter((item) => item.status === "Called")
      .sort((a, b) => new Date(b.calledAt || 0) - new Date(a.calledAt || 0))[0] || null;

  const upNext = appointments.filter((item) => item.status === "Waiting");
  const completed = appointments
    .filter((item) => item.status === "Completed")
    .sort((a, b) => new Date(b.completedAt || b.createdAt || 0) - new Date(a.completedAt || a.createdAt || 0));

  const stats = {
    total: appointments.length,
    waiting: upNext.length,
    called: appointments.filter((item) => item.status === "Called").length,
    completed: completed.length,
  };

  return {
    appointments,
    currentCalled,
    upNext,
    recentlyCompleted: completed.slice(0, 5),
    stats,
  };
}

export function registerAppointment({ patientName, mobile }) {
  const cleanName = String(patientName || "").trim();
  const cleanMobile = String(mobile || "").replace(/\D/g, "");

  if (cleanName.length < 2) {
    throw new Error("Patient name must be at least 2 characters.");
  }
  if (!/^[0-9]{10}$/.test(cleanMobile)) {
    throw new Error("Mobile number must be exactly 10 digits.");
  }

  const table = getTable();
  const existing = table.query.findAll();
  const appointmentNo = computeNextAppointmentNo(existing);

  const inserted = table.mutate.insertWithChecks({
    appointmentNo,
    patientName: cleanName,
    mobile: cleanMobile,
    status: "Waiting",
    createdAt: new Date().toISOString(),
    calledAt: null,
    completedAt: null,
  });

  return inserted;
}

function updateFullRecord(pk, patch) {
  const table = getTable();
  const existing = table.query.findByPk(pk);
  if (!existing) {
    throw new Error(`Appointment #${pk} not found.`);
  }

  const updated = {
    ...existing,
    ...patch,
    pk: existing.pk,
  };

  return table.mutate.updateWithChecks(existing.pk, updated);
}

function closeActiveCalls(excludePk) {
  const table = getTable();
  const now = new Date().toISOString();
  const activeCalls = table.query.filterByColumns({ status: "Called" });

  for (const row of activeCalls) {
    if (Number(row.pk) !== Number(excludePk)) {
      updateFullRecord(row.pk, {
        status: "Completed",
        completedAt: row.completedAt || now,
      });
    }
  }
}

export function callAppointment(pk) {
  const targetPk = Number(pk);
  if (!Number.isInteger(targetPk) || targetPk <= 0) {
    throw new Error("Invalid appointment id.");
  }

  const existing = getTable().query.findByPk(targetPk);
  if (!existing) {
    throw new Error(`Appointment #${targetPk} not found.`);
  }

  // Move any previously called patient to Completed so the Display shows one clear active call.
  closeActiveCalls(targetPk);

  return updateFullRecord(targetPk, {
    status: "Called",
    calledAt: new Date().toISOString(),
    completedAt: null,
  });
}

export function updateAppointmentStatus(pk, status) {
  const targetPk = Number(pk);
  if (!Number.isInteger(targetPk) || targetPk <= 0) {
    throw new Error("Invalid appointment id.");
  }
  if (!VALID_STATUSES.has(status)) {
    throw new Error("Status must be Waiting, Called, or Completed.");
  }

  if (status === "Called") {
    return callAppointment(targetPk);
  }

  const patch = { status };
  if (status === "Completed") {
    patch.completedAt = new Date().toISOString();
  } else if (status === "Waiting") {
    patch.calledAt = null;
    patch.completedAt = null;
  }

  return updateFullRecord(targetPk, patch);
}

export function removeAppointment(pk) {
  const targetPk = Number(pk);
  if (!Number.isInteger(targetPk) || targetPk <= 0) {
    throw new Error("Invalid appointment id.");
  }
  return getTable().mutate.deleteWithChecks(targetPk);
}
