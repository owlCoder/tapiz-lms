-- ============================================================================
-- Autovacuum tuning for autosave-churned jsonb tables — 2026-07-27
--
-- Safe to run any time, on any environment: these are storage parameters only.
-- No data is read, written, moved or deleted; no locks beyond a brief
-- ACCESS EXCLUSIVE on the catalog entry for each table (milliseconds).
-- Re-running is a no-op — ALTER TABLE ... SET is idempotent by value.
--
-- WHY
-- `decks` and `documents` are "few rows, very many UPDATEs per row" tables: the
-- editor rewrites the whole `slides`/`content` jsonb every 30s while a deck or
-- document is open. That is the worst possible shape for Postgres' default
-- autovacuum trigger, which fires at:
--
--     dead_tuples > autovacuum_vacuum_threshold (50) + 0.2 * live_tuples
--
-- The threshold scales with the number of ROWS, but the garbage scales with the
-- number of UPDATEs. With 1 live deck the trigger sits at ~50 dead tuples, so a
-- single editing session churns TOAST for a long time before anything reclaims it.
--
-- Measured on production 2026-07-27, one 29-slide deck (46 KB of actual content):
--     heap 8 KB | TOAST 240 KB | live 1 | dead 9 | updates 27 | autovacuums 0
-- i.e. ~5x storage amplification, and autovacuum had never run on the table.
--
-- Lowering both knobs makes the trigger track churn instead of row count. The
-- cost is more frequent, individually cheaper vacuums on two small tables, which
-- is exactly the trade we want: reclaiming 200 KB often beats reclaiming 200 MB
-- rarely, and it keeps the 5 GB Aiven plan's headroom predictable.
--
-- The TOAST tables get the same treatment explicitly — the parent table's
-- settings do NOT propagate to its TOAST relation, and for these two tables the
-- TOAST side is where nearly all the garbage actually lives (240 KB of the
-- 248 KB above).
-- ============================================================================

-- Tapiz Decks — 30s autosave rewrites the whole `slides` jsonb.
ALTER TABLE decks SET (
  autovacuum_vacuum_scale_factor = 0.02,
  autovacuum_vacuum_threshold    = 25,
  autovacuum_analyze_scale_factor = 0.05
);
ALTER TABLE decks SET (
  toast.autovacuum_vacuum_scale_factor = 0.02,
  toast.autovacuum_vacuum_threshold    = 25
);

-- Tapiz Docs — same autosave design (Decks was modelled on it), same profile.
ALTER TABLE documents SET (
  autovacuum_vacuum_scale_factor = 0.02,
  autovacuum_vacuum_threshold    = 25,
  autovacuum_analyze_scale_factor = 0.05
);
ALTER TABLE documents SET (
  toast.autovacuum_vacuum_scale_factor = 0.02,
  toast.autovacuum_vacuum_threshold    = 25
);

-- ----------------------------------------------------------------------------
-- One-off reclaim of the bloat that already accumulated before this tuning.
--
-- VACUUM (not VACUUM FULL) — non-blocking, no rewrite, no exclusive lock: it
-- returns dead space to the table for reuse rather than shrinking the file.
-- That is the right call here; the space is immediately reused by the next
-- autosave, and VACUUM FULL would take an ACCESS EXCLUSIVE lock for no benefit
-- at this scale.
--
-- NOTE: VACUUM cannot run inside a transaction block. If you are applying this
-- file through a tool that wraps everything in BEGIN/COMMIT, run these two
-- statements separately.
-- ----------------------------------------------------------------------------
VACUUM (ANALYZE) decks;
VACUUM (ANALYZE) documents;
