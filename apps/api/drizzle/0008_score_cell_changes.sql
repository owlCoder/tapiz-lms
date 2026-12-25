CREATE TABLE `score_cell_changes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sheet_id` int NOT NULL,
	`row_id` int NOT NULL,
	`column_id` int NOT NULL,
	`column_name` varchar(100) NOT NULL,
	`student_id` int,
	`index_number` varchar(30),
	`old_value` varchar(500),
	`new_value` varchar(500),
	`source` varchar(20) NOT NULL,
	`changed_by` int,
	`changed_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
	CONSTRAINT `score_cell_changes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `idx_score_cell_changes_sheet` ON `score_cell_changes` (`sheet_id`,`id`);--> statement-breakpoint
CREATE INDEX `idx_score_cell_changes_row` ON `score_cell_changes` (`row_id`,`id`);--> statement-breakpoint
CREATE INDEX `idx_score_cell_changes_student` ON `score_cell_changes` (`student_id`);