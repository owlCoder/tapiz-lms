# CURRENT-PROGRESS — Tapiz LMS modernizacija (MySQL)

Stanje na dan 2026-10-21, grana `dev`. **`main` se ne dira** dok ne prođu sve faze i korisnikove provere (eksplicitan zahtev 21.10). Ovaj fajl je predaja za sledećeg agenta.

## Upit za sledećeg agenta

> Pročitaj ceo ovaj fajl, zatim `docs/modernization/README.md`, `apps/api/CLAUDE.md` (MySQL pravila) i `ops/local-mysql/README.md`.
> Proveri da li `dev` prolazi provere iz odeljka „Provere pre push-a“. Proveri ono što je urađeno, ispravi i optimizuj gde treba, pa nastavi otvorene stavke redom iz odeljka „Šta sledi“.
> Produkcioni Aiven PostgreSQL je **isključivo read-only izvor** za lokalni test migracije; ne povezuj se na njega osim ako korisnik eksplicitno traži svež snimak (`selectiveCopy.ts`). API više ne radi sa PostgreSQL-om i ne sme se optimizovati za njega.
> Radi na `dev`, commit + push SAMO na `dev` posle svake celine. Nikakav push na `main` dok korisnik ne potvrdi da su sve faze i njegove provere prošle. Bez force push-a, bez Co-Authored-By/AI potpisa u commitovima. Android kod i generisani Android SDK se ne menjaju (`npm run check:android-unchanged -- --base 5d18e2098`); SDK regeneriši samo sa `npm run generate:contracts:ts`.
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
| 3 Dokumenti u Storage/R2 (sadržaj kao JSON objekat po verziji, pokazivač + `content_version` u MySQL-u, uslovni upis lease+verzija, obavezan `baseContentVersion`, GC napuštenih objekata preko celog `lms` korena) | gotovo, E2E lokalno sa pravim Storage-om + MinIO | (21.10, vidi `git log`) |
| Write-behind bez gubitaka (prisustvo i predaje kvizova u bazi ~2 s posle upisa kroz `waitUntil`; predaje kvizova bez TTL-a; izolacija loših zapisa) | gotovo | (21.10) |
| QA ispravke: izmena studenata/asistenata (id + generisane kolone u SET), CI drift samo TS + Android guard, retention cron 401 (`CRON_SECRET_PROD`), `plan_definitions` u selektivnoj kopiji | gotovo | (21.10) |
| Pogrešna imena kolona u ručnom SQL-u (retention, content library, data quality, API usage); MySQL test pokreće retention i API usage | gotovo | (21.10) |
| Produkcioni Storage: obrisano globalno pravilo 365 dana, dozvoljeni `json`/`webp` (uz odobrenje, jedna proverena transakcija) | gotovo | (21.10) |
| Smanjenje testova: jedan generički test 401/403 za sve bearer rute umesto 168 kopija, uklonjeno 43 testa koji ponavljaju manifest i meta-test „svaka ruta ima test" (1.694 → 1.484) | gotovo | (21.10) |
| Dokumentacija: `CLAUDE.md` → `AGENTS.md` (osim zamrznutog Android-a), mape, VALKEY-CONFIG, plan prelaska `docs/modernization/CUTOVER.md` | gotovo | (21.10) |
| CI zelen na GitHub-u (ručni run, CI je inače samo za PR): web testovi bez lokalnog `.env`, `src/Presentation` → `src/presentation` (Linux), JWT u MySQL test kontekstu, trka testova nad zajedničkom bazom, build i budžeti nad pravom aplikacijom (`app.html` → `dist-app`) dok je `index.html` obaveštenje | gotovo | (21.10) |
| Proba u produkcijskom obliku (21.10): `compose.aiven-free.yaml` (Aiven free tier: 1 CPU, 1 GB, buffer pool 32 MB, 76 konekcija, ANSI `sql_mode`, `sql_require_primary_key`, TLS; Valkey 298 MB bez AOF-a, timeout 300 s), Vercel emulator (Fluid, zamrzavanje, `waitUntil`, 60 s, relay sa latencijom), scenariji čas/kolokvijum; ispravljen PK `question_tag_assignments` (bez njega `db:migrate` pada na Aiven-u) | gotovo | (21.10) |
| 7 Celokupna proba i plan prelaska | delimično (lokalni smoke, integracioni testovi) | — |

Migracije (`apps/api/drizzle`): `0000_mysql_baseline`, `0001_remove_retired_modules`, `0002_student_approver`, `0003_session_occurrence` (backfill `heldOn` po Europe/Belgrade sa UTC rezervom), `0004_document_content_pointer` (samo dodate kolone + indeks).

Storage (`tapiz-services`, `dev` = `main`): uklonjen podrazumevani globalni `expire_after_days: 365` (seed-ovi ga sada brišu ako postoji), WebP potpis + JSON kao tekst, globalna lista dozvoljenih tipova dobija `webp`/`json`, v2 list podržava `descendants=true`.

Verifikovano na poslednjem `dev` (21.10): API typecheck/lint/build, 1.484 testa (0 pada, 10 preskočenih bez MySQL/Valkey env-a), MySQL+Valkey integracioni 18/18, lokalni QR nalet 184 istovremena skena (sve 200, p95 70 ms, sve u MySQL-u za 2,1 s, najviše 2 API konekcije) i mala grupa od 7 (2,0 s), GET smoke 364 poziva bez 5xx osim servisa koji lokalno nisu pokrenuti (mailbox, Storage usage), web lint/typecheck/locale/cycles/dead + 252 testa, SDK 16, TS contracts drift, Android nepromenjen. Lokalno uživo sa pravim Storage servisom: kreiranje/izmena/konflikt 409/čitanje/kopija/izvoz/brisanje dokumenta, GC nalazi i briše objekat dokumenta nestalog kaskadom. Selektivna kopija ponovljena 21.10 sa `plan_definitions` (19 tabela, sve identično, formule identične; izveštaj `_local/qa/tapiz-selective-copy-20261021-1.json`).

### Proba u produkcijskom obliku (21.10)

Uputstvo: `ops/local-mysql/README.md` („Production-shaped profile“). Vercel podešavanja pročitana preko API-ja: Fluid compute, fra1, 2 GB, Node 24. Aiven vrednosti pročitane samo čitanjem (`SHOW GLOBAL VARIABLES`, Valkey `INFO`).

| Provera | Rezultat |
|---|---|
| GET smoke, 364 poziva po ulogama, ANSI `sql_mode` | bez novih 5xx (samo mailbox/Storage usage koji lokalno ne rade) |
| Migracije 0000–0004 na praznoj bazi sa Aiven podešavanjima | padale na `question_tag_assignments` (bez PK) → ispravljeno kompozitnim PK; 121 tabela; integracioni 18/18 |
| `local:seed` pod Aiven podešavanjima | 19 tabela i formule identične (guard sada prihvata `STRICT_ALL_TABLES`) |
| Čas, 185 studenata, Fluid (30 po instanci) | sve 200; sken p95 69–161 ms; sve u MySQL-u za 2,2–2,5 s; najviše 6 MySQL konekcija; nijedna zamrznuta instanca ne drži konekciju |
| Isto, hladni start desetina instanci | uspešno, ali p95 do 3–7 s: učitavanje aplikacije na prvom zahtevu (~1,2 s) pomnoženo zagušenjem CPU-a na jednom Mac-u (na Vercel-u svaka instanca ima svoj vCPU) |
| Klasični režim (1 zahtev po instanci, 70 instanci) | MySQL dostiže 77 niti > `max_connections=76`: 10× 500 „Too many connections“; skenovi svi 200 |
| Instance zamrznute 330 s (> Valkey timeout 300 s) | bez grešaka, ioredis se sam povezuje |
| Kolokvijum, 185 studenata, svi predaju istovremeno | sve 200, predaja p95 124 ms, sve u MySQL-u za 2,4 s; start kviza p95 ~2 s |
| Pad Valkey-ja (SIGKILL) u ~2 s posle naleta | **svih 60 prihvaćenih skenova izgubljeno** (Aiven Valkey nema AOF); posle pada sistem radi |

## Lokalni rad (bez produkcije)

Iz `tapiz-lms`:
```sh
node ops/local-mysql/init-env.mjs            # jednom; .env za Docker (gitignored)
node ops/local-mysql/init-api-env.mjs        # jednom; ops/local-mysql/api.env sa novim tajnama
docker compose --env-file ops/local-mysql/.env -f ops/local-mysql/compose.yaml up -d
npm run local:seed --workspace=apps/api      # tapiz_app iz verifikovanog lokalnog snimka tapiz_local (offline, --reset)
node ops/local-mysql/init-storage-env.mjs    # jednom; lokalni Storage (vidi ops/local-mysql/README.md „Local Tapiz Storage")
npm run dev:local --workspace=apps/api       # API na :3001 nad tapiz_app (dotenv čita samo api.env)
npm run dev:local --workspace=apps/web       # web na :5173 (prava aplikacija; index.html je i dalje obaveštenje za produkciju)
npm run local:smoke --workspace=apps/api     # GET smoke svih ruta po ulogama, samo statusi
```
- `tapiz_local` = verifikovani snimak iz produkcije (rehearsal DDL, marker `verified`). Osvežava se SAMO eksplicitno: `npx tsx apps/api/scripts/modernization/selectiveCopy.ts --source-env <privatni env> --allow-privileged-readonly --report <novi fajl>` posle guarded reset-a (`resetLocalMysql.ts`).
- `tapiz_app` = runtime šema iz migracija + kopija iz `tapiz_local`; `npm run local:seed` ga pravi iznova.
- MySQL integracioni testovi: baza `tapiz_runtime_test` (env u `_local/secrets/local/tapiz-runtime-test.env`), reset šeme: `npx tsx --env-file=<taj env> scripts/modernization/resetRuntimeTestDb.ts` (u `apps/api`), zatim `NODE_ENV=test TAPIZ_MYSQL_TEST=1 TAPIZ_TEST_VALKEY_URL=redis://127.0.0.1:16379 npx tsx --import ./tests/testLifecycle.ts --test tests/*.integration.test.ts tests/mysql*.test.ts` (u `apps/api`, uz `DB_*` iz tog env-a).
- Worktree napomena: u git worktree-u `apps/web/node_modules` mora biti direktorijum simlinkova sa `@tapizlabs/sdk` i `@tapizlabs/ui` na pakete tog worktree-ja, inače web vidi SDK iz glavnog checkout-a.

## Rizici i otvorene odluke (za korisnika)

1. **Produkcioni Storage** — obe izmene urađene 21.10 (bez globalnog isteka; `json`/`webp` dozvoljeni). Lokalni Storage koristi iste seed-ove.
2. **Aiven MySQL vremenske zone**: heatmap i backfill `heldOn` koriste `CONVERT_TZ(..., 'Europe/Belgrade')`. Lokalno rade; na Aiven-u proveriti da su tz tabele učitane (`SELECT CONVERT_TZ(NOW(),'+00:00','Europe/Belgrade')` ne sme biti NULL).
3. **Formule**: API i web evaluator se već razlikuju u 157 izračunatih rezultata (nezavisno od migracije). Treba odluka o semantici; ne menjati poene automatski.
4. **8 produkcionih timetable tabela** van Drizzle šeme i 83 tabele bez odluke o istoriji — ne prenositi/brisati bez odluke. Ponavljajuće pravilo rasporeda nije modelovano (timetable modul je ranije povučen); trenutni model: `sessions` red = održani termin (`heldOn`).
5. **Retention nije radio najmanje 3 nedelje**: workflow je dobijao 401 (pogrešna tajna, ispravljeno), a i sam job je padao na pogrešnim imenima kolona (ispravljeno, pokriveno MySQL testom). Prvi run posle prelaska pokrenuti kao `workflow_dispatch` sa `dryRun`.
6. **pg_cron poslovi uklonjeni** (brisali su notifikacije posle 30 dana, audit/activity posle 90, stare pokušaje kvizova, sheet_versions). Kanonsko čišćenje je `POST /retention/run` (12 meseci). Odluka: da li vratiti strože rokove u RetentionService.
7. **Automatsko odobravanje** nije prošireno: nema verifikacije email adrese, pa pravilo po domenu ne bi bilo bezbedno. Postojeće: osoblje/uvoz odobravaju automatski, samoregistracija čeka.
8. **Tajne**: Gitleaks našao 77 kandidata u istoriji (stari `.env`, `.env.prod`, Android keystore.properties); jedan dijagnostički ispis je delimično otkrio tajni fajl — rotirati pogođeni kredencijal. Istorija nije prepisivana.
9. **Generator SDK-a** deduplikuje strukturno iste inline šeme (npr. telo zahteva sa istim `studentIds`) i preimenuje modele drugih ruta — pri novim ugovorima proveriti `git status packages/sdk/typescript/src/generated` da nijedan postojeći model ne nestaje.
10. Android generisani SDK i dalje sadrži `ResourceBookingApi` (bez poziva u aplikacijama); ugovori za sesije nisu proširili polje `heldOn`.
11. **Valkey write-behind**: prisustvo i predaje kvizova sada idu u MySQL ~2 s posle upisa (`writeBehindFlush.ts`, Vercel `waitUntil`); GitHub cron je samo rezerva (20.10 je od 13 zakazanih satnih runova izvršio 3). Preostali rizik: Aiven Valkey čuva podatke RDB snapshot-ovima (bez AOF), pa restart Valkey-ja u tih par sekundi može izgubiti tek prihvaćene upise. Proveriti na Aiven-u `maxmemory_policy=noeviction` i `frequent_snapshots` (`apps/api/ops/vps/VALKEY-CONFIG.md`).
12. **Prelazak: konfiguracione tabele.** Bez `plan_definitions` svaka ruta sa proverom plana vraća 403 (dokumenti su npr. samo u planu `institution`); sada je u kopiji. Ostale „review" tabele (83) proveriti na isti način pre završnog prenosa.
13. **Stari web klijenti** posle deploy-a šalju izmenu sadržaja bez `baseContentVersion` i dobijaju 400 dok ne osveže stranicu (editor ostaje u stanju „nesačuvano").
14. **Pad Valkey-ja u write-behind prozoru** (izmereno 21.10): skenovi i predaje prihvaćeni u ~2 s pre pada nestaju (Aiven Valkey čuva samo RDB). Verovatnoća je mala (prozor 2 s, jedan čvor); predlog: Aiven maintenance prozor van nastave, asistent u prikazu bafera vidi da skenovi nedostaju i studenti mogu ponovo da skeniraju. Alternativa (write-through za skenove) je odluka.
15. **`max_connections=76`**: odluka 21.10: Aiven MySQL server postaje samo za LMS (boards, whiteboard, specs, cloud-status, sentinel i vault se gase), pa je svih 76 konekcija za LMS. U Fluid režimu LMS pod naletom koristi ≤ 10; tek ako Vercel podigne ~70 instanci istovremeno limit se dostiže (izmereno u klasičnom režimu). Opcija ako se ikad pokaže: kratak retry na `ER_CON_COUNT_ERROR`.
16. **Lokalni reseed i Valkey**: seed ponovo koristi iste ID-jeve, pa su stari dedup/pending ključevi iz Valkey-ja „lepili“ stare skenove na nove sesije. `local:seed` sada briše lokalni prefiks keša. Na produkciji se ID-jevi ne ponavljaju; CUTOVER korak 3 ionako briše keš namespace.

## Šta sledi (redosled)

1. Alat za prelazak: produkcioni režim kopije (`selectiveCopy.ts`/`seedLocalApp.ts` sada pišu samo u lokalni kontejner) sa istim markerima identiteta, proverom prazne baze, TLS-om i izveštajem poređenja. Plan: `docs/modernization/CUTOVER.md`.
2. Odluke o 83 „review" tabele i 8 produkcionih timetable tabela (šta je potrebno u runtime-u, kao `plan_definitions`).
3. Proba od nule po CUTOVER.md (reset → kopija → seed → smoke → QR nalet), zatim stvarni prelazak uz odobrenje.
4. Dalje smanjenje testova po potrebi: najveći preostali su domenski contract testovi (attendance 1.1k, subject 0.9k linija); spajati samo gde ponavljaju isti tok.
5. ChatGPT review izveštaj za `1b59aaece..` (faze 1, 3, 4, 5, 6, write-behind, QA ispravke).

## Provere pre push-a

```sh
npm run typecheck --workspace=apps/api && npm run lint --workspace=apps/api && npm run build --workspace=apps/api && npm test --workspace=apps/api
npm run build --workspace=@tapizlabs/sdk && npm test --workspace=@tapizlabs/sdk
npm run lint --workspace=apps/web && npm run typecheck --workspace=apps/web && npm test --workspace=apps/web
npm run audit:locales --workspace=apps/web && npm run audit:cycles --workspace=apps/web && npm run audit:dead --workspace=apps/web
npm run generate:contracts:ts:check
npm run check:android-unchanged -- --base 5d18e2098
```
