# DB Optimizacija & Prelazak na PG Pooler

> Nalaz revizije DB/cache sloja (2026-06-21). Kontekst: Vercel Serverless + Aiven free
> (Postgres, max **20** konekcija) + Valkey single-node. Cilj: kapacitet pod exam-burstom.

## TL;DR

- **Na nivou koda — iscrpljeno.** `max:1` pool, single-flight keš, fail-fast Valkey, bez
  rate-limita — sve je već odrađeno do plafona. Nema više `pg`/pool tjuniranja koje pomera iglu.
- **Pravi limit je arhitekturni (20 konekcija pod burstom), ne kod.** Rešava ga **pooler**, ne
  podešavanje opcija.
- **Prelazak na pooler je skoro bezbolan: 0 izmena koda, samo env + 1 SQL komanda.** Postoji
  jedna zamka (`statement_timeout`) koja TIHO obara konekcije ako se ne reši.

## Šta je već dobro (ne dirati)

`src/Infrastructure/db/index.ts` — `max:1`, `idleTimeoutMillis:5000`, `allowExitOnIdle:true`,
`connectionTimeoutMillis:8000`. `src/Infrastructure/cache/valkeyClient.ts` — `enableOfflineQueue:false`,
kratki timeouti, retry backoff. `src/Infrastructure/cache/cacheHelper.ts` — single-flight lock.
Bez rate-limita (namerno, vidi `CLAUDE.md`).

## Male optimizacije (higijena/priprema za pooler — efekat zanemarljiv)

U `src/Infrastructure/db/index.ts`:

1. `connectionTimeoutMillis` 8000 → ~3000. Trenutno worst-case ≈ 8s na konekciju + 8s na upit
   ≈ 16s (blizu Vercel limita). Brži fail oslobađa instancu pod burstom.
2. Dodati `idle_in_transaction_session_timeout` (~10000) — da zaglavljena transakcija ne drži
   pooled konekciju. Relevantnije baš sa poolerom (vidi zamku dole — staviti na rolu, ne u pg config).
3. Posle poolera: `DB_POOL_MAX` 1 → 2–3 po instanci. Sad se dva paralelna zahteva na istoj warm
   instanci serijalizuju na 1 konekciju; pooler multipleksira pa to više nije rizik po bazu.

## Prelazak na PG pooler (Aiven PgBouncer, transaction mode)

### Zašto je bezbolan — provereno

| Provera | Status |
|---|---|
| Konekcija preko diskretnih env (`DB_HOST/PORT/USER/PASSWORD/NAME`), bez hardkodovanog stringa | ✅ samo env |
| `db.transaction()` (12 mesta) — Drizzle-managed, drže 1 konekciju u okviru transakcije | ✅ transaction-pooling safe |
| Advisory locks / `LISTEN/NOTIFY` / `SET SESSION` / `search_path` | ✅ nigde ih nema |
| Named prepared statements (`.prepare("...")`) | ✅ nema; `db.execute(sql\`...\`)` ide unnamed extended protocol — safe |
| `query_timeout` | ✅ client-side (`setTimeout` u pg) — radi kroz pooler |

### Koraci migracije

1. U Aiven konzoli napravi Connection Pool, **transaction mode**, `pool_size` ~20.
2. U env-u promeni samo:
   - `DB_HOST` / `DB_PORT` → pooler endpoint
   - `DB_NAME` → ime pula koje Aiven dodeli
   - SSL CA ostaje isti.
3. **Reši zamku (ispod) PRE deploya.** Bez koda više nije potrebno menjati.

### ⚠️ Zamka — `statement_timeout` (obavezno)

`pg` šalje `statement_timeout` kao **startup parametar** u StartupMessage
(`node_modules/pg/lib/client.js` → `getStartupConf`, ~linije 549–556). PgBouncer u transaction modu
propušta samo fiksni set startup parametara (`client_encoding`, `datestyle`, `timezone`,
`standard_conforming_strings`, `application_name`). `statement_timeout` NIJE među njima →
**konekcija se odbija** ako se ne reši. Isto važi za `lock_timeout` i
`idle_in_transaction_session_timeout` ako se dodaju u pg config.

**Rešenje (robusno, nezavisno od Aiven allowlist-a):** izbaci `statement_timeout` iz pg configa u
`src/Infrastructure/db/index.ts` i postavi ga server-side na rolu:

```sql
ALTER ROLE avnadmin SET statement_timeout = 8000;
-- (opciono) ALTER ROLE avnadmin SET idle_in_transaction_session_timeout = 10000;
```

Client-side `query_timeout` ostaje u pg configu kao dodatni čuvar. Alternativa je
`ignore_startup_parameters = statement_timeout` na pooleru, ali `ALTER ROLE` radi bez obzira na to.

### Šta pooler NE menja

20 konekcija na serverskoj strani ostaje plafon — pooler ih samo deli (fan-in), pa stotine
klijenata dele tih 20. Za exam-burst je to upravo poenta (transaction mode, `pool_size` ~20).

## Otvoreno (sledeći koraci za stvarni kapacitet — nije „kod")

Pool/pg podešavanja su gotova. Dalji kapacitet dolazi odavde, NE iz tjuniranja konekcija:

1. **Pooler** — jedini stvarni skok kapaciteta. Glavni potez.
2. **Keš pokrivenost hot-path-ova** — proveriti da login burst, scan, quiz start NE udaraju bazu
   pre Valkey-a. Nije revidirano endpoint-po-endpoint. (Vredi 100× više od bilo koje pool opcije.)
3. **Indeksi** — spor upit pod opterećenjem drži konekciju duže = brže troši tih 20. Tiha pobeda.
