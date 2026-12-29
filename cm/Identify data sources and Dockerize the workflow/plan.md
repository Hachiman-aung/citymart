# Retail BI Agent — Implementation Plan

## Scope

Deliver a runnable portfolio MVP with synthetic retail data, a React/TypeScript UI, a FastAPI analytics API, an optional backend-only LLM adapter, PostgreSQL, Docker Compose, tests, CSV export, and setup documentation. The application is explicitly a demo and is not connected to City Mart systems.

## Architecture

- **Frontend:** React + TypeScript + Vite + React Router + Recharts. It reads only JSON/CSV APIs and never receives database or LLM credentials.
- **Backend:** Python 3.11 + FastAPI + Pydantic + SQLAlchemy. All analytics operations are fixed, typed, parameterized queries.
- **Database:** PostgreSQL in Docker; SQLite is supported for quick local tests and development.
- **Data:** deterministic synthetic generator with fictional branches, products, sales, costs, prices, and inventory. A future UCI-derived importer can be added separately with attribution, but is not required for the MVP.
- **Assistant:** limited intent classification into an allowlist of five analytics tools. If an LLM key is configured, the backend can ask it for structured intent and a concise explanation of returned results. Without a key, a deterministic rule-based fallback keeps the demo usable.
- **Packaging:** Docker Compose services for `db`, one-shot `seed`, `backend`, and `frontend`, with health checks and dependency conditions.

## Project structure

```text
retailbi/
├── backend/app/              # API, models, analytics, assistant, seed logic
├── backend/tests/            # FastAPI and analytics tests
├── frontend/src/             # React pages, components, API client, styling
├── frontend/public/          # route manifest
├── data/                     # generated-data documentation and optional outputs
├── scripts/                  # convenience scripts and attribution notes
├── docker-compose.yml
├── README.md
└── .env.example
```

## Design direction

Three possible styles were considered: **editorial operations console (0.07)**, **dark command center (0.06)**, and **soft pastel SaaS dashboard (0.05)**. The selected direction is the editorial operations console.

- **Design movement:** modern editorial information design with a compact operations-console rhythm.
- **Core principles:** evidence first, calm density, visible caveats, and fast scanning.
- **Color philosophy:** warm paper and ink neutrals create trust; a single electric teal marks interactive and positive states; amber and coral are reserved for risk.
- **Layout paradigm:** a persistent left rail frames a wide working canvas; KPI cards act as a horizontal readout and charts sit in asymmetric, content-led panels rather than a generic centered grid.
- **Signature elements:** a small “signal” mark beside the wordmark, uppercase micro-labels, and thin teal rules that identify selected filters and data-backed evidence.
- **Interaction philosophy:** filters update the evidence surface immediately; every AI answer exposes its tool, period, and caveat instead of presenting a black-box conclusion.
- **Animation:** restrained 150–220ms fades and horizontal transitions only; no decorative motion that competes with chart reading.
- **Typography:** Inter for interface text and IBM Plex Mono for metric labels, data badges, and technical caveats.
- **Brand essence:** a practical retail signal desk for managers who need the numbers before the narrative; precise, grounded, transparent.
- **Brand voice:** direct and operational. Example lines: “Start with the signal.” and “The database computes; the assistant explains.”
- **Wordmark/logo:** `Retail BI Agent` paired with a three-line signal glyph that suggests trend, stock, and decision layers.
- **Signature brand color:** electric teal `#16B8A6`.

## Build workflow

1. Generate deterministic seed data and load the database.
2. Run backend tests against an isolated SQLite database.
3. Run frontend type-check and production build.
4. Start all services with `docker compose up --build`.
5. Open the frontend at `http://localhost:3000` and use the demo assistant, inventory view, and CSV export.

## Constraints preserved

- No City Mart internal data.
- No arbitrary SQL generated or executed by the LLM.
- No write actions against business systems or purchase-order creation.
- Synthetic data is labeled in API responses and UI copy.
- Profit is shown only because the synthetic products include unit cost.
