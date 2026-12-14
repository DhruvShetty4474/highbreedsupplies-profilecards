CREATE TABLE `referral_ledger` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`kind` text NOT NULL,
	`amount_paise` integer NOT NULL,
	`referred_user_id` text,
	`order_id` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_ledger_user` ON `referral_ledger` (`user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `uq_ledger_earn` ON `referral_ledger` (`kind`,`referred_user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `uq_ledger_order` ON `referral_ledger` (`kind`,`order_id`);--> statement-breakpoint
ALTER TABLE `orders` ADD `kind` text DEFAULT 'NEW' NOT NULL;--> statement-breakpoint
ALTER TABLE `orders` ADD `credit_paise` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `profiles` ADD `referrer_id` text;--> statement-breakpoint
ALTER TABLE `profiles` ADD `plan_expires_at` text;--> statement-breakpoint
CREATE INDEX `idx_profiles_referrer` ON `profiles` (`referrer_id`);--> statement-breakpoint
-- Existing paid customers (own an ACTIVE card): one year from the day this runs.
UPDATE `profiles` SET `plan_expires_at` = strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '+365 days') WHERE `plan_expires_at` IS NULL AND `user_id` IN (SELECT `user_id` FROM `cards` WHERE `status` = 'ACTIVE' AND `user_id` IS NOT NULL AND `deleted_at` IS NULL);
