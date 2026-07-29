# Tapiz LMS — setup baze i servisa od nule

Uputstvo za podizanje kompletnog sistema (LMS API + baza + storage servis) na potpuno praznoj Postgres instanci — npr. nova dev instanca, novi lokalni Docker, ili nov Aiven/Neon projekat. Ne pretpostavlja da bilo šta već postoji.

## 1. Preduslovi

- Node.js 20+ i npm
- PostgreSQL instanca (Aiven/Neon/lokalni Docker) — prazna, samo `CREATE DATABASE` urađen
- Redis/Valkey instanca (može i lokalni Docker) — opciono, API radi i bez cache-a ali sporije
- (Opciono, samo ako uključuješ storage servis) druga Postgres instanca za `tapiz-services/storage` — **odvojena baza od LMS-a**, storage servis ima svoju šemu

## 2. LMS API — baza od nule

Sve u `tapiz-lms/apps/api/`.

### 2.1 Env fajl

```bash
cp .env.example .env
```

Popuni bar ove obavezne varijable pre prvog pokretanja:

| Varijabla | Šta staviti |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | konekcija ka praznoj Postgres bazi |
| `DB_SSL` | `true` ako je Aiven/Neon (skoro uvek), `false` za lokalni Docker bez TLS |
| `JWT_SECRET`, `JWT_REFRESH_SECRET` | dva različita nasumična stringa (npr. `openssl rand -base64 32`) |
| `SALT_ROUNDS` | `10` je razuman default |
| `PORT` | npr. `4000` |
| `CLIENT_URL` | URL frontenda, npr. `http://localhost:5173` |

Sve ostalo (`MAIL_SERVICE_URL`, `STORAGE_SERVICE_URL`, itd.) može ostati prazno dok se ti servisi ne povežu — API radi bez njih, samo te funkcionalnosti (email, file upload) neće raditi dok se ne popune.

### 2.2 Kreiranje šeme — SQL fajlovi u `sql/`, tim redosledom

```bash
# Iz apps/api/, koristeći bilo koji Postgres klijent (psql, ili Node skripta kao ispod)
# Redosled je OBAVEZAN — svaki fajl zavisi od prethodnog:

psql "$CONNSTRING" -f sql/01_create.sql       # sve tabele + kolone (uključuje BYOS kolone već ugrađene)
psql "$CONNSTRING" -f sql/02_indexes.sql      # svi indeksi
psql "$CONNSTRING" -f sql/03_pg_cron.sql      # cleanup cron poslovi (zahteva pg_cron ekstenziju na Aiven — Services → Extensions → pg_cron)
```

Jednokratne migracije (`04`–`06`: session-type typo fix, BYOS kolone, exam/team/syllabus tabele) su primenjene na prod i dev i obrisane — `01_create.sql` je jedini izvor šeme za svežu bazu.

Ako nemaš `psql` instaliran (Windows bez Postgres client tools), koristi Node umesto toga — repo već ima `pg` kao zavisnost:

```js
// run-sql.mjs — pokreni sa: node run-sql.mjs sql/01_create.sql
import 'dotenv/config';
import { Pool } from 'pg';
import { readFileSync } from 'node:fs';

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT ?? 5432),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

const file = process.argv[2];
await pool.query(readFileSync(file, 'utf8'));
console.log(`Applied ${file}`);
await pool.end();
```

Pokreni redom za `01`, `02`, `03`, `04` (preskoči `05`).

> `03_pg_cron.sql` zahteva `pg_cron` ekstenziju uključenu na Aiven-u pre pokretanja (Aiven konzola → Services → tvoj Postgres servis → Extensions → uključi `pg_cron`). Ako koristiš lokalni Docker Postgres bez `pg_cron`, preskoči ovaj fajl — cleanup cron poslovi nisu neophodni za razvoj, samo za produkciju.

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
prisustvo, evidenciju bodova — pokreni i:

```bash
npm run seed:demo
```

Kreira kompletan lanac: univerzitet → fakultet → katedra → studijski program → 2 nastavnika,
1 upravnik fakulteta, 24 studenta, 2 predmeta sa upisanim studentima, 5 termina po predmetu
(4 zatvorena sa prisustvom + 1 aktivan za testiranje QR skeniranja) i evidenciju bodova sa
popunjenim kolonama osim završnog ispita.

Svi demo nalozi imaju istu lozinku, koja se ispisuje na kraju seed-a. Nalozi su oblika
`student01@demo.tapiz.local`, `nastavnik@demo.tapiz.local`, `uprava@demo.tapiz.local`.

Skripta je idempotentna — ponovno pokretanje ne duplira ništa. Za brisanje demo podataka:

```bash
npm run seed:demo:reset
```

> Skripta odbija da se pokrene ako baza nije lokalna ili eksplicitno dev/staging, i ako je
> `NODE_ENV=production`. Piše naloge sa poznatom lozinkom i briše redove pri `--reset`, pa
> nikada ne sme da dodirne produkciju.

### 2.5 Smoke test (opciono)

Kada API radi i demo podaci su useljeni, možeš da provučeš tri kritična toka — prijava,
skeniranje QR koda i upis ocene — kroz pravi HTTP:

```bash
npm run test:e2e
```

Zahteva pokrenut server i `seed:demo`. Namerno nije deo `npm test`, koji mora da radi bez
servera i baze. Ako API sluša na drugom portu, prosledi `E2E_BASE_URL`.

### 2.6 Pokretanje

```bash
npm install   # ako već nije
npm run dev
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
