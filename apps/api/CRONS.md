# Cron Jobs

Cron jobs su implementirani kao GitHub Actions workflow-i u `.github/workflows/`.

Svi workflow-i koji zovu produkcioni API koriste jednu GitHub repo varijablu,
`vars.LMS_API_BASE_URL`, umesto hardkodovanog domena — ovo je isti base URL koji
se menja na svakom sezonskom cutover-u (VPS host tokom semestra, `https://tapiz-api-prod.vercel.app`
tokom serverless perioda). Nikada ne hardkodirati `api.tapiz.site` u novom workflow-u.

## Attendance Flush

**Fajl:** `.github/workflows/attendance-flush.yml`
**Raspored:** `0 8-20 * * 1-5` (svakog sata radnim danima, 08-20 UTC) + `0 */12 * * 0,6` (svakih 12h vikendom)
**Endpoint:** `POST /api/attendance/flush`
**Auth:** `Authorization: Bearer <CRON_SECRET>`

Rezervni flush attendance buffer-a iz Valkey-ja u MySQL. Glavni put je u samom zahtevu: svako prihvaćeno skeniranje zakazuje flush svoje sesije posle `ATTENDANCE_FLUSH_DELAY_MS` (default 2 s) kroz Vercel `waitUntil` (`Infrastructure/cache/writeBehindFlush.ts`), pa skeniranja ne čekaju cron. Isto važi za predaje kvizova. Ovaj cron i in-process worker na VPS-u (`ATTENDANCE_FLUSH_INTERVAL_MS`) hvataju samo ono što je glavni put propustio (npr. MySQL nedostupan tokom naleta). GitHub preskače i odlaže zakazane pokretanje, pa cron nikada ne sme biti jedini put.

## Quiz Submit Flush

**Fajl:** `.github/workflows/quiz-submit-flush.yml`
**Raspored:** `0 * * * *` (svakog sata)
**Endpoint:** `POST /api/knowledge/flush`
**Auth:** `Authorization: Bearer <CRON_SECRET>`

Cold-start backstop, ne primarni put: in-process `QuizSubmitFlushWorker` već flushuje na svakih 60s (`QUIZ_SUBMIT_FLUSH_INTERVAL_MS`) na svakoj toploj instanci. Ovaj cron pokriva slučaj kada nijedna instanca nije bila topla neko vreme.

## Daily Digest Emails

**Fajl:** `.github/workflows/digest-daily.yml`
**Raspored:** `0 6 * * *` (06:00 UTC svaki dan)
**Endpoint:** `POST /api/reports/digest/run?cadence=daily`
**Auth:** `Authorization: Bearer <CRON_SECRET>`

## Weekly Digest Emails (cadence-aware)

**Fajl:** `.github/workflows/digest-weekly.yml`
**Raspored:** `0 7 * * 1` (ponedeljak 07:00 UTC)
**Endpoint:** `POST /api/reports/digest/run?cadence=weekly`
**Auth:** `Authorization: Bearer <CRON_SECRET>`

Zamenjuje `weekly-digest.yml` (čita `digestCadence` po korisniku umesto starog `weeklyDigestEmailEnabled` boolean-a).

## Weekly Digest Emails (superseded by digest-weekly.yml)

**Fajl:** `.github/workflows/weekly-digest.yml`
**Raspored:** samo `workflow_dispatch` — schedule je namerno isključen.
**Endpoint:** `POST /api/reports/weekly-digest/run`
**Auth:** `Authorization: Bearer <CRON_SECRET>`

Ostaje kao manuelni fallback dok `digest-weekly.yml` ne odradi čist produkcioni run; ruta i dalje radi i base URL se ažurira zajedno sa ostalima (da ručno pokretanje tokom VPS sezone gađa aktivni runtime), ali fajl se ne briše niti mu se vraća schedule kao deo ovog zadatka.

## Invoice Dunning Reminders

**Fajl:** `.github/workflows/invoice-dunning.yml`
**Raspored:** `0 9 * * *` (09:00 UTC svaki dan)
**Endpoint:** `POST /api/billing/dunning/run`
**Auth:** `Authorization: Bearer <CRON_SECRET>`

## License Expiry Reminders

**Fajl:** `.github/workflows/license-expiry-reminders.yml`
**Raspored:** `0 8 * * *` (08:00 UTC svaki dan)
**Endpoint:** `POST /api/admin/licenses/send-expiry-reminders`
**Auth:** `Authorization: Bearer <CRON_SECRET>`

## Storage Quota Alerts

**Fajl:** `.github/workflows/storage-quota-alerts.yml`
**Raspored:** `0 8 * * *` (08:00 UTC svaki dan)
**Endpoint:** `POST /api/storage/quota-alerts/run`
**Auth:** `Authorization: Bearer <CRON_SECRET>`

## Billing Usage Snapshots

**Fajl:** `.github/workflows/billing-usage-snapshots.yml`
**Raspored:** `0 6 1 * *` (1. u mesecu, 06:00 UTC)
**Endpoint:** `POST /api/billing/usage-snapshots/run`
**Auth:** `Authorization: Bearer <CRON_SECRET>`

## Data Retention Run

**Fajl:** `.github/workflows/retention-cron.yml`
**Raspored:** `0 3 * * 0` (nedelja 03:00 UTC)
**Endpoint:** `POST /api/retention/run` (podržava `?dryRun=1`)
**Auth:** `Authorization: Bearer <CRON_SECRET>` (GitHub secret `CRON_SECRET_PROD`, kao ostali cron-ovi; do 2026-10-21 je workflow koristio `CRON_SECRET` i svaki run je padao sa 401)

Petlja do 5 puta dok `done: true` ne dobije u odgovoru — vidi `RETENTION.md`.

Drugi korak istog workflow-a: `POST /api/retention/document-content-gc` (`?dryRun=1`, `&cursor=`) briše objekte sa sadržajem dokumenata u Storage-u na koje nijedan dokument ne pokazuje. Nastavlja se po `nextCursor`; `failures > 0` obara job.

### GitHub repository variable

| Variable | Vrednost tokom VPS sezone | Vrednost tokom serverless sezone |
|---|---|---|
| `LMS_API_BASE_URL` | `https://<VPS API hostname>` (manuelni DNS/TLS korak pre aktivacije) | `https://tapiz-api-prod.vercel.app` |

### GitHub Secrets

Dodati u GitHub repo → Settings → Secrets and variables → Actions:

| Secret | Environment |
|---|---|
| `CRON_SECRET_PROD` | Production |
| `CRON_SECRET_PREVIEW` | Preview |

### Ručno pokretanje

Svi workflow-i imaju `workflow_dispatch` trigger — mogu se pokrenuti ručno iz GitHub Actions taba.
