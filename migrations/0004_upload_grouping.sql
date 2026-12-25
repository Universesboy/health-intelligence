ALTER TABLE `ingest_batches` ADD `grouping` text;--> statement-breakpoint
CREATE INDEX `idx_obs_batch` ON `observations` (`batch_id`);