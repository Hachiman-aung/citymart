import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api, type AssistantResponse, type BranchPerformance, type Filters, type FilterOptions, type InventoryRisk, type Summary, type TopProduct, type TrendPoint } from './api'

const EMPTY_FILTERS: Filters = {}
const formatMoney = (value: number | null | undefined) => value === null || value === undefined ? '—' : `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value)} MMK`
const formatNumber = (value: number | null | undefined) => value === null || value === undefined ? '—' : new Intl.NumberFormat('en-US').format(value)

function CityMartMark() {
  return <span className="citymart-mark" aria-hidden="true"><span className="citymart-roundel">CM</span><i /></span>
}

function useFilters() {
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS)
  const update = (key: keyof Filters, value: string) => setFilters(current => ({ ...current, [key]: value || undefined }))
  return { filters, update, setFilters }
}

function FilterBar({ filters, options, update, clear }: { filters: Filters; options: FilterOptions; update: (key: keyof Filters, value: string) => void; clear: () => void }) {
  return <div className="filter-bar">
    <label><span>From</span><input type="date" max={filters.end_date || undefined} value={filters.start_date || ''} onChange={event => update('start_date', event.target.value)} /></label>
    <label><span>To</span><input type="date" min={filters.start_date || undefined} value={filters.end_date || ''} onChange={event => update('end_date', event.target.value)} /></label>
    <label><span>Branch</span><select value={filters.branch_id || ''} onChange={event => update('branch_id', event.target.value)}><option value="">All branches</option>{options.branches.map(branch => <option key={branch.id} value={branch.id}>{branch.name}</option>)}</select></label>
    <label><span>Category</span><select value={filters.category || ''} onChange={event => update('category', event.target.value)}><option value="">All categories</option>{options.categories.map(category => <option key={category}>{category}</option>)}</select></label>
    <button className="button button-ghost" onClick={clear}>Reset</button>
  </div>
}

function Shell({ children }: { children: ReactNode }) {
  const location = useLocation()
  const { filters, update, setFilters } = useFilters()
  const [options, setOptions] = useState<FilterOptions>({ branches: [], categories: [] })
  const [optionsError, setOptionsError] = useState('')
  useEffect(() => { api.filters().then(setOptions).catch(error => setOptionsError(error.message)) }, [])
  const pageName = location.pathname === '/' ? 'Dashboard' : location.pathname.slice(1).replace('-', ' ')
  return <div className="app-shell">
    <aside className="rail">
      <div className="brand"><CityMartMark /><div><strong>City Mart</strong><small>BI / DECISION DESK</small></div></div>
      <div className="rail-intro"><span className="eyebrow">Retail intelligence</span><h1>Start with<br />the signal.</h1><p>Read-only analytics for the next operating decision.</p></div>
      <nav className="nav-links" aria-label="Primary navigation">
        <NavLink to="/" end><span>01</span>Dashboard</NavLink>
        <NavLink to="/assistant"><span>02</span>AI assistant</NavLink>
        <NavLink to="/inventory"><span>03</span>Inventory risk</NavLink>
        <NavLink to="/about"><span>04</span>Data & about</NavLink>
      </nav>
      <div className="rail-footer"><span className="status-dot" />Synthetic data mode<div className="mono">v0.1 / portfolio MVP</div></div>
    </aside>
    <main className="main-canvas">
      <header className="topbar"><div><span className="eyebrow">Retail BI Agent / {pageName}</span><h2>{pageName === 'Dashboard' ? 'The weekly readout' : pageName}</h2></div><div className="demo-chip"><span className="status-dot" />Demo environment</div></header>
      {optionsError && <div className="notice notice-error">Filter metadata unavailable: {optionsError}</div>}
      {location.pathname !== '/about' && <FilterBar filters={filters} options={options} update={update} clear={() => setFilters(EMPTY_FILTERS)} />}
      {children}
    </main>
  </div>
}

function LoadingState() { return <div className="loading-state"><span className="loader" />Loading evidence…</div> }
function ErrorState({ message }: { message: string }) { return <div className="notice notice-error">Could not load this view. {message}</div> }
function EmptyState({ text }: { text: string }) { return <div className="empty-state">{text}</div> }

function KpiCard({ label, value, note, accent = false }: { label: string; value: string; note: string; accent?: boolean }) {
  return <article className={`kpi-card ${accent ? 'kpi-accent' : ''}`}><span className="eyebrow">{label}</span><strong>{value}</strong><small>{note}</small></article>
}

function Dashboard({ filters }: { filters: Filters }) {
  const [summary, setSummary] = useState<Summary | null>(null)
  const [trend, setTrend] = useState<TrendPoint[]>([])
  const [topProducts, setTopProducts] = useState<TopProduct[]>([])
  const [branches, setBranches] = useState<BranchPerformance[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    setLoading(true); setError('')
    Promise.all([api.summary(filters), api.trend(filters), api.topProducts(filters), api.branches(filters)])
      .then(([nextSummary, nextTrend, nextProducts, nextBranches]) => { setSummary(nextSummary); setTrend(nextTrend.data); setTopProducts(nextProducts.data); setBranches(nextBranches.data) })
      .catch(nextError => setError(nextError.message))
      .finally(() => setLoading(false))
  }, [filters])
  if (loading) return <LoadingState />
  if (error) return <ErrorState message={error} />
  if (!summary) return <EmptyState text="No summary data is available." />
  return <div className="page-stack">
    <div className="page-lede"><div><span className="eyebrow">Selected evidence window</span><p className="lede-value">{summary.period.start_date} <span>→</span> {summary.period.end_date}</p></div><a className="button button-primary" href={api.csvUrl(filters)}>Export filtered CSV <span>↓</span></a></div>
    <section className="kpi-grid">
      <KpiCard label="Total revenue" value={formatMoney(summary.revenue)} note="gross sales after discounts" accent />
      <KpiCard label="Orders" value={formatNumber(summary.orders)} note="distinct transactions" />
      <KpiCard label="Units sold" value={formatNumber(summary.units_sold)} note="across selected lines" />
      <KpiCard label="Gross profit" value={formatMoney(summary.gross_profit)} note="synthetic cost included" />
      <KpiCard label="Reorder risk" value={formatNumber(summary.products_at_reorder_risk)} note="branch / SKU combinations" />
    </section>
    <section className="chart-grid">
      <article className="panel panel-wide"><div className="panel-head"><div><span className="eyebrow">01 / velocity</span><h3>Revenue over time</h3></div><span className="evidence-tag">DATA-BACKED</span></div>{trend.length ? <ResponsiveContainer width="100%" height={270}><LineChart data={trend}><CartesianGrid strokeDasharray="3 6" vertical={false} stroke="#dfe5df" /><XAxis dataKey="date" tick={{ fontSize: 11, fill: '#71807a' }} tickLine={false} axisLine={false} minTickGap={24} /><YAxis tick={{ fontSize: 11, fill: '#71807a' }} tickLine={false} axisLine={false} tickFormatter={value => `${Math.round(value / 1000)}k`} /><Tooltip formatter={(value: number) => [formatMoney(value), 'Revenue']} contentStyle={{ border: '1px solid #dfe5df', borderRadius: 8, fontFamily: 'IBM Plex Mono' }} /><Line type="monotone" dataKey="revenue" stroke="#16b8a6" strokeWidth={3} dot={false} /></LineChart></ResponsiveContainer> : <EmptyState text="No sales in this period." />}</article>
      <article className="panel"><div className="panel-head"><div><span className="eyebrow">02 / mix</span><h3>Top products</h3></div><span className="panel-count">{topProducts.length} shown</span></div>{topProducts.length ? <ResponsiveContainer width="100%" height={270}><BarChart data={topProducts} layout="vertical" margin={{ left: 10, right: 16 }}><CartesianGrid strokeDasharray="3 6" horizontal={false} stroke="#dfe5df" /><XAxis type="number" hide /><YAxis type="category" dataKey="product" width={116} tick={{ fontSize: 10, fill: '#48564f' }} tickLine={false} axisLine={false} /><Tooltip formatter={(value: number) => [formatMoney(value), 'Revenue']} contentStyle={{ border: '1px solid #dfe5df', borderRadius: 8, fontFamily: 'IBM Plex Mono' }} /><Bar dataKey="revenue" fill="#102d2a" radius={[0, 4, 4, 0]} barSize={16} /></BarChart></ResponsiveContainer> : <EmptyState text="No products in this period." />}</article>
    </section>
    <section className="panel"><div className="panel-head"><div><span className="eyebrow">03 / footprint</span><h3>Branch performance</h3></div><span className="panel-count">Revenue ranking</span></div><div className="branch-list">{branches.map((branch, index) => <div className="branch-row" key={branch.branch_id}><span className="rank">0{index + 1}</span><div className="branch-name"><strong>{branch.branch}</strong><small>{branch.city}</small></div><div className="branch-bar"><span style={{ width: `${Math.max(6, (branch.revenue / (branches[0]?.revenue || 1)) * 100)}%` }} /></div><strong className="branch-total">{formatMoney(branch.revenue)}</strong></div>)}</div></section>
    <p className="footnote"><span>DATA MODE: {summary.data_mode.toUpperCase()}</span> Figures are computed by the backend. AI explanations never replace the underlying evidence.</p>
  </div>
}

function DataTable({ rows }: { rows: Record<string, unknown>[] }) {
  if (!rows.length) return <EmptyState text="No matching records." />
  const columns = Object.keys(rows[0]).slice(0, 8)
  return <div className="table-wrap"><table><thead><tr>{columns.map(column => <th key={column}>{column.replace(/_/g, ' ')}</th>)}</tr></thead><tbody>{rows.slice(0, 12).map((row, rowIndex) => <tr key={rowIndex}>{columns.map(column => <td key={column}>{typeof row[column] === 'number' ? formatNumber(row[column] as number) : String(row[column] ?? '—')}</td>)}</tr>)}</tbody></table></div>
}

function Assistant({ filters }: { filters: Filters }) {
  const suggestions = ['Show the top five products by revenue this month.', 'Compare branch sales for the selected period.', 'Which products are at reorder risk?', 'Summarize sales compared with the previous period.', 'Which categories generated the most revenue?', 'What is the company name?', 'How many products and sales are in this demo?']
  const [message, setMessage] = useState('')
  const [history, setHistory] = useState<AssistantResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const send = async (nextMessage = message) => {
    if (!nextMessage.trim()) return
    setLoading(true); setError(''); setMessage(nextMessage)
    try { const response = await api.chat(nextMessage, filters); setHistory(current => [response, ...current]) } catch (nextError) { setError((nextError as Error).message) } finally { setLoading(false) }
  }
  return <div className="page-stack assistant-page"><div className="assistant-intro"><div><span className="eyebrow">Evidence interface / limited tools</span><h3>Ask the retail question.<br /><em>Keep the evidence.</em></h3></div><p>The assistant selects a fixed analytics tool, the database computes the result, and the model explains only what came back.</p></div><div className="prompt-strip">{suggestions.map(prompt => <button key={prompt} onClick={() => send(prompt)}>{prompt}<span>↗</span></button>)}</div><div className="chat-box"><div className="chat-header"><span className="status-dot" />Assistant ready<span className="evidence-tag">NO ARBITRARY SQL</span></div><div className="chat-input-row"><input value={message} onChange={event => setMessage(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') void send() }} placeholder="Ask about revenue, branches, trends, or inventory…" /><button className="button button-primary" onClick={() => void send()} disabled={loading}>{loading ? 'Thinking…' : 'Ask'}</button></div></div>{error && <ErrorState message={error} />}{history.map((item, index) => <article className="answer-card" key={item.request_id}><div className="answer-meta"><span className="eyebrow">Answer {String(history.length - index).padStart(2, '0')}</span><span className="tool-tag">{item.tool_used || 'CLARIFICATION'}</span></div><p className="answer-copy">{item.answer}</p>{Array.isArray(item.result) ? <DataTable rows={item.result as Record<string, unknown>[]} /> : <pre className="result-object">{JSON.stringify(item.result, null, 2)}</pre>}<div className="caveat-list">{item.caveats.map(caveat => <span key={caveat}>↳ {caveat}</span>)}</div></article>)}</div>
}

function Inventory({ filters }: { filters: Filters }) {
  const [rows, setRows] = useState<InventoryRisk[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => { setLoading(true); api.inventory(filters).then(response => setRows(response.data)).catch(nextError => setError(nextError.message)).finally(() => setLoading(false)) }, [filters])
  const counts = useMemo(() => rows.reduce((acc, row) => { acc[row.status] = (acc[row.status] || 0) + 1; return acc }, {} as Record<string, number>), [rows])
  return <div className="page-stack"><div className="page-lede"><div><span className="eyebrow">Planning rule / 30-day lookback</span><p className="lede-value">Make stock pressure visible.</p></div><a className="button button-primary" href={api.csvUrl(filters)}>Export sales CSV <span>↓</span></a></div><div className="risk-strip"><div><strong>{counts.STOCKOUT_RISK || 0}</strong><span>Stockout risk</span></div><div><strong>{counts.REORDER_SOON || 0}</strong><span>Reorder soon</span></div><div><strong>{counts.OK || 0}</strong><span>OK</span></div><div><strong>{counts.INSUFFICIENT_DATA || 0}</strong><span>Insufficient data</span></div></div>{loading ? <LoadingState /> : error ? <ErrorState message={error} /> : <section className="panel"><div className="panel-head"><div><span className="eyebrow">Inventory control surface</span><h3>Branch / SKU risk queue</h3></div><span className="panel-count">Transparent rules</span></div><div className="table-wrap"><table><thead><tr><th>SKU / product</th><th>Branch</th><th>Stock</th><th>Avg daily</th><th>Lead time</th><th>Reorder point</th><th>Status / reason</th></tr></thead><tbody>{rows.map(row => <tr key={`${row.sku}-${row.branch}`}><td><strong>{row.sku}</strong><small>{row.product}</small></td><td>{row.branch}<small>{row.category}</small></td><td>{row.current_stock}</td><td>{row.average_daily_units_sold}</td><td>{row.lead_time_days} d</td><td>{row.reorder_point}</td><td><span className={`status-pill ${row.status.toLowerCase()}`}>{row.status}</span><small>{row.reason}</small></td></tr>)}</tbody></table></div><p className="rule-note"><strong>Rule:</strong> stockout risk = current stock ≤ average daily sales × lead time. Reorder soon = current stock ≤ lead-time demand + safety stock. Zero-sales history returns insufficient data.</p></section>}</div>
}

function About() {
  return <div className="page-stack about-page"><section className="about-hero"><span className="eyebrow">Data & about / read this first</span><h3>A portfolio prototype,<br /><em>not a live system.</em></h3><p>Retail BI Agent is a small decision-support surface built to demonstrate safe analytics architecture. It is deliberately disconnected from City Mart systems and uses deterministic synthetic supermarket data.</p></section><section className="about-grid"><article className="panel"><span className="eyebrow">What is real here</span><h3>Computed evidence</h3><p>Revenue, orders, units, gross profit, trends, branch rankings, and inventory labels are calculated by fixed backend queries against the demo database.</p></article><article className="panel"><span className="eyebrow">What the AI does</span><h3>Explains, not invents</h3><p>The assistant classifies a limited set of questions into typed tools. It cannot execute arbitrary SQL, see credentials, write records, or create purchase orders.</p></article><article className="panel"><span className="eyebrow">Inventory rule</span><h3>Simple planning signal</h3><p>Days of cover and reorder status use a configurable 30-day lookback, lead time, and safety stock. Business validation is required before operational use.</p></article></section><div className="notice notice-info"><strong>Data period:</strong> 2025-10-01 to 2026-09-30. <strong>Last refresh:</strong> generated during seed. <strong>License note:</strong> no confidential or City Mart data is included.</div></div>
}

export default function App() {
  const { filters, update, setFilters } = useFilters()
  const [options, setOptions] = useState<FilterOptions>({ branches: [], categories: [] })
  useEffect(() => { api.filters().then(setOptions).catch(() => undefined) }, [])
  return <ShellWrapper filters={filters} options={options} update={update} clear={() => setFilters(EMPTY_FILTERS)}>
    <Routes><Route path="/" element={<Dashboard filters={filters} />} /><Route path="/assistant" element={<Assistant filters={filters} />} /><Route path="/inventory" element={<Inventory filters={filters} />} /><Route path="/about" element={<About />} /></Routes>
  </ShellWrapper>
}

function ShellWrapper({ children, filters, options, update, clear }: { children: ReactNode; filters: Filters; options: FilterOptions; update: (key: keyof Filters, value: string) => void; clear: () => void }) {
  const location = useLocation()
  const pageName = location.pathname === '/' ? 'Dashboard' : location.pathname.slice(1).replace('-', ' ')
  return <div className="app-shell"><aside className="rail"><div className="brand"><CityMartMark /><div><strong>City Mart</strong><small>BI / DECISION DESK</small></div></div><div className="rail-intro"><span className="eyebrow">City Mart intelligence</span><h1>Make every<br />shelf visible.</h1><p>Read-only signals for the next operating decision.</p></div><nav className="nav-links" aria-label="Primary navigation"><NavLink to="/" end><span>01</span>Dashboard</NavLink><NavLink to="/assistant"><span>02</span>AI assistant</NavLink><NavLink to="/inventory"><span>03</span>Inventory risk</NavLink><NavLink to="/about"><span>04</span>Data & about</NavLink></nav><div className="rail-footer"><span className="status-dot" />Synthetic data mode<div className="mono">CMHL / portfolio MVP</div></div></aside><main className="main-canvas"><header className="topbar"><div><span className="eyebrow">City Mart BI / {pageName}</span><h2>{pageName === 'Dashboard' ? 'The weekly readout' : pageName}</h2></div><div className="demo-chip"><span className="status-dot" />Demo environment</div></header>{location.pathname !== '/about' && <FilterBar filters={filters} options={options} update={update} clear={clear} />}{children}</main></div>
}
