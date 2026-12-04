CREATE TABLE `app_grants` (
	`app` text PRIMARY KEY NOT NULL,
	`granted_at` text NOT NULL,
	`revoked_at` text
);
--> statement-breakpoint
CREATE TABLE `data_access_log` (
	`id` text PRIMARY KEY NOT NULL,
	`app` text NOT NULL,
	`at` text NOT NULL,
	`purpose` text,
	`range_from` text,
	`range_to` text,
	`result` text NOT NULL,
	`days` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_access_at` ON `data_access_log` (`at`);--> statement-breakpoint
-- Hand-written: the access log only grows (EXP-0006). Not expressible in the drizzle schema.
CREATE TRIGGER `data_access_log_no_update` BEFORE UPDATE ON `data_access_log` BEGIN SELECT RAISE(ABORT, 'data_access_log is append-only'); END;
--> statement-breakpoint
CREATE TRIGGER `data_access_log_no_delete` BEFORE DELETE ON `data_access_log` BEGIN SELECT RAISE(ABORT, 'data_access_log is append-only'); END;
