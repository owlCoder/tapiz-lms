ALTER TABLE `students` ADD `approvedAt` datetime(6);--> statement-breakpoint
ALTER TABLE `students` ADD `approvedById` int;--> statement-breakpoint
ALTER TABLE `students` ADD `approvedByRole` varchar(20);