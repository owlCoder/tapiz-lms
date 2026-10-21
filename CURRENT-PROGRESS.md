# CURRENT-PROGRESS — Tapiz LMS modernizacija (MySQL)

Stanje na dan 2026-10-21, grana `dev` (usklađena sa `origin/dev`; pomoćni worktree `modernization/next` je uklonjen jer je bio identičan `dev`-u). Ovaj fajl je predaja za sledećeg agenta.

## Upit za sledećeg agenta

> Pročitaj ceo ovaj fajl, zatim `docs/modernization/README.md`, `apps/api/CLAUDE.md` (MySQL pravila) i `ops/local-mysql/README.md`.
> Proveri da li `dev` prolazi provere iz odeljka „Provere pre push-a“. Proveri ono što je urađeno, ispravi i optimizuj gde treba, pa nastavi otvorene stavke redom iz odeljka „Šta sledi“.
> Produkcioni Aiven PostgreSQL je **isključivo read-only izvor** za lokalni test migracije; ne povezuj se na njega osim ako korisnik eksplicitno traži svež snimak (`selectiveCopy.ts`). API više ne radi sa PostgreSQL-om i ne sme se optimizovati za njega.
> Radi na `dev` (ili na grani iz `dev` pa fast-forward), commit + push na `dev` posle svake celine, bez force push-a, bez diranja `main`, bez Co-Authored-By/AI potpisa u commitovima. Android kod i generisani Android SDK se ne menjaju (`npm run check:android-unchanged -- --base 5d18e2098`); SDK regeneriši samo sa `npm run generate:contracts:ts`.
> Na kraju svake veće celine pripremi kratak izveštaj za ChatGPT code review (faze, commitovi, testovi, rizici, sledeće).

## Početni zahtev korisnika (sažeto, sve tačke važe)

Modernizovati Tapiz LMS (web + REST API + TS SDK; Android van opsega) uz očuvanje akademskih funkcija, pojednostavljenje koda i prelazak sa PostgreSQL-a na **Aiven MySQL**. Faze:

0. Analiza: šema, rute, servisi, DI, SDK, PG-specifični upiti, nekorišćene zavisnosti, potrošači API-ja, backup, tajne u Git istoriji.
1. Aiven MySQL: `mysql2` + Drizzle MySQL, sve šeme/indeksi/ograničenja/upiti, kolacije, UNIQUE sa NULL, transakcije, verzionisane migracije (bez `drizzle-kit push` na produkciji), ukloniti PG drajver/cron/replikaciju posle prelaska.
2. Selektivna migracija: univerziteti/fakulteti/smerovi, studenti/asistenti/admini, predmeti/akademske godine/upisi, kompletno trenutno stanje bodovnih tabela (sheets/columns/rows/cells, formule, podešavanja). **Ne prenositi**: sheet_versions, prisustvo i stare termine, stare kvizove, dokumente/materijale/fajlove, logove/notifikacije/keš. Ostalo inventarisati, ne pretpostavljati.
3. Cloudflare R2: novi dokumenti — veliki JSON u objektnom skladištu preko postojećeg Tapiz Storage servisa, MySQL drži metapodatke/vlasništvo/dozvole/pokazivač/verziju; autosave, zaštita od sukoba, čišćenje napuštenih objekata, sigurno brisanje priloga; bez prenosa starih fajlova.
4. Termini i prisustvo: odvojiti pravilo rasporeda od održanog termina; svako održavanje ima identitet i datum; isti čas isti dan ne pravi novi termin, drugi dan pravi; QR i ručno nad istim sessionId i punim spiskom; pending sken ≠ trajno sačuvan; prikaz pending broja/starosti/poslednjeg upisa/grešaka; Valkey nedostupan ≠ prazan red; bez gubitka pending podataka (TTL/restart).
5. Odobravanje studenata: grupno, precizan izbor, broj izabranih, fakultetske granice, idempotentno, evidencija ko je odobrio; automatsko samo za pouzdane izvore/verifikovana pravila.
6. Čišćenje: ukloniti apiContract lifecycle centar (zadržati contract-first/OpenAPI i javni changelog), resourceBooking, Ably ostatke, stare PG skripte; pojednostaviti a zadržati apiKey/apiUsage/webhook/sisSync/integration; zadržati courseDesign/Preview/Health, flashcard/form/todo/decks/exam/syllabus, billing/plan/license/oauth, mailbox.
7. Testiranje i prelazak: auth/dozvole, institucije/upisi, migrirane bodovne tabele i formule, novi kvizovi, dokumenti u R2, QR pod opterećenjem/duplikati/flush/oporavak, ručno prisustvo, odobravanje, integracije/licence/billing/OAuth, SDK i web build. Probna migracija, zatim kontrolisan završni prenos uz freeze i rollback plan. Stara baza ostaje kao zaštićena kopija.

Dodatno: lokalni Docker (MySQL, Valkey, MinIO, API, web), lokalna selektivna kopija iz produkcije (samo SELECT, READ ONLY snapshot), izveštaj poređenja izvor/odredište, ponovljivo punjenje prazne baze, ništa od podataka/tajni u Git ili AI izveštaje, lokalno bez slanja mejlova/webhookova. Korisnik je usput tražio: koristiti i Haiku 5.5 agente za proste poslove; smanjiti/pojednostaviti testove (previše ih je); `CLAUDE.md` prebaciti na `AGENTS.md` pri sređivanju dokumentacije; ne kopirati stalno iz produkcije nego raditi sa lokalnom kopijom.

## Urađeno (na `dev`)

| Faza | Status | Commitovi |
|---|---|---|
| 0 Analiza, bezbednost, izolovana infra | gotovo | `78199c7fa`, `a1ec79037`, `1b59aaece` |
| 1 API na MySQL 8.4 (126 tabela, versioned migracije, repozitorijumi, testovi, CI) | gotovo | `9547f7002`, `3c7b9da27`, `d6fa817fe`, `6f81cc425` |
| 2 Selektivna kopija + verifikacija (18 tabela, 1.106 ćelija, 9 formula, 1.146 izračunavanja identično) | gotovo lokalno | `a1ec79037`, `d6fa817fe` |
| 6 Uklonjeni resourceBooking + API lifecycle centar, changelog sačuvan; ops/VPS dokumentacija za Aiven MySQL | gotovo | `7e1ad69b9`, `9d5302215`, `0d9a4e942` |
| 5 Grupno odobravanje (API `POST /auth/approve-students`, approvedAt/ById/ByRole, audit, web na obe stranice) | gotovo | `2fdf67b20`, `3f2b6d350` |
| 4 Termin po danu (`heldOn`), pending bez TTL-a, FK-izolacija flush-a, status bafera (`GET /attendance/session-buffer/:id`, web) | gotovo | `f2bb8723c`, `81e868fc6` |
| 3 Dokumenti u R2 | **nije započeto u kodu — blokirano odlukom (vidi Rizici)** | — |
| 7 Celokupna proba i plan prelaska | delimično (lokalni smoke, integracioni testovi) | — |

Migracije (`apps/api/drizzle`): `0000_mysql_baseline`, `0001_remove_retired_modules`, `0002_student_approver`, `0003_session_occurrence` (backfill `heldOn` po Europe/Belgrade sa UTC rezervom).

Verifikovano na poslednjem `dev`: API typecheck/lint/build, 1.678 testova prolazi (0 pada, 6 preskočenih bez MySQL env-a), MySQL+Valkey integracioni testovi 14/14, web lint/typecheck/locale/cycles/dead + 250 testova, SDK 16, contracts drift OK, Android nepromenjen. Lokalno uživo: GET smoke svih ruta po ulogama (5xx samo lokalni storage koji nije podignut), UI asistent/menadžer nad migriranim podacima, grupno odobravanje, QR → pending → flush → MySQL.

## Lokalni rad (bez produkcije)

Iz `tapiz-lms`:
```sh
node ops/local-mysql/init-env.mjs            # jednom; .env za Docker (gitignored)
node ops/local-mysql/init-api-env.mjs        # jednom; ops/local-mysql/api.env sa novim tajnama
docker compose --env-file ops/local-mysql/.env -f ops/local-mysql/compose.yaml up -d
npm run local:seed --workspace=apps/api      # tapiz_app iz verifikovanog lokalnog snimka tapiz_local (offline, --reset)
npm run dev:local --workspace=apps/api       # API na :3001 nad tapiz_app
npm run dev:local --workspace=apps/web       # web na :5173 (prava aplikacija; index.html je i dalje obaveštenje za produkciju)
npm run local:smoke --workspace=apps/api     # GET smoke svih ruta po ulogama, samo statusi
```
- `tapiz_local` = verifikovani snimak iz produkcije (rehearsal DDL, marker `verified`). Osvežava se SAMO eksplicitno: `npx tsx apps/api/scripts/modernization/selectiveCopy.ts --source-env <privatni env> --allow-privileged-readonly --report <novi fajl>` posle guarded reset-a (`resetLocalMysql.ts`).
- `tapiz_app` = runtime šema iz migracija + kopija iz `tapiz_local`; `npm run local:seed` ga pravi iznova.
- MySQL integracioni testovi: baza `tapiz_runtime_test` (env u `_local/secrets/local/tapiz-runtime-test.env`), reset šeme: `node _local/qa/apply-runtime-schema.cjs`, zatim `NODE_ENV=test TAPIZ_MYSQL_TEST=1 TAPIZ_TEST_VALKEY_URL=redis://127.0.0.1:16379 npx tsx --import ./tests/testLifecycle.ts --test tests/*.integration.test.ts tests/mysql*.test.ts` (u `apps/api`, uz `DB_*` iz tog env-a).
- Worktree napomena: u git worktree-u `apps/web/node_modules` mora biti direktorijum simlinkova sa `@tapizlabs/sdk` i `@tapizlabs/ui` na pakete tog worktree-ja, inače web vidi SDK iz glavnog checkout-a.

## Rizici i otvorene odluke (za korisnika)

1. **Faza 3 / Storage brisanje posle 365 dana (BLOKER).** `tapiz-services/storage` ima globalnu lifecycle politiku `expire_after_days: 365` (seed-local/production): svaki fajl se trajno briše godinu dana posle otpremanja, osim scope-a pod legal-hold retention politikom. Sadržaj dokumenta u Storage-u bi nestao ako se dokument ne menja godinu dana (isto već važi za ugrađene slike). Predlog (najbezbednije): sadržaj dokumenata čuvati pod zasebnim scope prefiksom (npr. `lms-docs/faculty:X/subject:Y`) i dodati legal-hold retention red za taj prefiks u Storage bazi — to je izmena produkcione Storage baze i traži odobrenje. Alternativa: dodati izuzeće u Storage kod (drugi repo). Do odluke ne implementirati prenos sadržaja u Storage. Plan implementacije je spreman: port `DocumentContentStore` (inline fallback bez Storage-a; external: upload novog objekta → CAS update po `content_version` uz postojeći edit lease → brisanje starog objekta), kolone `content_file_id`, `content_version`, `content_bytes`; GC job (`POST /maintenance/storage-gc`, CRON_SECRET, dryRun) koji po subject scope-u lista `document-content/`, `documents/`, `decks/`, `editor-library-hidden` i briše samo objekte starije od grace perioda koje ne referencira nijedan dokument/šablon/deck (konzervativan JSON walk). Lokalno treba podići Storage servis (local PG `storage-postgres` + MinIO iz `ops/local-mysql`).
2. **Aiven MySQL vremenske zone**: heatmap i backfill `heldOn` koriste `CONVERT_TZ(..., 'Europe/Belgrade')`. Lokalno rade; na Aiven-u proveriti da su tz tabele učitane (`SELECT CONVERT_TZ(NOW(),'+00:00','Europe/Belgrade')` ne sme biti NULL).
3. **Formule**: API i web evaluator se već razlikuju u 157 izračunatih rezultata (nezavisno od migracije). Treba odluka o semantici; ne menjati poene automatski.
4. **8 produkcionih timetable tabela** van Drizzle šeme i 84 tabele bez odluke o istoriji — ne prenositi/brisati bez odluke. Ponavljajuće pravilo rasporeda nije modelovano (timetable modul je ranije povučen); trenutni model: `sessions` red = održani termin (`heldOn`).
5. **pg_cron poslovi uklonjeni** (brisali su notifikacije posle 30 dana, audit/activity posle 90, stare pokušaje kvizova, sheet_versions). Kanonsko čišćenje je `POST /retention/run` (12 meseci). Odluka: da li vratiti strože rokove u RetentionService.
6. **Automatsko odobravanje** nije prošireno: nema verifikacije email adrese, pa pravilo po domenu ne bi bilo bezbedno. Postojeće: osoblje/uvoz odobravaju automatski, samoregistracija čeka.
7. **Tajne**: Gitleaks našao 77 kandidata u istoriji (stari `.env`, `.env.prod`, Android keystore.properties); jedan dijagnostički ispis je delimično otkrio tajni fajl — rotirati pogođeni kredencijal. Istorija nije prepisivana.
8. **Generator SDK-a** deduplikuje strukturno iste inline šeme (npr. telo zahteva sa istim `studentIds`) i preimenuje modele drugih ruta — pri novim ugovorima proveriti `git status packages/sdk/typescript/src/generated` da nijedan postojeći model ne nestaje.
9. Android generisani SDK i dalje sadrži `ResourceBookingApi` (bez poziva u aplikacijama); ugovori za sesije nisu proširili polje `heldOn`.

## Šta sledi (redosled)

1. Dobiti odluku za rizik 1, pa implementirati fazu 3 po gornjem planu (+ web: slanje `baseContentVersion`, poruka o sukobu), lokalno sa pravim Storage servisom.
2. Smanjiti testove (zahtev korisnika): ukloniti brojačke/manifest testove koji samo ponavljaju definicije, spojiti redundantne contract testove po domenu, zadržati testove kritičnih tokova (auth/dozvole, ocene/formule, prisustvo QR/flush, kvizovi, odobravanje, migracija). Meta-test „svaka ruta ima test“ pojednostaviti ili ukloniti.
3. Dokumentacija: `CLAUDE.md` → `AGENTS.md` u `tapiz-lms` (root, `apps/api`, `apps/web`, `packages/*`) uz kratak `CLAUDE.md` koji sadrži samo `@AGENTS.md`; osvežiti `MAP.md` (claude-mapper), `docs/modernization/README.md` (zastareo: još piše da je API na PostgreSQL-u), `ops/local-mysql/README.md` (zastareo), `apps/api/RETENTION.md`.
4. Prebaciti `_local/qa/apply-runtime-schema.cjs` u repo skriptu (`apps/api/scripts/modernization/resetRuntimeTestDb.ts`) i obrisati ga iz `_local/qa`; obrisati privremene logove u `_local/qa` koji nisu izveštaji.
5. Faza 7: probna migracija od nule (snapshot → tapiz_app) + kompletna lista provera iz plana, QR opterećenje (`ops/vps/loadtest`, k6) nad lokalnim stackom, rollback dokument za produkcioni prelazak (bez izvršavanja).
6. ChatGPT review izveštaj za `1b59aaece..` (faze 1, 4, 5, 6).

## Provere pre push-a

```sh
npm run typecheck --workspace=apps/api && npm run lint --workspace=apps/api && npm run build --workspace=apps/api && npm test --workspace=apps/api
npm run build --workspace=@tapizlabs/sdk && npm test --workspace=@tapizlabs/sdk
npm run lint --workspace=apps/web && npm run typecheck --workspace=apps/web && npm test --workspace=apps/web
npm run audit:locales --workspace=apps/web && npm run audit:cycles --workspace=apps/web && npm run audit:dead --workspace=apps/web
npm run generate:contracts:ts:check
npm run check:android-unchanged -- --base 5d18e2098
```
