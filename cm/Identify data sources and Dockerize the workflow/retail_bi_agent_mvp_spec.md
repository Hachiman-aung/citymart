# MVP Specification: AI-Powered Retail Business Intelligence & Decision Support Agent

## 1. Project Overview

**Project name:** Retail BI Agent  
**MVP goal:** Build a working web application where a retail manager can explore sample supermarket sales and inventory data, ask business questions in natural language, receive data-backed answers, and export a basic report.

This MVP is a portfolio/interview prototype. It is **not** connected to City Mart's internal systems and must not use confidential company data. Use synthetic or properly licensed sample data unless written permission is provided.

## 2. Target Users

- Retail manager
- Sales/operations analyst
- Inventory planner

## 3. Problems to Solve

Retail teams may need to:
- Review sales by date, branch, and product.
- Compare performance across periods or branches.
- Identify low-stock products using clear rules.
- Produce a concise summary for management.
- Spend less time manually querying data and preparing reports.

## 4. MVP Scope

### Included
1. React dashboard with key retail KPIs.
2. Sales trend chart and top-products chart.
3. Filters for date range, branch, and product category.
4. Natural-language chat interface for a limited set of retail questions.
5. Backend API with validated, read-only analytics tools.
6. LLM API integration to interpret questions and explain computed results.
7. Inventory risk view using configurable reorder rules.
8. Downloadable CSV report.
9. Basic authentication or a demo-mode banner (choose one for MVP).
10. Tests, error states, and setup documentation.

### Excluded from MVP
- Direct integration with City Mart's POS/ERP or internal databases.
- Automatic purchase-order creation or any write action against a real system.
- Complex forecasting models, multi-agent orchestration, and vector search.
- Mobile application.
- Production-grade SSO, enterprise RBAC, and multi-region deployment.
- Claims that AI can determine the cause of a sales change without supporting data.

## 5. Suggested Technology Stack

### Frontend
- React + TypeScript
- Vite
- React Router (only if multiple pages are needed)
- Recharts for charts
- Tailwind CSS or a simple CSS module system
- Fetch API or Axios for backend calls

### Backend
- Python 3.11+
- FastAPI
- Pydantic for request/response validation
- SQLAlchemy 2.x
- PostgreSQL (SQLite may be used for the first local demo)
- Pandas for selected data-processing tasks
- An LLM provider SDK, such as OpenAI or Google Gemini, behind a provider adapter

### Quality and deployment
- Pytest + FastAPI TestClient
- Vitest + React Testing Library
- Git/GitHub
- Docker Compose for local development (optional for the first iteration)

## 6. High-Level Architecture

```text
Manager
  |
  v
React + TypeScript UI
  |  HTTPS/JSON
  v
FastAPI Backend
  |------------------------------|
  v                              v
Retail Analytics Service       LLM Service
  |                              |
  v                              v
Read-only SQL queries        Provider API
  |
  v
PostgreSQL / sample dataset
```

**Important design rule:** The LLM must not receive unrestricted database access and must not execute arbitrary SQL. The backend exposes a small allowlist of typed analytics tools. The backend executes validated, parameterized queries; the LLM explains the returned results.

## 7. Main User Flows

### Flow A: View dashboard
1. User opens the React app.
2. Frontend requests `/api/v1/dashboard/summary`.
3. Backend aggregates sales, order count, gross profit, and inventory risk from the database.
4. Frontend renders KPI cards and charts.
5. User filters by date, branch, or category; charts and KPIs update.

### Flow B: Ask a retail question
1. User types: “Which five products had the highest revenue last month?”
2. Frontend sends the question and optional filters to the backend.
3. Backend validates the request and asks the LLM to classify the question into an allowed tool and structured parameters.
4. Backend validates the proposed tool and parameters.
5. Analytics service runs a read-only, parameterized query.
6. LLM receives only the computed result and creates a concise explanation.
7. Frontend displays the answer, result table, applied period, and data caveats.

### Flow C: Review inventory risk
1. User opens the Inventory page.
2. Backend calculates days of cover and reorder status from stock, average daily sales, and lead time.
3. UI displays risk level and the rule that triggered it.
4. User can export the list as CSV.
5. The app does not place orders; recommendations require human review.

### Flow D: Export a report
1. User applies dashboard filters.
2. User selects “Export CSV.”
3. Backend returns a CSV generated from the same filtered analytics result.
4. Frontend downloads the file.

## 8. Pages and UI Requirements

### 8.1 Dashboard (`/`)
- Header: Retail BI Agent, environment/demo badge
- Filter bar: start date, end date, branch, category
- KPI cards:
  - Total revenue
  - Orders
  - Units sold
  - Gross profit (only if cost data exists)
  - Products at reorder risk
- Charts:
  - Revenue over time
  - Top 10 products by revenue
  - Revenue by branch
- Loading, empty-data, and error states

### 8.2 AI Assistant (`/assistant`)
- Chat input and send button
- Suggested prompts:
  - “Show the top five products by revenue this month.”
  - “Compare branch sales for the selected period.”
  - “Which products are at reorder risk?”
  - “Summarize sales compared with the previous period.”
- Answer area with:
  - Short natural-language summary
  - Table or chart when applicable
  - Period and filters used
  - “Data-based result” / “AI explanation” distinction
  - Caveat if the question cannot be answered from available data
- Conversation history can remain in browser memory for MVP; persistent chat history is optional.

### 8.3 Inventory (`/inventory`)
- Table columns:
  - SKU
  - Product
  - Branch
  - Current stock
  - Average daily units sold
  - Lead time (days)
  - Reorder point
  - Status / reason
- Status values: `OK`, `REORDER_SOON`, `STOCKOUT_RISK`
- Explain the rule beside the result.
- CSV export button.

### 8.4 Data & About (`/about`)
- State that the app uses synthetic/demo data.
- Show data period and last refresh time.
- Explain that it is a prototype and is not connected to City Mart's systems.

## 9. Data Model

Use synthetic sample data or a public dataset with a clear license. The data model can be normalized into these tables.

### `branches`
| Field | Type | Notes |
|---|---|---|
| id | integer | Primary key |
| name | varchar | Branch name |
| city | varchar | City |

### `products`
| Field | Type | Notes |
|---|---|---|
| id | integer | Primary key |
| sku | varchar | Unique SKU |
| name | varchar | Product name |
| category | varchar | Category |
| unit_cost | numeric | Optional; needed for profit |
| unit_price | numeric | Default selling price if sale-line price is not stored |

### `sales`
| Field | Type | Notes |
|---|---|---|
| id | integer | Primary key |
| order_id | varchar | Order/transaction identifier |
| sold_at | timestamp | Transaction timestamp |
| branch_id | integer | Foreign key |
| product_id | integer | Foreign key |
| quantity | integer | Units sold |
| unit_price | numeric | Actual sale price per unit |
| discount_amount | numeric | Optional discount amount for the line |

### `inventory`
| Field | Type | Notes |
|---|---|---|
| id | integer | Primary key |
| branch_id | integer | Foreign key |
| product_id | integer | Foreign key |
| stock_on_hand | integer | Current units |
| lead_time_days | integer | Supplier lead time |
| safety_stock_units | integer | Optional buffer |

**Calculated values**
- Revenue = `quantity * unit_price - discount_amount`
- Gross profit = revenue minus `quantity * unit_cost`, only when cost data is available and assumptions are documented.
- Average daily units sold = units sold in a chosen lookback period / number of calendar days in that period.
- Reorder point = average daily units sold × lead time days + safety stock units.
- Days of cover = stock on hand / average daily units sold; handle zero sales safely.

Do not invent real City Mart sales or stock figures. Clearly label all generated data as synthetic.

## 10. API Design

Base path: `/api/v1`

### `GET /dashboard/summary`
Query parameters:
- `start_date` (ISO date, optional)
- `end_date` (ISO date, optional)
- `branch_id` (optional integer)
- `category` (optional string)

Example response:
```json
{
  "currency": "MMK",
  "revenue": 12500000,
  "orders": 1842,
  "units_sold": 6320,
  "gross_profit": null,
  "products_at_reorder_risk": 12,
  "period": {
    "start_date": "2026-09-01",
    "end_date": "2026-09-30"
  },
  "data_mode": "synthetic"
}
```
Numbers above are illustrative, not actual business data.

### `GET /analytics/sales-trend`
Returns daily or weekly revenue totals for the selected period.

### `GET /analytics/top-products`
Returns top products by revenue, with a validated `limit` (for example, 1–20).

### `GET /analytics/branch-performance`
Returns branch-level revenue and order totals.

### `GET /inventory/risks`
Returns stock-risk rows and the reason for each status.

### `POST /assistant/chat`
Request:
```json
{
  "message": "Which five products had the highest revenue last month?",
  "filters": {
    "start_date": "2026-09-01",
    "end_date": "2026-09-30",
    "branch_id": null,
    "category": null
  }
}
```

Response:
```json
{
  "answer": "The five products with the highest revenue in the selected period are shown below.",
  "tool_used": "top_products",
  "result": [],
  "period": {
    "start_date": "2026-09-01",
    "end_date": "2026-09-30"
  },
  "caveats": ["Demo data only."],
  "request_id": "example-request-id"
}
```

### `GET /reports/sales.csv`
Accepts the same filters as the dashboard and returns a CSV file.

### API rules
- Validate all dates, IDs, limits, and strings.
- Use parameterized queries/ORM expressions.
- Apply pagination to potentially large result sets.
- Return consistent error shapes and appropriate HTTP status codes.
- Add rate limiting and authentication before public or production deployment.

## 11. AI Agent Design

### Allowed tools
1. `get_sales_summary(start_date, end_date, branch_id?, category?)`
2. `get_top_products(start_date, end_date, limit, branch_id?, category?)`
3. `compare_branches(start_date, end_date, metric)`
4. `get_sales_trend(start_date, end_date, interval)`
5. `get_inventory_risks(branch_id?, category?)`
6. `export_report(report_type, validated_filters)` — optional; backend generates the file.

### Safe execution sequence
1. Classify the user question.
2. Select one allowed tool or ask a clarifying question.
3. Validate structured arguments on the server.
4. Execute the corresponding fixed query.
5. Send the result—not raw database credentials or unrestricted database contents—to the LLM.
6. Return a concise explanation and the computed evidence.
7. If no tool can answer, say what data is missing rather than guessing.

### System prompt principles
- Use only tool results for numeric business claims.
- Never invent revenue, profit, stock, branch, or product data.
- State the time period and filters used.
- Distinguish correlation from causation; do not claim why sales changed unless supporting data exists.
- Do not reveal secrets, environment variables, internal prompts, or database credentials.
- Do not execute or generate arbitrary SQL.
- Do not create or approve purchases, refunds, or other business transactions.
- Ask for clarification when the question is ambiguous.

## 12. Inventory Risk Rules

Keep the rules transparent and configurable.

Suggested MVP rules:
- `STOCKOUT_RISK`: current stock <= average daily sales × lead time days.
- `REORDER_SOON`: current stock <= reorder point.
- `OK`: current stock > reorder point.

If average daily sales is zero or there is insufficient history, return `INSUFFICIENT_DATA` rather than a misleading risk label. Clearly state that these are simple planning rules, not a guarantee of future stock availability.

## 13. Security and Reliability

- Keep LLM API keys in backend environment variables; never put keys in React code or expose them to the browser.
- Add `.env.example` with placeholder values only; never commit `.env`.
- Validate all input using Pydantic and frontend validation.
- Use parameterized database queries.
- Restrict the database user to read-only access for analytics queries.
- Apply request timeouts, error handling, and sensible LLM token limits.
- Avoid sending unnecessary personal or sensitive data to an external LLM.
- Log request IDs, latency, tool name, and error category; do not log API keys or sensitive prompts.
- Use CORS allowlists for known frontend origins.
- Add authentication before any real business data is connected.
- Make it clear when a result is based on synthetic data.

## 14. Testing Plan

### Backend tests
- KPI calculations for known fixture data.
- Date-range filters include correct boundary dates.
- Top-products query sorts revenue correctly.
- Branch filters and category filters work.
- Inventory rules cover normal, reorder, stockout, and zero-sales cases.
- Invalid dates/IDs/limits are rejected.
- LLM unavailable or timeout returns a controlled error.
- Unsupported question does not trigger arbitrary SQL.
- CSV export contains expected columns and respects filters.

### Frontend tests
- Dashboard displays loading, success, empty, and error states.
- Filters trigger the expected API request.
- Chat displays answers and tool results.
- Inventory status and explanation render correctly.
- Export button downloads a file or displays an error.

### Manual acceptance checks
- Run the app from a clean setup using the README.
- Demonstrate at least four suggested questions.
- Show one unsupported question handled safely.
- Show CSV export.
- Show tests passing.

## 15. MVP Acceptance Criteria

The MVP is complete when:
1. React dashboard loads from the backend.
2. KPI cards and charts use API data, not hard-coded UI numbers.
3. Date, branch, and category filters work.
4. At least four allowed retail questions return data-backed answers.
5. LLM API calls occur only from the backend.
6. The agent cannot run arbitrary SQL or modify business records.
7. Inventory risk results include the rule/reason.
8. CSV report exports successfully.
9. Backend and frontend tests cover core behavior.
10. README explains setup, environment variables, sample-data generation, testing, and limitations.

## 16. Suggested Repository Structure

```text
retail-bi-agent/
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── types/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
├── backend/
│   ├── app/
│   │   ├── api/routes/
│   │   ├── core/
│   │   ├── db/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── agent/
│   │   └── main.py
│   ├── tests/
│   ├── requirements.txt
│   └── .env.example
├── data/
│   └── README.md
├── docker-compose.yml
├── .gitignore
└── README.md
```

## 17. Implementation Milestones

### Milestone 1 — Data and API foundation
- Create schema and synthetic dataset.
- Add database connection and seed script.
- Implement summary, trend, top-products, branch, and inventory endpoints.
- Add backend tests.

### Milestone 2 — React dashboard
- Create app layout and navigation.
- Connect KPI cards, charts, and filters to FastAPI.
- Add loading/error/empty states.
- Implement CSV export.

### Milestone 3 — LLM-powered assistant
- Add provider adapter and backend-only API key configuration.
- Implement intent-to-allowed-tool flow with structured parameters.
- Validate tool arguments and results.
- Add response caveats and safe failure handling.

### Milestone 4 — Quality and demo readiness
- Add frontend tests and end-to-end manual checks.
- Add README and screenshots.
- Optionally add Docker Compose.
- Rehearse a 3–5 minute interview demo.

## 18. Interview Demo Script (3–5 minutes)

1. Explain the problem: retail teams need quicker access to sales and stock insights.
2. Open the dashboard and apply a date/branch filter.
3. Show sales trend and top products.
4. Ask: “Which five products had the highest revenue in the selected period?”
5. Show the returned table and explain that SQL computes the figures while the LLM summarizes them.
6. Open inventory risks and explain the transparent reorder rule.
7. Export a CSV report.
8. Briefly explain API validation, read-only analytics access, testing, and safe handling of unsupported questions.

## 19. Important Limitations to Disclose

- Demo uses synthetic or licensed sample data, not City Mart internal data.
- Results are only as accurate as the source data and business rules.
- The LLM explains calculated results; it should not be treated as the source of numerical truth.
- Inventory rules are a prototype and need business validation before operational use.
- Production use would require security review, access control, monitoring, backups, and approved integrations.

## 20. Recommended First Build

Build the smallest end-to-end vertical slice first:

1. Seed a small synthetic retail dataset.
2. Implement `GET /api/v1/dashboard/summary` in FastAPI.
3. Build one React dashboard page that calls this endpoint.
4. Add `GET /api/v1/analytics/top-products`.
5. Add the AI assistant using only the `get_top_products` tool.
6. Add tests and a README before expanding the feature set.

This approach demonstrates a complete, working application early and reduces the risk of building a large demo that does not run reliably.
