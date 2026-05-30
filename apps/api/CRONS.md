# Scheduled Jobs

## Summary

| Endpoint | Auth | Trigger | Interval | Purpose |
|---|---|---|---|---|
| `POST /api/attendance/flush` | `CRON_SECRET` | External (cron-job.org) | Every 5 min | Flush pending attendance from Valkey to PostgreSQL |

---

## `POST /api/attendance/flush`

Flushes all pending QR attendance records from Valkey into PostgreSQL.

**Auth:** `Authorization: Bearer <CRON_SECRET>`

**Trigger:** External cron via [cron-job.org](https://cron-job.org) — runs every 5 minutes.

**What it does:**
1. Reads all pending attendance records from Valkey
2. Bulk-inserts into `attendances` table with `ON CONFLICT (student_id, session_id) DO NOTHING`
3. Removes records from Valkey **only after** PostgreSQL confirms the insert
4. On DB failure — records stay in Valkey (TTL 72h) and are retried on next run

**Success response:**
```json
{ "ok": true }
```

**Error responses:**
- `401` — missing or wrong `Authorization` header
- `500` — DB or Valkey error (records are not lost)

---

## Setting Up the External Cron (cron-job.org)

1. Register at [https://cron-job.org](https://cron-job.org) (free)
2. Create a new cronjob:

| Field | Value |
|---|---|
| URL | `https://<vercel-domain>/api/attendance/flush` |
| Method | `POST` |
| Schedule | Every 5 minutes |
| Header name | `Authorization` |
| Header value | `Bearer <CRON_SECRET>` |

3. Save, enable, and use **Run now** to verify you get `{ "ok": true }`

---

## Environment Variable

`CRON_SECRET` must be set in two places:

**Vercel** — Settings → Environment Variables → `CRON_SECRET`

**Local** — `tapiz-rest-api/.env`:
```env
CRON_SECRET=<value>
```

Generate a secret:
```bash
openssl rand -hex 32
```

The same value must be used in both Vercel and the cron-job.org header.

---

## Adding a New Scheduled Job

1. Add a protected route — check `Authorization: Bearer <SECRET>`
2. Add the secret to Vercel env vars and local `.env`
3. Create a cronjob on cron-job.org with the correct URL, method, and header
4. Add a row to the summary table at the top of this file
