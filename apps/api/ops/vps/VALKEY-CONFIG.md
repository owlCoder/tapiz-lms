# Valkey configuration requirements

Valkey is **not an expendable cache** for the LMS API. It holds data that exists nowhere else
until a flush writes it to MySQL, plus security state. Any Valkey instance the API points at
(Aiven today, a self-hosted container on a future VPS) must be configured as below.

## What lives only in Valkey

| Data | Key prefix (`cacheKey(...)`) | Lost or evicted means |
|---|---|---|
| Pending attendance scans (before flush) | `attendance:pending:*` | Students marked absent although they scanned |
| Buffered quiz submissions (before flush) | quiz submit buffer (`quizSubmitBuffer.ts`) | Submitted answers/scores lost |
| Assistant lock per student/subject/type | `attendance:assistant-lock:*` | A student can be recorded under two assistants |
| Revoked session families | `auth:revoked-family:*` | A signed-out or revoked session keeps working until its access token expires (up to `JWT_EXPIRY`, 8h) |
| Enrollment sets, session scan data, plan/institution caches | various | Only slower: falls back to MySQL |

## Required server settings

| Setting | Required value | Why |
|---|---|---|
| `maxmemory-policy` | **`noeviction`** | Any `allkeys-*` policy can silently delete the rows above. `volatile-*` is tolerable only because every critical key has a TTL, but `noeviction` is the safe choice. With `noeviction` a full instance rejects writes, and every hot path then falls back to MySQL instead of losing data. |
| `maxmemory` | at least 256 MB | Real usage is a few MB (dev measured ~5 MB on 2026-10-15). Size for a whole faculty scanning at once with headroom. |
| Persistence | AOF `appendfsync everysec` (self-hosted) / RDB + `frequent_snapshots` (Aiven) | A restart must not lose pending attendance. RDB alone can lose writes since the last snapshot. Since 2026-10-21 every buffered write is committed to MySQL ~2 s later by the request path (`writeBehindFlush.ts`), so only writes accepted in those seconds are exposed; the crons (`CRONS.md`) are a safety net. |
| `timeout` (server idle timeout) | `300` (Aiven default) or `0` | Either works. The client queues commands across a reconnect after an idle drop (see below), so a closed idle connection does not push scans onto the DB path. |
| TLS | required for any non-private network | Aiven: `valkey_ssl` enabled, `rediss://` URL. A private Docker-network container may use `redis://`. |

## Current state

Checked on **2026-10-15**:

- **Aiven dev Valkey** (`valkey-tapiz-dev-…`, read via `INFO`): `maxmemory_policy:noeviction`,
  `maxmemory` 299 MB, `aof_enabled:0` (RDB snapshots only).
- **Aiven production Valkey** (`evident-valkey-ad-sistem…`): the console's *Advanced configuration*
  lists no `valkey_maxmemory_policy` override, so Aiven's default `noeviction` applies.
  `frequent_snapshots` is Enabled, `valkey_timeout` is 300, and `valkey_ssl` is Enabled.

**Aiven caveat:** options added under *Advanced configuration* cannot be removed later, and some
of them restart the service. Do not add `valkey_maxmemory_policy` just to restate `noeviction`.

## How to verify

Aiven blocks `CONFIG GET`, so read the values from `INFO` instead (this works on any Valkey):

```bash
# from apps/api, with VALKEY_URL in .env pointing at the instance to check
node -e 'require("dotenv").config(); const R=require("ioredis"); const r=new R(process.env.VALKEY_URL,{tls:process.env.VALKEY_URL.startsWith("rediss")?{}:undefined});
(async()=>{for (const s of ["memory","persistence"]) console.log((await r.info(s)).split("\n").filter(l=>/maxmemory|aof_enabled|rdb_last_bgsave_status/.test(l)).join("\n")); r.disconnect();})()'
```

Expected output: `maxmemory_policy:noeviction`, `maxmemory` > 0, `rdb_last_bgsave_status:ok`, and
`aof_enabled:1` on a self-hosted instance.

## Self-hosted Valkey (future VPS)

The production compose currently uses the shared Aiven Valkey (`ARCHITECTURE.md`, "Valkey is
shared between both runtimes"). If Valkey ever moves onto the VPS, start it with:

```yaml
valkey:
  image: valkey/valkey:8
  command: >
    valkey-server
    --maxmemory 256mb
    --maxmemory-policy noeviction
    --appendonly yes
    --appendfsync everysec
    --timeout 300
  volumes:
    - valkey_data:/data
  # Private Docker network only: never publish 6379 on the host.
```

If Valkey is ever self-hosted, back up the `valkey_data` volume after the final attendance and
quiz flushes (`BACKUP-RESTORE-RUNBOOK.md`). With Aiven Valkey, durability is the managed plan's.

## Client-side settings that depend on this (`src/Infrastructure/cache/valkeyClient.ts`)

- `enableOfflineQueue` is switched at runtime. Commands queue while the client (re)connects from
  a healthy state: the first connect of a cold instance, and the reconnect after the server
  drops an idle connection. After a failed connect attempt they fail fast, so callers fall back
  to MySQL immediately. Do not hard-code `enableOfflineQueue: false`: that made every
  command sent during a cold instance's TLS handshake fail, and the first burst of QR scans on
  each new instance went to the multi-query DB fallback.
- `commandTimeout` 3500 ms and `connectTimeout` 4000 ms bound any queued command.
- Session revocation markers use a TTL of the access-token lifetime + 5 min
  (`sessionRevocationCache.ts`). If `JWT_EXPIRY` changes, the marker TTL follows automatically.
