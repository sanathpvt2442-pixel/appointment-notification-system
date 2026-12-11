import jsonToDom from "@keshavsoft/json-to-dom";
import renderComponent from "json-renderers";

function formatTime(isoString) {
  if (!isoString) return "—";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function getStatusPillSpec(status) {
  const lower = String(status || "Waiting").toLowerCase();
  const variantClass =
    lower === "called"
      ? "status-pill-called"
      : lower === "completed"
        ? "status-pill-completed"
        : "status-pill-waiting";

  return {
    tagName: "span",
    attributes: { class: `status-pill ${variantClass}` },
    children: [
      ...(lower === "called"
        ? [{ tagName: "span", attributes: { class: "live-dot" } }]
        : []),
      { tagName: "span", textContent: status },
    ],
  };
}

export function renderDoctorStats(stats = { total: 0, waiting: 0, called: 0, completed: 0 }) {
  const cards = [
    { label: "Total Registered", value: stats.total, tone: "text-dark" },
    { label: "Waiting in Queue", value: stats.waiting, tone: "text-warning" },
    { label: "Currently Called", value: stats.called, tone: "text-success" },
    { label: "Completed", value: stats.completed, tone: "text-secondary" },
  ];

  jsonToDom({
    jsonSpec: {
      tagName: "div",
      attributes: { class: "row g-3" },
      children: cards.map((card) => ({
        tagName: "div",
        attributes: { class: "col-6 col-md-3" },
        children: [
          {
            tagName: "div",
            attributes: { class: "stat-card p-3 h-100" },
            children: [
              {
                tagName: "div",
                attributes: { class: "text-uppercase text-muted fw-semibold small" },
                textContent: card.label,
              },
              {
                tagName: "div",
                attributes: { class: `stat-value mt-1 ${card.tone}` },
                textContent: String(card.value ?? 0),
              },
            ],
          },
        ],
      })),
    },
    targetHtmlId: "doctor-stats-container",
  });
}

export function renderCurrentCalledBanner(currentCalled, hasWaiting) {
  const bannerBody = currentCalled
    ? [
        {
          tagName: "div",
          attributes: { class: "d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3" },
          children: [
            {
              tagName: "div",
              children: [
                {
                  tagName: "div",
                  attributes: { class: "d-flex align-items-center gap-2 mb-1" },
                  children: [
                    { tagName: "span", attributes: { class: "live-dot" } },
                    {
                      tagName: "span",
                      attributes: { class: "text-uppercase small fw-bold text-success" },
                      textContent: "Now Serving on Display",
                    },
                  ],
                },
                {
                  tagName: "div",
                  attributes: { class: "d-flex flex-wrap align-items-baseline gap-2" },
                  children: [
                    {
                      tagName: "span",
                      attributes: { class: "token-badge fs-3 text-dark" },
                      textContent: currentCalled.appointmentNo,
                    },
                    {
                      tagName: "span",
                      attributes: { class: "fs-4 fw-bold text-dark" },
                      textContent: currentCalled.patientName,
                    },
                    {
                      tagName: "span",
                      attributes: { class: "text-muted small" },
                      textContent: `• Mobile: ${currentCalled.mobile} • Called at ${formatTime(currentCalled.calledAt)}`,
                    },
                  ],
                },
              ],
            },
            {
              tagName: "div",
              attributes: { class: "d-flex flex-wrap gap-2" },
              children: [
                {
                  tagName: "button",
                  textContent: "Re-call & Chime",
                  attributes: {
                    type: "button",
                    class: "btn btn-outline-success btn-sm fw-semibold",
                    "data-action": "call",
                    "data-pk": String(currentCalled.pk),
                  },
                },
                {
                  tagName: "button",
                  textContent: "Mark Completed",
                  attributes: {
                    type: "button",
                    class: "btn btn-success btn-sm fw-semibold",
                    "data-action": "complete",
                    "data-pk": String(currentCalled.pk),
                  },
                },
              ],
            },
          ],
        },
      ]
    : [
        {
          tagName: "div",
          attributes: { class: "d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2" },
          children: [
            {
              tagName: "div",
              children: [
                {
                  tagName: "div",
                  attributes: { class: "fw-bold text-dark" },
                  textContent: "No patient is currently called",
                },
                {
                  tagName: "div",
                  attributes: { class: "text-muted small" },
                  textContent: hasWaiting
                    ? "Click 'Call Next Waiting' or pick any waiting patient below."
                    : "Register a patient using the form to start the queue.",
                },
              ],
            },
            ...(hasWaiting
              ? [
                  {
                    tagName: "button",
                    textContent: "Call Next Waiting",
                    attributes: {
                      type: "button",
                      class: "btn btn-primary btn-sm fw-semibold",
                      "data-action": "call-next",
                    },
                  },
                ]
              : []),
          ],
        },
      ];

  jsonToDom({
    jsonSpec: {
      tagName: "div",
      attributes: { class: "called-banner p-3 p-md-4" },
      children: bannerBody,
    },
    targetHtmlId: "doctor-current-banner",
  });
}

function buildActionButtonsSpec(appt) {
  const buttons = [];

  if (appt.status === "Waiting") {
    buttons.push({
      tagName: "button",
      textContent: "Call",
      attributes: {
        type: "button",
        class: "btn btn-primary btn-sm fw-semibold",
        "data-action": "call",
        "data-pk": String(appt.pk),
      },
    });
  } else if (appt.status === "Called") {
    buttons.push({
      tagName: "button",
      textContent: "Re-call",
      attributes: {
        type: "button",
        class: "btn btn-outline-primary btn-sm",
        "data-action": "call",
        "data-pk": String(appt.pk),
      },
    });
    buttons.push({
      tagName: "button",
      textContent: "Complete",
      attributes: {
        type: "button",
        class: "btn btn-success btn-sm fw-semibold",
        "data-action": "complete",
        "data-pk": String(appt.pk),
      },
    });
  } else {
    buttons.push({
      tagName: "button",
      textContent: "Set Waiting",
      attributes: {
        type: "button",
        class: "btn btn-outline-secondary btn-sm",
        "data-action": "waiting",
        "data-pk": String(appt.pk),
      },
    });
  }

  buttons.push({
    tagName: "button",
    textContent: "Delete",
    attributes: {
      type: "button",
      class: "btn btn-outline-danger btn-sm",
      "data-action": "delete",
      "data-pk": String(appt.pk),
    },
  });

  return {
    tagName: "div",
    attributes: { class: "d-flex flex-wrap justify-content-end gap-1" },
    children: buttons,
  };
}

export function renderDoctorQueueTable(appointments, statusFilter, searchQuery) {
  const q = String(searchQuery || "").trim().toLowerCase();
  const filtered = appointments.filter((item) => {
    if (statusFilter !== "All" && item.status !== statusFilter) return false;
    if (!q) return true;
    return (
      String(item.appointmentNo).toLowerCase().includes(q) ||
      String(item.patientName).toLowerCase().includes(q) ||
      String(item.mobile).toLowerCase().includes(q)
    );
  });

  if (!filtered.length) {
    jsonToDom({
      jsonSpec: {
        tagName: "div",
        attributes: { class: "text-center text-muted py-5" },
        textContent: "No appointments match the selected filter.",
      },
      targetHtmlId: "doctor-queue-container",
    });
    return filtered;
  }

  jsonToDom({
    jsonSpec: {
      tagName: "div",
      attributes: { class: "table-responsive" },
      children: [
        {
          tagName: "table",
          attributes: { class: "table table-hover align-middle mb-0" },
          children: [
            {
              tagName: "thead",
              attributes: { class: "table-light" },
              children: [
                {
                  tagName: "tr",
                  children: [
                    { tagName: "th", textContent: "Token #" },
                    { tagName: "th", textContent: "Patient Name" },
                    { tagName: "th", textContent: "Mobile" },
                    { tagName: "th", textContent: "Registered" },
                    { tagName: "th", textContent: "Status" },
                    { tagName: "th", attributes: { class: "text-end" }, textContent: "Actions" },
                  ],
                },
              ],
            },
            {
              tagName: "tbody",
              children: filtered.map((appt) => ({
                tagName: "tr",
                attributes: {
                  class: appt.status === "Called" ? "table-success bg-opacity-10" : "",
                },
                children: [
                  {
                    tagName: "td",
                    children: [
                      {
                        tagName: "span",
                        attributes: { class: "token-badge fw-bold text-primary" },
                        textContent: appt.appointmentNo,
                      },
                    ],
                  },
                  {
                    tagName: "td",
                    attributes: { class: "fw-semibold" },
                    textContent: appt.patientName,
                  },
                  {
                    tagName: "td",
                    attributes: { class: "text-muted" },
                    textContent: appt.mobile,
                  },
                  {
                    tagName: "td",
                    attributes: { class: "text-muted small" },
                    textContent: formatTime(appt.createdAt),
                  },
                  {
                    tagName: "td",
                    children: [getStatusPillSpec(appt.status)],
                  },
                  {
                    tagName: "td",
                    children: [buildActionButtonsSpec(appt)],
                  },
                ],
              })),
            },
          ],
        },
      ],
    },
    targetHtmlId: "doctor-queue-container",
  });

  return filtered;
}

export function renderDirectoryWithJsonRenderers(appointments) {
  const rows = appointments.map((item) => ({
    AppointmentNo: item.appointmentNo,
    PatientName: item.patientName,
    Mobile: item.mobile,
    Status: item.status,
    RegisteredAt: formatTime(item.createdAt),
  }));

  renderComponent({
    type: "table.simple",
    data: rows,
    columns: [
      { columnName: "AppointmentNo", width: "130px" },
      { columnName: "PatientName", width: "220px" },
      { columnName: "Mobile", width: "140px" },
      { columnName: "Status", width: "120px" },
      { columnName: "RegisteredAt", width: "130px" },
    ],
    options: { showSerial: true },
    targetHtmlId: "directory-table-container",
    classToApply: "table-responsive",
    appendPosition: "replace",
  });
}
