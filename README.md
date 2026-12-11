# Appointment Registration & Notification System

A lightweight, real-time Clinic Appointment Registration and Waiting Room Notification application built with **Node.js**, **HTML/CSS/JavaScript**, and **KeshavSoft** open-source packages.

---

## Screenshots

### A. Registration / Doctor Interface (`/`)
![Registration and Doctor Interface](./screenshots/doctor-interface.png)

### B. Waiting Room Display Interface (`/display.html`)
![Waiting Room Display Interface](./screenshots/display-interface.png)

---

## KeshavSoft Repositories, Libraries & Packages Used

| Package / Repository | Role in Application | Source |
| :--- | :--- | :--- |
| **`@keshavsoft/kschema`** (`^1.18.1`) | Schema-driven JSON file CRUD (`findAll`, `findByPk`, `filterByColumns`, `insertWithChecks`, `updateWithChecks`, `deleteWithChecks`) storing appointments in `data/appointments.json` validated against `config/schemas/appointments.json`. | [github.com/keshavsoft/kschema](https://github.com/keshavsoft/kschema) |
| **`@keshavsoft/json-to-dom`** (`^43.1.1`) | Declarative JSON-to-DOM rendering for Doctor KPI cards, Currently Called banner, Queue action rows, Display Hero card, Waiting queue, and Completed history. | [github.com/keshavsoft/json-to-dom](https://github.com/keshavsoft/json-to-dom) |
| **`json-renderers`** (`^1.22.2`) | Renders the searchable Registered Appointments Directory table (`type: "table.simple"`, serial column) from JSON records. | [github.com/keshavsoft/json-renderers](https://github.com/keshavsoft/json-renderers) |
| **`dom-primitive-bindings`** (`^1.9.1`) | Implements the declarative 3-file delegated event pattern (`dom-bindings.json` + `dom-actions.js` + `bindEvents()`) for form submission, filtering, search, and row actions. | [github.com/keshavsoft/dom-primitive-bindings](https://github.com/keshavsoft/dom-primitive-bindings) |
| **`ws-primitive-bindings`** (`1.0.0`) | Implements the declarative 3-file WebSocket pattern (`ws-bindings.json` + `ws-actions.js` + `bindWs()`) routing `snapshot`, `appointment:registered`, `appointment:called`, and `appointment:updated` frames. | [github.com/keshavsoft/ws-primitive-bindings](https://github.com/keshavsoft/ws-primitive-bindings) |

### Additional Dependencies (and Why Required)

| Package | Why Required |
| :--- | :--- |
| **`express`** (`^5.3.0`) | Serves the REST API endpoints (`/api/appointments*`), static frontend assets (`public/`), and local KeshavSoft ES module packages (`/vendor` mapped via `<script type="importmap">`). |
| **`ws`** (`^8.23.2`) | Provides the Node.js WebSocket server (`ws://.../ws`) that broadcasts live state snapshots and call notifications to connected Display and Doctor browsers. |

---

## Application Architecture

```text
┌─────────────────────────────┐         REST API (POST/PATCH/DELETE)         ┌────────────────────────────┐
│  Registration / Doctor UI   │ ───────────────────────────────────────────▶ │   Node.js + Express Server │
│  (public/index.html)        │                                              │   (server.js)              │
│  • dom-primitive-bindings   │ ◀───────── WebSocket Broadcasts ──────────── │   • appointmentService.js  │
│  • @keshavsoft/json-to-dom  │            (ws-primitive-bindings)           │   • @keshavsoft/kschema    │
│  • json-renderers           │                                              │   • socketHub.js (ws)      │
└─────────────────────────────┘                                              └─────────────┬──────────────┘
                                                                                           │
┌─────────────────────────────┐         WebSocket (/ws) + Refresh Recovery                 ▼
│  Waiting Room Display UI    │ ◀───────────────────────────────────────────    data/appointments.json
│  (public/display.html)      │         GET /api/appointments/current           config/schemas/appointments.json
│  • ws-primitive-bindings    │
│  • @keshavsoft/json-to-dom  │
│  • Web Audio Chime & Voice  │
└─────────────────────────────┘
```

### How It Works
1. **Registration & Sequential Token Generation (`POST /api/appointments`)**:
   - The Doctor/Receptionist submits a patient's name and 10-digit mobile number.
   - `appointmentService.js` generates the next sequential appointment number (`APT-001`, `APT-002`, ...) and persists the record to `data/appointments.json` using `kschema.table("appointments").mutate.insertWithChecks(...)`, which validates against `config/schemas/appointments.json`.
2. **Calling & Status Lifecycle (`PATCH /api/appointments/:pk/call` & `/status`)**:
   - Clicking **Call** (or **Call Next Waiting**) automatically closes any active `"Called"` appointment to `"Completed"`, marks the selected patient `"Called"`, updates `data/appointments.json` via `kschema`, and broadcasts an `"appointment:called"` message over WebSockets.
   - Status can also be transitioned cleanly between `Waiting`, `Called`, and `Completed`, or removed (`DELETE /api/appointments/:pk`).
3. **Real-Time Display & Bonus Features**:
   - **WebSocket Live Sync**: Both interfaces use `ws-primitive-bindings` (`bindWs`) to subscribe declaratively to server broadcasts.
   - **Audio Announcements**: On `"appointment:called"`, `audioNotifier.js` plays a two-tone Web Audio clinic chime and optionally announces the token and patient name via the Web Speech API (`Voice: ON/OFF` toggle).
   - **Multiple Display Screens**: Any number of display tabs/devices can connect concurrently, with custom room labels via `?screen=Main+Lobby` or `?screen=OPD-1`.
   - **Browser Refresh Recovery**: Refreshing `/display.html` immediately hydrates from `GET /api/appointments/current` and receives a fresh `"snapshot"` frame upon WebSocket connection.

---

## Project Structure

```text
appointment-system/
├── config/schemas/appointments.json   # kschema schema & validation rules
├── data/appointments.json             # JSON file data store
├── src/
│   ├── services/appointmentService.js # kschema CRUD & queue state logic
│   └── ws/socketHub.js                # WebSocket broadcast hub (/ws)
├── public/
│   ├── index.html                     # Registration / Doctor Interface
│   ├── display.html                   # Waiting Room Display Interface
│   ├── css/styles.css                 # Shared clinic & display styles
│   └── js/
│       ├── shared/
│       │   ├── ws-bindings.json       # ws-primitive-bindings blueprint
│       │   ├── ws-actions.js          # ws-primitive-bindings action handlers
│       │   └── audioNotifier.js       # Web Audio chime + voice announcement
│       ├── doctor/
│       │   ├── dom-bindings.json      # dom-primitive-bindings blueprint
│       │   ├── dom-actions.js         # Delegated DOM actions
│       │   ├── renderer.js            # json-to-dom & json-renderers views
│       │   └── index.js               # Doctor console controller
│       └── display/
│           ├── renderer.js            # json-to-dom display views
│           └── index.js               # Display screen controller
├── test/appointment.test.js           # Node test suite for kschema CRUD
├── screenshots/                       # UI screenshots
├── server.js                          # Express + WebSocket entrypoint
├── render.yaml                        # Render deployment configuration
└── package.json
```

---

## Installation & Execution

### Prerequisites
- **Node.js** 20+ (tested on v22 LTS)
- **npm** 9+

### Setup & Run Locally
```bash
git clone https://github.com/sanathpvt2442-pixel/appointment-notification-system.git
cd appointment-notification-system
npm install
npm start
```

Open in your browser:
- **Registration / Doctor Interface**: `http://localhost:3000/`
- **Display Interface**: `http://localhost:3000/display.html` (or `http://localhost:3000/display.html?screen=OPD-1`)

### Run Tests
```bash
npm test
```

---

## Deploying a Live URL (Render)

Because this application uses a Node.js backend (`@keshavsoft/kschema` JSON file writes + `ws` WebSockets), deploy it to a Node hosting provider (e.g., Render):

1. Push this repository to `https://github.com/sanathpvt2442-pixel/appointment-notification-system`.
2. In [Render](https://render.com), choose **New → Blueprint** (or **New → Web Service**), connect the repository, and deploy using the included `render.yaml` (`npm install` / `npm start`).
