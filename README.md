# Orhestra Web UI

A production-grade control panel for the Orhestra distributed optimization platform.

## Tech Stack

| Layer | Library |
|---|---|
| Frontend | React 18 + Vite |
| Routing | React Router v6 |
| Data Fetching | TanStack Query v5 |
| Global State | Zustand |
| Styling | Tailwind CSS (dark theme) |
| Charts | Recharts |
| Forms | React Hook Form |
| HTTP | Axios |
| Language | TypeScript |

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

## Configuration

Set the Coordinator base URL from the **Admin** page (stored in `localStorage`).

Default: `http://localhost:8080`

## Application Sections

| Route | Description |
|---|---|
| `/` | Overview — system health, uptime, version, active SPOTs |
| `/spots` | SPOT nodes — table/grid view, CPU load bars, heartbeat status |
| `/jobs` | Job history — track jobs by ID, view progress live |
| `/jobs/create` | Create job — dynamic parameter form from schema |
| `/jobs/:jobId` | Job details — status, progress, timestamps |
| `/results` | Results — scatter plot + sortable table |
| `/results/:jobId` | Results for a specific job |
| `/parameters` | Parameter schema — structured view + JSON view |
| `/admin` | Admin — config editor, SPOT provisioning, base URL setting |

## API Endpoints Used

```
GET  /api/v1/health
GET  /api/v1/spots
GET  /api/v1/parameter-schema
GET  /api/v1/jobs
POST /api/v1/jobs
GET  /api/v1/jobs/{jobId}
GET  /api/v1/jobs/{jobId}/results
GET  /api/v1/admin/config
POST /api/v1/admin/config
POST /api/v1/admin/spots/create
GET  /api/v1/admin/spots/create/status
```

## Project Structure

```
src/
├── api/           # Centralized API layer (one file per domain)
│   ├── client.ts  # Axios instance + base URL management
│   ├── health.ts
│   ├── spots.ts
│   ├── jobs.ts
│   ├── results.ts
│   ├── parameters.ts
│   └── admin.ts
├── store/         # Zustand stores (settings, job history)
├── components/
│   ├── layout/    # Sidebar, TopBar, Layout
│   └── ui/        # Badge, Card, Table, ProgressBar, JsonViewer, etc.
└── pages/         # One folder/file per section
    ├── Overview.tsx
    ├── Spots.tsx
    ├── jobs/
    ├── Results.tsx
    ├── Parameters.tsx
    ├── admin/
    └── Infrastructure.tsx
```

## Build for Production

```bash
npm run build
npm run preview
```

## Future Extensions

The architecture is designed to support:
- Authentication (API key headers via the Axios client interceptor)
- Multi-cluster support (extend `settingsStore`)
- Live logs (SSE / WebSocket via a new API module)
- Job comparison across runs (extend Results page)
- Saved experiments (extend `jobHistoryStore`)
- Alerting system (new store + TopBar integration)
