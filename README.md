# buythebill — Concept Stage 1 (Politicians only)

Stack: Cloudflare Workers (API) + D1 + optional KV, and a minimal Vite React frontend.

## Quickstart

1. **Create D1 & push schema**
```bash
wrangler d1 create buythebill-db
wrangler d1 execute buythebill-db --file=infra/schema.sql --local=false
```

2. **Configure wrangler bindings**
- Edit `wrangler.toml` with your `database_id` and KV id (or remove KV section).

3. **Run the worker**
```bash
pnpm i
pnpm dev:worker
# In another shell, seed mock data:
curl -X POST http://127.0.0.1:8787/api/ingest/mock
# List alerts:
curl http://127.0.0.1:8787/api/alerts
```

4. **Run the web app** (optional during concept stage; it fetches `/api/alerts` when proxied)
```bash
cd apps/web
pnpm i
pnpm dev
```

> Notes
> - This stage focuses on *political figure* disclosures only (STOCK Act).
> - All data is post-publication and public. No investment advice.
> - The `/api/ingest/mock` route seeds example data + alerts for UI testing.