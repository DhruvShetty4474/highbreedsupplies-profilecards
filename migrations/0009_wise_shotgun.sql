CREATE TABLE `manager_pay` (
	`manager_id` text PRIMARY KEY NOT NULL,
	`base_salary_paise` integer DEFAULT 0 NOT NULL,
	`commission_per_card_paise` integer DEFAULT 0 NOT NULL,
	`commission_pct_bp` integer DEFAULT 0 NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`manager_id`) REFERENCES `profiles`(`user_id`) ON UPDATE no action ON DELETE cascade
);
