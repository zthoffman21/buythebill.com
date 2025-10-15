import { Hono } from 'hono'
import { cors } from 'hono/cors'
import type { Env } from './types'

type TradeRow = {
  id: number; disclosure_id: number; filer_id: number;
  ticker: string|null; company_name: string|null; transaction_date: string;
  transaction_type: string; amount_max: number|null;
}
type AlertRow = { id:number; trade_id:number; score:number; reasons_json:string; relevant:number; status:string }

const app = new Hono<{ Bindings: Env }>()

app.use('*', cors())

app.get('/api/health', (c) => c.json({ ok: true, ts: new Date().toISOString() }))

// Minimal list alerts (joined with trader + trade info)
app.get('/api/alerts', async (c) => {
  const db = c.env.D1_DB
  const status = c.req.query('status') || 'new'
  const limit = Math.min(parseInt(c.req.query('limit') || '50', 10), 200)
  const q = `
    SELECT a.id as alert_id, a.score, a.status, a.reasons_json,
           t.ticker, t.transaction_date,
           f.name as member
    FROM alerts a
    JOIN trades t ON a.trade_id = t.id
    JOIN filers f ON t.filer_id = f.id
    WHERE a.status = ?
    ORDER BY a.id DESC
    LIMIT ?
  `
  const resp = await db.prepare(q).bind(status, limit).all()
  const alerts = (resp.results||[]).map((r:any) => ({
    id: r.alert_id,
    score: r.score,
    status: r.status,
    ticker: r.ticker,
    transaction_date: r.transaction_date,
    member: r.member,
    reasons: JSON.parse(r.reasons_json||'[]')
  }))
  return c.json({ alerts })
})

// Concept-stage ingest (mock data): inserts a small set and creates alerts
app.post('/api/ingest/mock', async (c) => {
  const db = c.env.D1_DB
  // Simple mock: one filer, one disclosure, multiple trades
  const now = new Date().toISOString()
  await db.batch([
    db.prepare("INSERT INTO filers (name, chamber, party, state) VALUES (?,'house','R','TX')").bind("Rep. Jane Doe"),
  ])
  const filerId = (await db.prepare("SELECT id FROM filers WHERE name=? ORDER BY id DESC LIMIT 1").bind("Rep. Jane Doe").first())?.id
  await db.prepare("INSERT INTO disclosures (filer_id, source, report_type, filed_date, fetched_at) VALUES (?,'house','PTR',?,?)").bind(filerId, now.slice(0,10), now).run()
  const disclosureId = (await db.prepare("SELECT id FROM disclosures WHERE filer_id=? ORDER BY id DESC LIMIT 1").bind(filerId).first())?.id
  // three trades (one large, one small, one option-like)
  const trades = [
    { ticker: 'NVDA', company_name: 'NVIDIA Corp', transaction_date: now.slice(0,10), transaction_type: 'purchase', amount_range: '$50,001 - $100,000', amount_min: 50001, amount_max: 100000, comments: 'Mock' },
    { ticker: 'MSFT', company_name: 'Microsoft', transaction_date: now.slice(0,10), transaction_type: 'purchase', amount_range: '$1,001 - $15,000', amount_min: 1001, amount_max: 15000, comments: 'Mock small' },
    { ticker: 'QQQ', company_name: 'Invesco QQQ', transaction_date: now.slice(0,10), transaction_type: 'purchase', amount_range: '$100,001 - $250,000', amount_min: 100001, amount_max: 250000, comments: 'Mock large' }
  ]
  for (const t of trades) {
    await db.prepare(`
      INSERT INTO trades (disclosure_id, filer_id, ticker, company_name, transaction_date, transaction_type, amount_range, amount_min, amount_max, comments)
      VALUES (?,?,?,?,?,?,?,?,?,?)
    `).bind(disclosureId, filerId, t.ticker, t.company_name, t.transaction_date, t.transaction_type, t.amount_range, t.amount_min, t.amount_max, t.comments).run()
  }
  // Create alerts for purchases with amount_max >= 50000 and ticker present, relevance window = today (mock true)
  const tradeRows = await db.prepare("SELECT * FROM trades WHERE disclosure_id=?").bind(disclosureId).all()
  for (const r of (tradeRows.results||[]) as any[]) {
    const relevant = 1
    const reasons = []
    if (r.amount_max && r.amount_max >= 50000) reasons.push("Large disclosed purchase amount range")
    if (r.ticker) reasons.push(`Ticker present (${r.ticker})`)
    const score = (r.amount_max? Math.min(100, Math.round(r.amount_max/2500)) : 1) + (r.ticker? 5:0)
    if (reasons.length >= 2) {
      await db.prepare("INSERT INTO alerts (trade_id, score, reasons_json, relevant, status) VALUES (?,?,?,?, 'new')").bind(r.id, score, JSON.stringify(reasons), relevant).run()
    }
  }
  return c.json({ insertedTrades: (tradeRows.results||[]).length }, 201)
})

export default app