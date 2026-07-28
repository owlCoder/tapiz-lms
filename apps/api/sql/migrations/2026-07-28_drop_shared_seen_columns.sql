-- ============================================================================
-- Drop the "shared with me" badge columns from assistants.
--
-- The badge was removed from the UI when every subject assistant gained implicit
-- access, and the endpoints that read these columns (/shared/unseen-count,
-- /shared/seen) are gone as of the same commit as this migration. Nothing reads
-- or writes them anymore.
--
-- Scope is exactly these two columns on `assistants`. No other table is touched;
-- students, score sheets and the share tables themselves are unaffected.
--
-- IF EXISTS so it is safe to re-run.
-- ============================================================================

ALTER TABLE assistants DROP COLUMN IF EXISTS last_shared_seen_at;
ALTER TABLE assistants DROP COLUMN IF EXISTS last_deck_shared_seen_at;
