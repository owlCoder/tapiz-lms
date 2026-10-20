# Tapiz LMS — setup baze i servisa od nule

Uputstvo za podizanje kompletnog sistema (LMS API + baza + storage servis) na potpuno praznoj MySQL 8.4 bazi — npr. nova dev instanca, lokalni Docker (`ops/local-mysql`) ili nov Aiven MySQL servis. Ne pretpostavlja da bilo šta već postoji.

## 1. Preduslovi

- Node.js 20+ i npm
- MySQL 8.4 instanca (Aiven/lokalni Docker) — prazna baza, samo `CREATE DATABASE` urađen sa `utf8mb4` / `utf8mb4_0900_bin` (razlikuje velika/mala slova i akcente, kao nekadašnji PostgreSQL)
- Redis/Valkey instanca (može i lokalni Docker) — opciono, API radi i bez cache-a ali sporije
- (Opciono, samo ako uključuješ storage servis) druga (PostgreSQL) baza za `tapiz-services/storage` — **odvojena baza od LMS-a**, storage servis ima svoju šemu

## 2. LMS API — baza od nule

Sve u `tapiz-lms/apps/api/`.

### 2.0 Lokalni razvoj (najbrži put)

Za lokalni razvoj ne treba ručno podešavanje: `ops/local-mysql` (u korenu `tapiz-lms`) podiže MySQL 8.4, Valkey i MinIO u Dockeru, vidi `ops/local-mysql/README.md`. Zatim `npm run dev:local` u `apps/api` i `apps/web` pokreće API i web sa lokalnim env fajlovima. Env fajl za taj put priprema README u `ops/local-mysql` (preskoči 2.1); šemu i dalje primenjuješ migracijama (2.2), a zatim nastavi od 2.3.

### 2.1 Env fajl

```bash
cp .env.example .env
```

Popuni bar ove obavezne varijable pre prvog pokretanja:

| Varijabla | Šta staviti |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | konekcija ka praznoj MySQL bazi |
| `DB_SSL`, `DB_SSL_CA` | za svaki ne-lokalni host (Aiven) obavezno `DB_SSL=true` i `DB_SSL_CA` (PEM CA sertifikat servisa; novi redovi mogu biti `\n`); bez toga API ne startuje. Za `localhost` / lokalni Docker TLS nije potreban |
| `JWT_SECRET`, `JWT_REFRESH_SECRET` | dva različita nasumična stringa (npr. `openssl rand -base64 32`) |
| `SALT_ROUNDS` | `10` je razuman default |
| `PORT` | npr. `4000` |
| `CLIENT_URL` | URL frontenda, npr. `http://localhost:5173` |

Sve ostalo (`MAIL_SERVICE_URL`, `STORAGE_SERVICE_URL`, itd.) može ostati prazno dok se ti servisi ne povežu — API radi bez njih, samo te funkcionalnosti (email, file upload) neće raditi dok se ne popune.

### 2.2 Kreiranje šeme — verzionisane migracije

```bash
npm run db:migrate   # drizzle-kit migrate — primenjuje SQL iz apps/api/drizzle, redom, i beleži ih u __drizzle_migrations
```

Šema se na deljenu bazu uvek primenjuje migracijama (izvor istine su `src/Infrastructure/db/schema/*.ts`; nove migracije: `npm run db:generate -- --name <izmena>` i pregled generisanog SQL-a pre commit-a). `drizzle.config.ts` čita `DB_HOST`/`DB_PORT`/`DB_USER`/`DB_PASSWORD`/`DB_NAME`/`DB_SSL`/`DB_SSL_CA` iz `.env` (isti fajl iz koraka 2.1).

`npm run db:push` je odbijen osim ako je `DRIZZLE_PUSH=true` **i** meta je lokalni stack; nikad ga ne koristi nad deljenom bazom. Nema `pg_cron` koraka: čišćenje podataka radi `POST /retention/run` (vidi `RETENTION.md`). Primena migracija na produkcionu bazu je zaseban, odobren korak.

### 2.3 Seed super admin naloga

Popuni u `.env`:
```
SUPER_ADMIN_EMAIL=tvoj-email@example.com
SUPER_ADMIN_PASSWORD=nekaJakaLozinka123!
SUPER_ADMIN_FIRST_NAME=Ime
SUPER_ADMIN_LAST_NAME=Prezime
```

```bash
npm run seed:admin
```

Ovo kreira prvi `super_admin` nalog — bez njega nema ko da kreira univerzitete/fakultete/licence kroz admin panel.

### 2.4 Demo podaci (opciono, ali preporučeno za razvoj)

`seed:admin` pravi samo super admin nalog. Da bi imao na čemu da radiš — predmete, studente,
prisustvo, evidenciju bodova — učitaj sintetičke demo podatke u lokalnu/dev MySQL bazu:

```bash
npm run seed:demo          # idempotentno; npm run seed:demo:reset uklanja samo demo redove
```

`seed:demo` odbija da radi nad bazom koja nije prepoznata kao lokalna ili dev. Pravi, migrirani
podaci se učitavaju odvojeno, iz root-a repozitorijuma:

```bash
npx tsx apps/api/scripts/modernization/seedLocalApp.ts --reset
```

`--reset` ponovo gradi lokalnu bazu `tapiz_app` od nule. Smoke test (2.5) koristi demo podatke iz
`seed:demo`, ne migriranu bazu `tapiz_app`.

### 2.5 Smoke test (opciono)

Kada API radi i demo podaci su useljeni, možeš da provučeš tri kritična toka — prijava,
skeniranje QR koda i upis ocene — kroz pravi HTTP:

```bash
npm run test:e2e
```

Zahteva pokrenut server i učitane demo podatke (`npm run seed:demo`, vidi 2.4). Namerno nije deo `npm test`, koji mora da radi bez
servera i baze. Ako API sluša na drugom portu, prosledi `E2E_BASE_URL`.

### 2.6 Pokretanje

```bash
npm install   # ako već nije
npm run dev        # ili: npm run dev:local (lokalni MySQL iz ops/local-mysql)
```

API treba da startuje na `PORT` iz `.env` bez grešaka o konekciji na bazu. Prijavi se kao super admin, kreiraj bar jedan univerzitet + fakultet kroz admin panel da imaš gde da testiraš ostatak sistema (licenca, predmeti, itd.).

## 3. Storage servis od nule (opciono — samo ako ti treba file upload)

Sve u `tapiz-services/storage/`. **Ovo je potpuno odvojena baza od LMS-a.**

### 3.1 Env fajl

```bash
cp .env.example .env
```

Za lokalni razvoj najlakše je Docker Compose (već postoji `docker-compose.yml` u `tapiz-services/` sa lokalnim Postgres + Redis + MinIO) — tada `DATABASE_URL`/`REDIS_URL`/`MINIO_LOCAL_*` default vrednosti iz `.env.example` rade bez izmene.

Za pravu (Neon/Aiven) bazu, popuni `DATABASE_URL` sa tvojom konekcijom.

**Obavezno popuni i:**
- `STORAGE_LMS_JWT_SECRET` — mora biti **identičan** LMS-ovom `JWT_SECRET` iz koraka 2.1 (deljeni HS256 secret, ne JWKS)
- `STORAGE_SERVICE_SECRET` — proizvoljan nasumičan string, mora se poklapati sa `STORAGE_SERVICE_SECRET` u LMS `.env`
- `INTERNAL_HMAC_SECRET`, `CRON_SECRET` — nasumični stringovi
- **`PROVIDER_CREDENTIALS_ENCRYPTION_KEY`** — 32 bajta base64 (npr. `openssl rand -base64 32`), obavezan tek kad se prvi put koristi BYOS (opt-in bring-your-own-storage) — bez njega BYOS enable poziv puca, ali sve ostalo u storage servisu radi normalno bez ove varijable

### 3.2 Kreiranje šeme

```bash
npm run db:push   # drizzle-kit push — čita src/db/schema.ts, kreira sve tabele odjednom
```

Za razliku od LMS-a (ručni numerisani SQL fajlovi), storage servis koristi Drizzle Kit `push` — jedna komanda kreira kompletnu šemu (uključujući `provider_scope_bindings` i BYOS kolone iz ovog zadatka, pošto su već deo `src/db/schema.ts`).

### 3.3 Seed podatke (bar jedan default provider)

```bash
node scripts/seed-local.mjs   # lokalni MinIO provider + osnovne quota/policy vrednosti
```

Bez ovoga nema nijednog `storage_providers` reda sa `is_default = true`, i svaki upload će pući sa "No default storage provider configured".

### 3.4 Pokretanje

```bash
npm install
npm run dev
```

### 3.5 Poveži LMS sa storage servisom

U LMS `.env` (`apps/api/.env`), popuni:
```
STORAGE_SERVICE_URL=http://localhost:3005   # ili gde god storage servis sluša
STORAGE_SERVICE_SECRET=<isti string kao STORAGE_SERVICE_SECRET u storage/.env>
```

## 4. Redosled provere da je sve povezano

1. LMS API startuje bez grešaka, `GET /api/health` vraća 200.
2. Prijava kao super admin radi.
3. Kreiranje univerziteta/fakulteta kroz admin panel upisuje redove (proveri `SELECT * FROM universities` — treba da postoji i da ima `byos_storage_enabled = false` po defaultu).
4. (Ako je storage servis podignut) Upload materijala/dokumenta sa nekog predmeta uspeva — ovo potvrđuje LMS↔storage vezu.
5. (Opciono, samo za BYOS testiranje) Idi u Settings → Account kao faculty_manager na `institution` planu — treba da se pojavi nova "Skladište" kartica sa opcijom da poveže sopstveni bucket.

## 5. Ono što OVO uputstvo ne pokriva

- Mail servis (`tapiz-services/mail`), Mailbox servis, PDF/Excel servisi — svaki ima sopstveni `.env.example` i `CLAUDE.md`, poveži ih po istom principu (URL + shared secret) tek kad ti zaista zatrebaju.
- OAuth/SSO za druge Tapiz proizvode (Boards, Whiteboard) — `OAUTH_CLIENTS` u LMS `.env`, van obima ovog dokumenta.
- Produkcijski deploy (Vercel env vars, domain setup) — ovo uputstvo je za razvoj/testiranje od nule, ne za prvi produkcijski deploy.
