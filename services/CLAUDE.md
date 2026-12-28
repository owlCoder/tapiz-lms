# tapiz-services — Claude Code Rules

Monorepo serverless mikroservisa (npm workspaces): `pdf/`, `excel/`, `mail/`, `storage/`, `mailbox/`.

* Svaki servis je samostalan Hono app, deploy na Vercel iz svog podfoldera (Root Directory).
* Edituj samo servis koji zadatak zahteva; ne menjaj zajednički obrazac bez potrebe.
* Tajne idu u `.env` (gitignored); commituj samo `.env.example`.
* Provere po servisu: `npm run typecheck && npm run build` (ili `-w <paket>` iz korena).
* Ne menjaj API oblik/status kodove bez provere pozivaoca (LMS/SDK).

**Auth je po servisu/ruti, ne generičko pravilo** — zavisi od toga ko rutu zove.
Nijedna ruta koja generiše dokument ne sme biti bez auth.
* `pdf` i `excel`: rute koje zove browser (`apps/web`) traže LMS access token
  korisnika (`src/middleware/lmsAuth.ts`, HS256, `PDF_LMS_JWT_SECRET` /
  `EXCEL_LMS_JWT_SECRET` = `JWT_SECRET` iz `apps/api`) i proveravaju rolu.
  `pdf` server-to-server rute (transcript, invoice, timetable, room-occupancy,
  academic-calendar) traže `x-api-secret` (`PDF_SERVICE_SECRET`).
* `mail`, `storage` (`/api/v2/*`) imaju servis-wide `apiKeyAuth` middleware —
  pozivani su isključivo server-to-server iz `apps/api`.
* Pre dodavanja rute proveri KO je poziva (browser vs `apps/api`). Tajna nikad
  ne ide u browser kod.

Specifična pravila su u `<servis>/CLAUDE.md`.
