# Cron Jobs

Cron jobs su implementirani kao GitHub Actions workflow-i u `.github/workflows/`.

## Attendance Flush

**Fajl:** `.github/workflows/attendance-flush.yml`
**Raspored:** svakih 5 minuta (`*/5 * * * *`)
**Endpoint:** `POST /api/attendance/flush`
**Auth:** `Authorization: Bearer <CRON_SECRET>`

Flushuje attendance buffer iz Valkey cache-a u PostgreSQL bazu. Isti flush se triggeruje i automatski kada broj pending unosa po sesiji dostigne `ATTENDANCE_FLUSH_THRESHOLD`.

| Environment | URL |
|---|---|
| Production | `https://api.tapiz.site/api/attendance/flush` |
| Preview | `https://tapiz-api-dev.vercel.app/api/attendance/flush` |

### GitHub Secrets

Dodati u GitHub repo → Settings → Secrets and variables → Actions:

| Secret | Environment |
|---|---|
| `CRON_SECRET_PROD` | Production |
| `CRON_SECRET_PREVIEW` | Preview |

### Vercel Env Variables

| Variable | Environment |
|---|---|
| `CRON_SECRET` | Production |
| `CRON_SECRET` | Preview |

### Ručno pokretanje

Workflow ima `workflow_dispatch` trigger — može se pokrenuti ručno iz GitHub Actions taba.
