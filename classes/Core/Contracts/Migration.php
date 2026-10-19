<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Contracts;

defined( 'ABSPATH' ) || exit;

/**
 * Interface Migration
 *
 * Defines the contract for database migrations.
 * Each implementing class should provide logic for setting up (up)
 * and tearing down (down) database structures.
 */
interface Migration {

	/**
	 * Run the migration.
	 *
	 * This method should contain logic to create or modify database tables.
	 *
	 * @return void
	 */
	public function up(): void;

	public function down(): void;
}
