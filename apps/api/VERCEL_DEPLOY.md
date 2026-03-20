# Vercel Deploy — Evidencija Prisustva

Projekat se deployuje kao **dva odvojena Vercel projekta** (client + server).
Preporučuje se da koristiš Neon, Supabase ili Railway za PostgreSQL bazu.

---

## 1. Priprema baze (npr. Neon)

1. Napravi projekat na [neon.tech](https://neon.tech) (besplatni tier je dovoljan)
2. Iz Neon dashboard-a kopiraj connection string — biće ti potrebni:
   - `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_PORT` (5432)
   - `DB_SSL=true` (Neon zahteva SSL)

---

## 2. Deploy servera

```bash
cd server
npm install -g vercel   # jednom
vercel login
vercel link             # poveži sa novim projektom
```

### Postavi environment varijable u Vercel dashboard → Settings → Environment Variables:

| Varijabla | Vrednost |
|---|---|
| `DB_HOST` | host iz Neon connection stringa |
| `DB_PORT` | `5432` |
| `DB_USER` | korisničko ime iz Neon |
| `DB_PASSWORD` | lozinka iz Neon |
| `DB_NAME` | naziv baze iz Neon |
| `DB_SSL` | `true` |
| `JWT_SECRET` | nasumičan string (min 32 karaktera) |
| `SALT_ROUNDS` | `12` |
| `QR_EXPIRY_SECONDS` | `300` |
| `SEED_SECRET_KEY` | nasumičan string za seeding asistenta |
| `CLIENT_URL` | URL klijenta (npr. `https://odp-client.vercel.app`) |

```bash
vercel --prod   # prvi deploy
```

Zapamti URL servera, npr. `https://odp-server.vercel.app`.

---

## 3. Deploy klijenta

```bash
cd client
vercel link    # poveži sa novim projektom
```

### Postavi environment varijable:

| Varijabla | Vrednost |
|---|---|
| `VITE_API_URL` | `https://odp-server.vercel.app/api` |

```bash
vercel --prod
```

---

## 4. Kreiranje prvog asistenta (seed)

Nakon deploya servera, pozovi seed endpoint jednom:

```bash
curl -X POST https://odp-server.vercel.app/api/auth/seed-assistant \
  -H "Content-Type: application/json" \
  -d '{
    "email": "asistent@uns.ac.rs",
    "password": "tvoja_lozinka",
    "firstName": "Ime",
    "lastName": "Prezime",
    "secretKey": "tvoj_SEED_SECRET_KEY"
  }'
```

---

## 5. Lokalni razvoj

```bash
# Terminal 1 — server
cd server && npm install && npm run dev

# Terminal 2 — client
cd client && npm install && npm run dev
```

Klijent radi na `http://localhost:5173`, server na `http://localhost:3001`.

---

## Napomena o CORS

U server `.env` postavi:
```
CLIENT_URL=https://tvoj-klijent.vercel.app
```
Na Vercel-u postavi `CLIENT_URL` environment varijablu na URL deployovanog klijenta.
