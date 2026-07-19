# tapiz-services — Claude Code Rules

Monorepo serverless mikroservisa (npm workspaces): `pdf/`, `excel/`, `mail/`, `storage/`, `mailbox/`.

* Svaki servis je samostalan Hono app, deploy na Vercel iz svog podfoldera (Root Directory).
* Edituj samo servis koji zadatak zahteva; ne menjaj zajednički obrazac bez potrebe.
* Tajne idu u `.env` (gitignored); commituj samo `.env.example`.
* Provere po servisu: `npm run typecheck && npm run build` (ili `-w <paket>` iz korena).
* Ne menjaj API oblik/status kodove bez provere pozivaoca (LMS/SDK).

**Auth je po servisu/ruti, ne generičko pravilo.** Da li ruta ima `x-api-secret`
proveru zavisi od toga ko je zove, ne od "svi servisi imaju isti middleware":
* `excel` nema auth uopšte — pozivan direktno iz browsera (`apps/web` SDK,
  `excelService.exportScoreSheet`), pa deljeni secret nije primenjiv.
* `mail`, `storage` (`/api/v2/*`) imaju servis-wide `apiKeyAuth` middleware —
  pozivani su isključivo server-to-server iz `apps/api`.
* `pdf` je mešovit: većina ruta je browser-pozivana (bez auth), ali
  `invoiceRoute.ts` je server-to-server (billing) i ima svoju inline
  `x-api-secret` proveru — ne pretpostavljaj da cross-cutting middleware
  pokriva sve rute u tom servisu.
* Pre dodavanja/uklanjanja auth na ruti, proveri KO je poziva (browser SDK vs
  `apps/api`) — to određuje da li joj treba deljeni secret.

Specifična pravila su u `<servis>/CLAUDE.md`.
