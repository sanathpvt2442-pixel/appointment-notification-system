import jsonToDom from "@keshavsoft/json-to-dom";

function formatTime(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export function renderNowServing(currentCalled, flash = false) {
  const heroClasses = flash ? "display-hero p-4 p-md-5 call-flash" : "display-hero p-4 p-md-5";

  const content = currentCalled
    ? [
        {
          tagName: "div",
          attributes: { class: "d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4" },
          children: [
            {
              tagName: "span",
              attributes: { class: "status-pill status-pill-called fs-6 px-3 py-2" },
              children: [
                { tagName: "span", attributes: { class: "live-dot" } },
                { tagName: "span", textContent: `Status: ${currentCalled.status}` },
              ],
            },
            {
              tagName: "span",
              attributes: { class: "text-info small fw-semibold" },
              textContent: currentCalled.calledAt
                ? `Called at ${formatTime(currentCalled.calledAt)}`
                : "Active Call",
            },
          ],
        },
        {
          tagName: "div",
          attributes: { class: "text-uppercase text-info fw-bold small mb-2", style: "letter-spacing: 0.14em;" },
          textContent: "Currently Called Appointment",
        },
        {
          tagName: "div",
          attributes: { class: "display-token-number token-badge mb-3" },
          textContent: currentCalled.appointmentNo,
        },
        {
          tagName: "div",
          attributes: { class: "display-patient-name mb-2" },
          textContent: currentCalled.patientName,
        },
        {
          tagName: "p",
          attributes: { class: "text-light opacity-75 mb-0 fs-5" },
          textContent: "Please proceed to the Doctor Consultation Room.",
        },
      ]
    : [
        {
          tagName: "div",
          attributes: { class: "py-4 text-center" },
          children: [
            {
              tagName: "span",
              attributes: { class: "status-pill status-pill-waiting mb-3" },
              textContent: "Standby — Ready for Next Patient",
            },
            {
              tagName: "div",
              attributes: { class: "display-5 fw-bold text-white mb-2" },
              textContent: "No Active Call",
            },
            {
              tagName: "p",
              attributes: { class: "text-light opacity-75 mb-0" },
              textContent: "Please watch this screen. Your appointment number will appear here when called.",
            },
          ],
        },
      ];

  jsonToDom({
    jsonSpec: {
      tagName: "div",
      attributes: { class: heroClasses },
      children: content,
    },
    targetHtmlId: "display-now-serving",
  });
}

export function renderWaitingList(upNext = []) {
  const children = upNext.length
    ? upNext.slice(0, 6).map((item, idx) => ({
        tagName: "div",
        attributes: {
          class: "queue-tile p-3 d-flex justify-content-between align-items-center",
        },
        children: [
          {
            tagName: "div",
            attributes: { class: "d-flex align-items-center gap-3" },
            children: [
              {
                tagName: "span",
                attributes: { class: "badge bg-dark border border-secondary text-light" },
                textContent: `#${idx + 1}`,
              },
              {
                tagName: "div",
                children: [
                  {
                    tagName: "div",
                    attributes: { class: "token-badge fw-bold text-info fs-5" },
                    textContent: item.appointmentNo,
                  },
                  {
                    tagName: "div",
                    attributes: { class: "fw-semibold text-white" },
                    textContent: item.patientName,
                  },
                ],
              },
            ],
          },
          {
            tagName: "span",
            attributes: { class: "status-pill status-pill-waiting" },
            textContent: item.status,
          },
        ],
      }))
    : [
        {
          tagName: "div",
          attributes: { class: "text-light opacity-50 text-center py-4" },
          textContent: "No patients waiting in queue.",
        },
      ];

  jsonToDom({
    jsonSpec: {
      tagName: "div",
      attributes: { class: "d-flex flex-column gap-2" },
      children,
    },
    targetHtmlId: "display-up-next",
  });
}

export function renderRecentHistory(recentlyCompleted = []) {
  const children = recentlyCompleted.length
    ? recentlyCompleted.slice(0, 4).map((item) => ({
        tagName: "div",
        attributes: {
          class: "d-flex justify-content-between align-items-center py-2 border-bottom border-secondary border-opacity-25",
        },
        children: [
          {
            tagName: "div",
            children: [
              {
                tagName: "span",
                attributes: { class: "token-badge text-light fw-bold me-2" },
                textContent: item.appointmentNo,
              },
              {
                tagName: "span",
                attributes: { class: "text-light opacity-75" },
                textContent: item.patientName,
              },
            ],
          },
          {
            tagName: "span",
            attributes: { class: "status-pill status-pill-completed" },
            textContent: item.status,
          },
        ],
      }))
    : [
        {
          tagName: "div",
          attributes: { class: "text-light opacity-50 small py-2" },
          textContent: "No completed appointments yet.",
        },
      ];

  jsonToDom({
    jsonSpec: {
      tagName: "div",
      children,
    },
    targetHtmlId: "display-recent-history",
  });
}
