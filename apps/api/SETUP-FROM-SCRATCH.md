# Tapiz LMS — setup baze i servisa od nule

Uputstvo za podizanje kompletnog sistema (LMS API + baza + skladište fajlova) na potpuno praznoj MySQL 8.4 bazi — npr. nova dev instanca, lokalni Docker (`ops/local-mysql`) ili nov Aiven MySQL servis. Ne pretpostavlja da bilo šta već postoji.

## 1. Preduslovi

- Node.js 20+ i npm
- MySQL 8.4 instanca (Aiven/lokalni Docker) — prazna baza, samo `CREATE DATABASE` urađen sa `utf8mb4` / `utf8mb4_0900_bin` (razlikuje velika/mala slova i akcente, kao nekadašnji PostgreSQL)
- Redis/Valkey instanca (može i lokalni Docker) — opciono, API radi i bez cache-a ali sporije
- (Opciono, samo ako ti treba upload fajlova) S3-kompatibilan bucket — Cloudflare R2 ili lokalni MinIO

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

Sve ostalo (`MAIL_SERVICE_URL`, `STORAGE_S3_*`, itd.) može ostati prazno dok se ti servisi ne povežu — API radi bez njih, samo te funkcionalnosti (email, file upload) neće raditi dok se ne popune.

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

`seed:demo` odbija da radi nad bazom koja nije prepoznata kao lokalna ili dev. Smoke test (2.5)
koristi te demo podatke.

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

## 3. Skladište fajlova (opciono — samo ako ti treba file upload)

Fajlove čuva sam API: sadržaj ide u jedan S3-kompatibilan bucket, a podaci o fajlovima u LMS bazu (tabele `storage_*`, pravi ih migracija iz koraka 2.2). Nema posebnog servisa ni druge baze.

U `apps/api/.env`:
```
FILE_STORAGE_ENABLED=true                    # bez ovoga je rad sa fajlovima isključen (503)
STORAGE_S3_ENDPOINT=http://127.0.0.1:19000   # R2: https://<account id>.r2.cloudflarestorage.com
STORAGE_S3_BUCKET=tapiz-local
STORAGE_S3_REGION=us-east-1                  # R2: auto
STORAGE_S3_ACCESS_KEY_ID=<ključ>
STORAGE_S3_SECRET_ACCESS_KEY=<tajni ključ>
```

Bucket mora već da postoji (`ops/local-mysql` ga pravi sam). Ako web direktno sa bucket-a čita slike, bucket mora da dozvoli `GET` i `HEAD` sa adrese weba (CORS). Ograničenja (10 GB, 1M klasa A, 10M klasa B operacija mesečno, na 90%), kvote i dozvoljeni tipovi fajlova podešavaju se u admin panelu.

## 4. Redosled provere da je sve povezano

1. LMS API startuje bez grešaka, `GET /api/health` vraća 200.
2. Prijava kao super admin radi.
3. Kreiranje univerziteta/fakulteta kroz admin panel upisuje redove (proveri `SELECT * FROM universities`).
4. (Ako je skladište uključeno) Upload materijala/dokumenta sa nekog predmeta uspeva — ovo potvrđuje vezu sa bucket-om.

## 5. Ono što OVO uputstvo ne pokriva

- Mail servis (`services/mail`), PDF/Excel servisi — svaki ima sopstveni `.env.example` i `CLAUDE.md`, poveži ih po istom principu (URL + shared secret) tek kad ti zaista zatrebaju.
- Produkcijski deploy (Vercel env vars, domain setup) — ovo uputstvo je za razvoj/testiranje od nule, ne za prvi produkcijski deploy.
