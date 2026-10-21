# CURRENT-PROGRESS — Tapiz LMS modernizacija (MySQL)

Stanje 2026-10-21, grana `dev`. Predaja za sledećeg agenta.

## Upit za sledećeg agenta

> Pročitaj ovaj fajl, `docs/modernization/README.md`, `docs/modernization/CUTOVER.md`, `apps/api/AGENTS.md` i `ops/local-mysql/README.md`. Proveri da `dev` prolazi „Provere pre push-a“, pa nastavi „Šta sledi“ redom.
> Produkcija radi na MySQL-u (`defaultdb`) od 21.10. Stari PostgreSQL je samo read-only zaštićena kopija. Šemu produkcije menjaj samo verzionisanim migracijama (`avnadmin`), uz odobrenje korisnika.
> Commit + push samo na `dev`. Bez force push-a i bez Co-Authored-By/AI potpisa. Android kod i generisani Android SDK se ne menjaju; SDK regeneriši sa `npm run generate:contracts:ts`.

## Urađeno

| Celina | Status |
|---|---|
| Analiza, bezbednost, izolovana lokalna infra (Docker MySQL/Valkey/MinIO/Storage) | gotovo |
| API na MySQL 8.4: 122 tabele, verzionisane migracije `0000`–`0006`, repozitorijumi, testovi, CI | gotovo |
| Selektivna kopija i provera (19 tabela, bodovne tabele i formule identične) | gotovo lokalno i na produkcionom MySQL-u |
| Uklonjeni resourceBooking i API lifecycle centar (javni changelog ostaje) | gotovo |
| Grupno odobravanje studenata, termin po danu (`heldOn`), status bafera prisustva | gotovo |
| Dokumenti u Storage/R2 (JSON objekat po verziji, pokazivač i verzija u MySQL-u, GC) | gotovo |
| Write-behind bez gubitaka (prisustvo i kvizovi u MySQL-u ~2 s posle upisa) | gotovo |
| Proba u produkcijskom obliku (Aiven free tier, Vercel emulator, čas i kolokvijum od 185 studenata) | gotovo |
| Automatsko zaključavanje: asistent bira 5 min – 8 h (`assistants.idle_lock_minutes`) | gotovo |
| Pinovane stranice i početna strana na nalogu (`user_personalization`, `GET/PATCH /personalization`) | gotovo |
| **21.10: produkcioni MySQL napunjen** (vidi dole), ugašeni proizvodi uklonjeni sa Aiven-a i Vercel-a | gotovo |

### Produkcioni MySQL (21.10)

- Server `mysql-adspisak-ad-sistem` je sada samo za LMS (76 konekcija). Baze ugašenih proizvoda i stare tabele u `defaultdb` izvezene su u `_local/backups/aiven-mysql-pre-lms-20261021/`, pa obrisane. `tapizmailbox` ostaje (mailbox servis).
- `defaultdb`: sve migracije + kopija iz read-only snimka produkcije (`productionLoad.ts --assign-students-to 1:1`). 19 tabela identično red po red, formule identične. Svi studenti su na univerzitetu 1 i fakultetu 1 (odluka korisnika, promenjeno 6 studenata). Izveštaj: `_local/reports/lms-mysql-production-load-20261021.json`.
- API lokalno nad tom bazom: health OK; GET smoke 369 poziva bez grešaka baze (5xx samo mailbox/Storage koji lokalno nisu podešeni).
- Vercel: obrisani tapiz-boards, specsgen, cloud-status, vault, whiteboard, sentinel, playground, tapizui. Ostali: `tapiz`, `tapiz-rest-api`, pdf, excel, mail, mailbox, storage. `TELEMETRY_*` (Sentinel) uklonjene sa API-ja i weba. Landing više ne linkuje ugašene proizvode.
- **Prebacivanje urađeno 21.10:** produkcioni API (`tapiz-api-prod.vercel.app`, web `tapizlms.vercel.app`) radi na MySQL-u kao `tapiz_app` (samo SELECT/INSERT/UPDATE/DELETE), keš namespace `tapiz:production` očišćen, obaveštenje o migraciji skinuto sa weba. PostgreSQL ostaje netaknut kao zaštićena kopija.

## Rizici i otvorene odluke

0. **Domen**: od 21.10. je javna adresa `https://tapizlms.vercel.app` (tapiz.site se više ne plaća). API je `https://tapiz-api-prod.vercel.app/api`. `CLIENT_URL` na API-ju počinje novim domenom (linkovi u mejlovima), `WEBAUTHN_RP_ID=tapizlms.vercel.app`; storage/pdf/excel CORS prihvataju novi domen. **Android aplikacije i dalje gađaju `https://api.tapiz.site/api/`** (`build.gradle.kts`) i prestaće da rade kad domen istekne; Android je zamrznut, pa promena čeka odluku.

1. **Obim kopije (odluka 21.10: ništa se više ne prenosi)**: prenete su samo 19 tabela. Prisustva, termini, kvizovi, forme, banka pitanja, špilovi i sesije iz PostgreSQL ere ostaju samo u staroj bazi; korisnici se prijavljuju ponovo.
2. **Aiven MySQL vremenske zone**: `CONVERT_TZ(..., 'Europe/Belgrade')` ne sme vraćati NULL; proveriti pre prelaska.
3. **Formule**: API i web evaluator se razlikuju u 157 rezultata (nezavisno od migracije); treba odluka, poeni se ne menjaju automatski.
4. **Valkey**: Aiven Valkey čuva samo RDB snimke; pad u ~2 s write-behind prozoru gubi tek prihvaćene skenove/predaje. Proveriti `noeviction` i `frequent_snapshots`.
5. **Retention**: `POST /retention/run` (12 meseci) zamenjuje stare pg_cron poslove sa strožim rokovima; prvi run posle prelaska kao `dryRun`.
6. **Tajne**: Gitleaks kandidati u istoriji (stari `.env`, Android `keystore.properties`); MySQL `avnadmin` lozinka je podeljena u chatu 21.10. Rotirati.
7. **Generator SDK-a** deduplikuje strukturno iste šeme i može preimenovati modele; posle regeneracije proveriti da nijedan postojeći model ne nestaje. Android generator trenutno briše `ResourceBookingApi` (pokretati samo TS generaciju).
8. **Stari web klijenti** posle deploy-a šalju izmenu dokumenta bez `baseContentVersion` i dobijaju 400 dok ne osveže stranicu.

## Šta sledi

1. Korisnik proverava produkciju: prijava po ulogama, jedan QR sken, čuvanje dokumenta.
2. Rotacija `avnadmin` lozinke (korisnik, kasnije).
3. Na Aiven-u uključiti `frequent_snapshots` za Valkey (AOF ne postoji; rizik 4).

## Lokalni rad

Komande: `README.md` („Local development“). `tapiz_local` = verifikovani snimak produkcije, `tapiz_app` = runtime baza (`npm run local:seed`). MySQL integracioni testovi: env u `_local/secrets/local/tapiz-runtime-test.env`, zatim u `apps/api`: `NODE_ENV=test TAPIZ_MYSQL_TEST=1 TAPIZ_TEST_VALKEY_URL=redis://127.0.0.1:16379 npx tsx --import ./tests/testLifecycle.ts --test tests/*.integration.test.ts tests/mysql*.test.ts` uz `DB_*` iz tog env-a.

## Provere pre push-a

```sh
npm run typecheck --workspace=apps/api && npm run lint --workspace=apps/api && npm run build --workspace=apps/api && npm test --workspace=apps/api
npm run build --workspace=@tapizlabs/sdk && npm test --workspace=@tapizlabs/sdk
npm run lint --workspace=apps/web && npm run typecheck --workspace=apps/web && npm test --workspace=apps/web
npm run audit:locales --workspace=apps/web && npm run audit:cycles --workspace=apps/web && npm run audit:dead --workspace=apps/web
npm run generate:contracts:ts:check
npm run check:android-unchanged -- --base 5d18e2098
```
