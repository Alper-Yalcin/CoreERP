CREATE TABLE `sales_returns` (
	`id` text PRIMARY KEY NOT NULL,
	`company_id` text NOT NULL,
	`number` text NOT NULL,
	`sales_order_id` text NOT NULL,
	`product_id` text NOT NULL,
	`warehouse_id` text NOT NULL,
	`quantity` integer NOT NULL,
	`reason` text NOT NULL,
	`action` text NOT NULL,
	`return_date` text NOT NULL,
	`created_at` text NOT NULL
);
