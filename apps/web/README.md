# Evidencija Prisustva — UNS

Klijent-server aplikacija za evidenciju prisustva studenata putem QR kodova.

## Tehnologije

**Server:** Node.js, Express, TypeScript, TypeORM, PostgreSQL (Aiven)  
**Klijent:** React 18, TypeScript, Vite, Tailwind CSS, Chart.js, html5-qrcode

---

## Brzi start

### 1. Server

```bash
cd server
npm install
cp .env.example .env
# Popunite .env sa vašim Aiven PostgreSQL podacima
npm run dev
```

#### Obavezne `.env` promenljive:

| Promenljiva | Opis |
|---|---|
| `DB_HOST` | Aiven PostgreSQL host |
| `DB_PORT` | Port (obično 5432) |
| `DB_USER` | Korisnik baze (obično `avnadmin`) |
| `DB_PASSWORD` | Lozinka |
| `DB_NAME` | Ime baze (obično `defaultdb`) |
| `DB_SSL` | `true` (obavezno za Aiven) |
| `JWT_SECRET` | Jaka tajna za JWT potpisivanje |
| `ASSISTANT_EMAIL` | Email asistenta (npr. `asistent@uns.ac.rs`) |
| `ASSISTANT_PASSWORD` | Lozinka asistenta (čuva se samo u `.env`) |

> Baza se automatski kreira (TypeORM `synchronize: true`) pri prvom pokretanju.

### 2. Klijent

```bash
cd client
npm install
cp .env.example .env
# Ako pokrećete klijent i server na istoj mašini, proxy u vite.config.ts
# već prosleđuje /api zahteve na localhost:3001
npm run dev
```

---

## Uloge

### Student
- Registracija na `/register` (email mora biti `@uns.ac.rs`)
- Pregled prisustva i statistika na `/dashboard`
- Skeniranje QR koda na `/dashboard/scan`

### Asistent
- **Ne registruje se** — kredencijali se postavljaju u `.env` fajlu (`ASSISTANT_EMAIL` / `ASSISTANT_PASSWORD`)
- Prijava na `/login` sa asistentskim kredencijalima
- Pregled registrovanih studenata, termina, prisustva i statistika
- Generisanje QR koda (važi **5 minuta**, sa odbrojavanjem)

---

## API Endpointi

| Metod | Ruta | Uloga | Opis |
|---|---|---|---|
| POST | `/api/auth/register` | — | Registracija studenta |
| POST | `/api/auth/login` | — | Prijava (student/asistent) |
| GET | `/api/students` | asistent | Lista svih studenata |
| GET | `/api/students/me` | student | Profil studenta |
| POST | `/api/sessions/generate` | asistent | Generiše QR za termin |
| GET | `/api/sessions` | asistent | Lista svih termina |
| POST | `/api/attendance/scan` | student | Evidentira prisustvo |
| GET | `/api/attendance/my` | student | Moja prisustva |
| GET | `/api/attendance/all` | asistent | Sva prisustva |
| GET | `/api/attendance/stats` | asistent | Statistike |

---

## QR kod mehanizam

1. Asistent unosi broj termina i klikne "Generiši QR kod"
2. Server kreira UUID token i čuva ga u bazi sa vremenom isteka (+5 min)
3. Token se enkoduje u QR sliku (JSON payload: `{sessionId, token, sessionNumber}`)
4. Student skenira QR kamerom telefona
5. Klijent šalje `sessionId` i `token` na `/api/attendance/scan`
6. Server proverava: token ispravnost, rok trajanja, duplikate — pa upisuje prisustvo

---

## Produkcija (build)

```bash
# Server
cd server && npm run build
node dist/index.js

# Klijent (statički fajlovi za Nginx/Caddy/itd.)
cd client && npm run build
# dist/ folder servirajte statički
```
