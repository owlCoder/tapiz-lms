# Cron Jobs

## pg_cron (PostgreSQL — Aiven)

Definisano u `sql/04_pg_cron.sql`. Zahteva `pg_cron` extension aktiviran na Aiven konzoli.
Izvršava se direktno u bazi — nula konekcija iz app pool-a, ne budi Vercel.

| Job name | Raspored | Šta radi |
|---|---|---|
| `cleanup-uptime-checks` | svaki dan 01:00 UTC | Briše `uptime_checks` starije od 30 dana |
| `cleanup-notifications` | svaki dan 01:05 UTC | Briše `notifications` starije od 30 dana (cascade briše `notification_reads`) |
| `cleanup-audit-logs` | svaki dan 01:10 UTC | Briše `audit_logs` starije od 14 dana |
| `cleanup-abandoned-attempts` | svaki dan 01:15 UTC | Briše `quiz_attempts` bez `submittedAt` starije od 7 dana (napušteni pokušaji) |
| `nullify-draft-answers` | svaki dan 01:20 UTC | Postavlja `draftAnswers = NULL` na submitted attempts — finalni odgovori su u `attempt_answers` |

## Vercel cron

Definisano u `vercel.json`. Poziva Hono route sa `Authorization: Bearer $CRON_SECRET`.
Mora biti Vercel jer koristi Valkey i HTTP probe spoljnih servisa.

| Route | Raspored | Šta radi |
|---|---|---|
| `GET /api/attendance/flush` | svaki sat (`0 * * * *`) | Safety-net flush pending attendance zapisa iz Valkey buffera u PostgreSQL. Primarni flush se dešava automatski pri zatvaranju/deaktivaciji/regeneraciji QR sesije u `SessionBaseService`. |
