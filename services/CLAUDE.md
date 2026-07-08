# tapiz-services — Claude Code Rules

Monorepo serverless mikroservisa (npm workspaces): `pdf/`, `excel/`, `mail/`, `storage/`, `mailbox/`.

* Svaki servis je samostalan Hono app, deploy na Vercel iz svog podfoldera (Root Directory).
* Edituj samo servis koji zadatak zahteva; ne menjaj zajednički obrazac bez potrebe.
* Tajne idu u `.env` (gitignored); commituj samo `.env.example`.
* Provere po servisu: `npm run typecheck && npm run build` (ili `-w <paket>` iz korena).
* Ne menjaj API oblik/status kodove bez provere pozivaoca (LMS/SDK).

Specifična pravila su u `<servis>/CLAUDE.md`.
