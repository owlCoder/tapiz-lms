ALTER TABLE `faculties` DROP FOREIGN KEY `faculties_license_id_licenses_id_fk`;--> statement-breakpoint
ALTER TABLE `universities` DROP FOREIGN KEY `universities_license_id_licenses_id_fk`;--> statement-breakpoint
DROP TABLE `billing_invoice_lines`;--> statement-breakpoint
DROP TABLE `billing_invoice_number_seq`;--> statement-breakpoint
DROP TABLE `billing_invoices`;--> statement-breakpoint
DROP TABLE `licenses`;--> statement-breakpoint
DROP TABLE `plan_definitions`;--> statement-breakpoint
DROP TABLE `usage_snapshots`;--> statement-breakpoint
DROP TABLE `oauth_grants`;--> statement-breakpoint
DROP TABLE `webauthn_credentials`;--> statement-breakpoint
ALTER TABLE `faculties` DROP COLUMN `license_id`;--> statement-breakpoint
ALTER TABLE `universities` DROP COLUMN `license_id`;
