-- D1 schema for concept stage (politicians only)
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS filers (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  chamber       TEXT CHECK (chamber IN ('house','senate')),
  party         TEXT,
  state         TEXT,
  district      TEXT,
  bioguide_id   TEXT,
  source_url    TEXT,
  created_at    TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_filers_name ON filers(name);

CREATE TABLE IF NOT EXISTS disclosures (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  filer_id      INTEGER NOT NULL REFERENCES filers(id) ON DELETE CASCADE,
  source        TEXT CHECK (source IN ('house','senate')) NOT NULL,
  report_id     TEXT,
  report_type   TEXT,
  filed_date    TEXT,
  period_start  TEXT,
  period_end    TEXT,
  url           TEXT,
  fetched_at    TEXT,
  sha256        TEXT
);
CREATE INDEX IF NOT EXISTS idx_disclosures_filer ON disclosures(filer_id);
CREATE INDEX IF NOT EXISTS idx_disclosures_filed ON disclosures(filed_date);

CREATE TABLE IF NOT EXISTS trades (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  disclosure_id     INTEGER NOT NULL REFERENCES disclosures(id) ON DELETE CASCADE,
  filer_id          INTEGER NOT NULL REFERENCES filers(id) ON DELETE CASCADE,
  ticker            TEXT,
  company_name      TEXT,
  asset_type        TEXT,
  transaction_date  TEXT NOT NULL,
  transaction_type  TEXT CHECK (transaction_type IN ('purchase','sale','exchange','unknown')),
  amount_range      TEXT,
  amount_min        REAL,
  amount_max        REAL,
  owner             TEXT,
  comments          TEXT,
  source_row        TEXT,
  created_at        TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_trades_ticker_date ON trades(ticker, transaction_date);
CREATE INDEX IF NOT EXISTS idx_trades_filer_date ON trades(filer_id, transaction_date);

CREATE TABLE IF NOT EXISTS alerts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  trade_id      INTEGER NOT NULL REFERENCES trades(id) ON DELETE CASCADE,
  score         REAL NOT NULL,
  reasons_json  TEXT NOT NULL,
  relevant      INTEGER NOT NULL DEFAULT 1,
  status        TEXT CHECK (status IN ('new','emailed','suppressed')) DEFAULT 'new',
  alerted_at    TEXT
);
CREATE INDEX IF NOT EXISTS idx_alerts_score ON alerts(score DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_status ON alerts(status);

CREATE TABLE IF NOT EXISTS price_cache (
  ticker     TEXT NOT NULL,
  date       TEXT NOT NULL,
  open       REAL,
  close      REAL,
  volume     REAL,
  source     TEXT,
  fetched_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (ticker, date)
);

CREATE TABLE IF NOT EXISTS alert_perf (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  alert_id       INTEGER NOT NULL REFERENCES alerts(id) ON DELETE CASCADE,
  horizon_days   INTEGER NOT NULL,
  ret_pct        REAL NOT NULL,
  bench_tkr      TEXT DEFAULT 'SPY',
  bench_ret_pct  REAL
);

CREATE TABLE IF NOT EXISTS subscribers (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  email       TEXT UNIQUE NOT NULL,
  created_at  TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  verified    INTEGER DEFAULT 0
);