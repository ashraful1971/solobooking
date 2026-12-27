<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Database;

defined( 'ABSPATH' ) || exit;

/**
 * One step in the history of the tables, written with Schema. Runs once per site.
 *
 * @since 1.0.0
 */
abstract class Migration {

	/**
	 * Create or change tables.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	abstract public function up(): void;

	/**
	 * Undo up().
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	abstract public function down(): void;
}
