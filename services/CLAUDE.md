# Servisi (`services/`) — Claude Code Rules

Serverless mikroservisi (npm workspaces monorepa): `pdf/`, `excel/`, `mail/`.
Skladištenje fajlova nije ovde: deo je `apps/api` (`Application/services/storage`).
Zajednički kod (brend, palete za štampu, obrada grešaka, provera LMS tokena) je u
`packages/service-kit` (`@stative/service-kit`).

* Svaki servis je samostalan Hono app, deploy na Vercel iz svog podfoldera (Root Directory).
* Edituj samo servis koji zadatak zahteva; ne menjaj zajednički obrazac bez potrebe.
* Tajne idu u `.env` (gitignored); commituj samo `.env.example`.
* Provere po servisu: `npm run typecheck && npm run build` u folderu servisa, ili iz korena
  `npm run services:typecheck`, `services:build`, `services:test`.
* `exceljs` je zavisnost samo `services/excel` (`npm audit` ga prijavljuje). Ne uvozi ga
  nigde drugde, naročito ne u `apps/api`.
* Ne menjaj API oblik/status kodove bez provere pozivaoca (LMS/SDK).

**Auth je po servisu/ruti, ne generičko pravilo** — zavisi od toga ko rutu zove.
Nijedna ruta koja generiše dokument ne sme biti bez auth.
* `pdf` i `excel`: rute koje zove browser (`apps/web`) traže LMS access token
  korisnika (`src/middleware/lmsAuth.ts`, HS256, `PDF_LMS_JWT_SECRET` /
  `EXCEL_LMS_JWT_SECRET` = `JWT_SECRET` iz `apps/api`) i proveravaju rolu.
  `pdf` server-to-server rute (transcript, timetable, room-occupancy,
  academic-calendar) traže `x-api-secret` (`PDF_SERVICE_SECRET`).
* `mail` ima servis-wide `apiKeyAuth` middleware — pozivan je isključivo
  server-to-server iz `apps/api`.
* Pre dodavanja rute proveri KO je poziva (browser vs `apps/api`). Tajna nikad
  ne ide u browser kod.

Specifična pravila su u `<servis>/CLAUDE.md`.
