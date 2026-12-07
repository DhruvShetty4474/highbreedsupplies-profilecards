CREATE TABLE `code_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`card_id` text NOT NULL,
	`manager_id` text NOT NULL,
	`status` text DEFAULT 'PENDING' NOT NULL,
	`decided_by` text,
	`decided_at` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`card_id`) REFERENCES `cards`(`card_id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`manager_id`) REFERENCES `profiles`(`user_id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_code_requests_status` ON `code_requests` (`status`,`created_at`);--> statement-breakpoint
ALTER TABLE `cards` ADD `code_expires_at` text;--> statement-breakpoint
ALTER TABLE `cards` ADD `code_generations` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `cards` ADD `code_extra_allowed` integer DEFAULT 0 NOT NULL;