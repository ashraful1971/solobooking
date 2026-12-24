<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Database\Migrations;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Database\Migration;
use Techimium\SoloBooking\Core\Database\Schema\Blueprint;
use Techimium\SoloBooking\Core\Database\Schema\Schema;

/**
 * The table of settings.
 *
 * @since 1.0.0
 */
class CreateOptionsTable extends Migration {

	/**
	 * Create the table.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public function up(): void {
		Schema::create(
			'sb_options',
			static function ( Blueprint $table ): void {
				$table->id();
				$table->string( 'name', 191 )->unique();
				$table->longText( 'value' )->nullable();
				$table->timestamps();
			}
		);
	}

	/**
	 * Drop the table.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public function down(): void {
		Schema::dropIfExists( 'sb_options' );
	}
}
