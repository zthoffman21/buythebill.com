import React, { useEffect, useState } from 'react'

type Alert = {
  id: number
  score: number
  status: string
  ticker: string | null
  transaction_date: string
  member: string
  reasons: string[]
}

export default function App() {
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const url = (import.meta as any).env?.VITE_API_BASE || '/api/alerts?status=new&limit=50'
    fetch(url)
      .then(r => r.json())
      .then(d => setAlerts(d.alerts || []))
      .catch(e => setError(String(e)))
      .finally(() => setLoading(false))
  }, [])

  return (
    <main style={{ fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif', padding: '2rem', maxWidth: 900, margin: '0 auto' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <h1 style={{ margin: 0 }}>BuyTheBill — Alerts</h1>
        <small>Concept Stage 1</small>
      </header>
      <p style={{ color: '#555' }}>Only post-publication public data. For informational/educational purposes only.</p>
      {loading && <p>Loading…</p>}
      {error && <p style={{ color:'crimson' }}>{error}</p>}
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {alerts.map(a => (
          <li key={a.id} style={{ border: '1px solid #ddd', borderRadius: 12, padding: '1rem', marginBottom: '1rem' }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <strong>{a.ticker ?? '—'}</strong>
              <span title="score" style={{ padding: '0.15rem 0.5rem', borderRadius: 8, border: '1px solid #ccc' }}>Score {a.score}</span>
            </div>
            <div style={{ fontSize: 14, color:'#444', marginTop: 6 }}>
              {a.member} · {new Date(a.transaction_date).toLocaleDateString()}
            </div>
            <div style={{ marginTop: 8, display:'flex', gap: 6, flexWrap:'wrap' }}>
              {a.reasons.map((r, i) => (
                <span key={i} style={{ fontSize: 12, padding:'0.2rem 0.5rem', border:'1px solid #eee', borderRadius: 999 }}>{r}</span>
              ))}
            </div>
          </li>
        ))}
        {!loading && alerts.length === 0 && <p>No alerts yet. Hit the mock ingest endpoint to seed data.</p>}
      </ul>
      <footer style={{ marginTop: 24, fontSize: 12, color: '#777' }}>
        <div>Try POST <code>/api/ingest/mock</code> then refresh.</div>
      </footer>
    </main>
  )
}