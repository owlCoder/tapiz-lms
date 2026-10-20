ALTER TABLE `sessions` ADD `heldOn` date;--> statement-breakpoint
-- Existing rows: the day the class was last held, in Europe/Belgrade. CONVERT_TZ returns NULL when
-- the server has no time zone tables, so fall back to the UTC date rather than leaving a gap.
UPDATE `sessions` SET `heldOn` = COALESCE(
  DATE(CONVERT_TZ(COALESCE(`lastOpenedAt`, `createdAt`), '+00:00', 'Europe/Belgrade')),
  DATE(COALESCE(`lastOpenedAt`, `createdAt`))
) WHERE `heldOn` IS NULL;--> statement-breakpoint
ALTER TABLE `sessions` MODIFY `heldOn` date NOT NULL;--> statement-breakpoint
ALTER TABLE `sessions` DROP INDEX `uq_sessions_subject_assistant_number_type`;--> statement-breakpoint
ALTER TABLE `sessions` ADD CONSTRAINT `uq_sessions_occurrence` UNIQUE(`subject_id`,`assistant_id`,`sessionNumber`,`sessionType`,`heldOn`);
