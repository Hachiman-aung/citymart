# Retail BI Agent — Delivery Checklist

- [ ] The React dashboard loads from the FastAPI backend and displays KPI cards and charts from API data rather than hard-coded UI numbers.
- [ ] Date range, branch, and category filters update dashboard analytics requests and results.
- [ ] The backend exposes fixed, validated, read-only analytics tools for summaries, top products, branch comparison, sales trends, and inventory risks.
- [ ] At least four suggested retail questions return data-backed answers, with the tool, period, filters, evidence, and caveats visible.
- [ ] LLM calls, when configured, occur only from the backend and receive structured intent or computed results rather than database credentials or unrestricted SQL access.
- [ ] Unsupported assistant questions are handled safely without arbitrary SQL or invented business facts.
- [ ] Inventory rows include `OK`, `REORDER_SOON`, `STOCKOUT_RISK`, or `INSUFFICIENT_DATA` with the rule/reason shown.
- [ ] CSV export respects the selected filters and returns the same analytics data used by the dashboard.
- [ ] Docker Compose starts PostgreSQL, seeds synthetic data, starts the backend, and serves the frontend with health-aware dependencies.
- [ ] Backend tests cover KPI calculations, filters, top-product ordering, inventory edge cases, assistant safety, invalid inputs, and CSV export.
- [ ] Frontend type-check/build and README setup instructions are included.
- [ ] The UI and documentation clearly state that the dataset is synthetic/demo data and is not connected to City Mart systems.
