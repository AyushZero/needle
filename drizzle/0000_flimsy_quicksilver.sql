CREATE TABLE `challenges` (
	`id` text PRIMARY KEY NOT NULL,
	`songs` text NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `scores` (
	`session` text PRIMARY KEY NOT NULL,
	`challenge` text NOT NULL,
	`name` text NOT NULL,
	`points` integer NOT NULL,
	`correct` integer NOT NULL,
	`total` integer NOT NULL,
	`seconds` real NOT NULL,
	`created` integer NOT NULL,
	FOREIGN KEY (`session`) REFERENCES `sessions`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`challenge`) REFERENCES `challenges`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `scores_challenge_points` ON `scores` (`challenge`,`points`);--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`challenge` text NOT NULL,
	`state` text NOT NULL,
	`revision` integer DEFAULT 0 NOT NULL,
	`created` integer NOT NULL,
	FOREIGN KEY (`challenge`) REFERENCES `challenges`(`id`) ON UPDATE no action ON DELETE no action
);
