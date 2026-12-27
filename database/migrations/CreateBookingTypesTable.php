<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Database\Migrations;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\DepositType;
use Techimium\SoloBooking\Core\Database\Migration;
use Techimium\SoloBooking\Core\Database\Schema\Blueprint;
use Techimium\SoloBooking\Core\Database\Schema\Schema;

/**
 * The table of services.
 *
 * @since 1.0.0
 */
class CreateBookingTypesTable extends Migration {

	/**
	 * Create the table.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public function up(): void {
		Schema::create(
			'sb_booking_types',
			static function ( Blueprint $table ): void {
				$table->id();
				$table->string( 'name' );
				$table->text( 'description' )->nullable();
				$table->bigInteger( 'price' )->default( 0 );
				$table->unsignedInteger( 'duration' );
				$table->string( 'deposit_type', 20 )->default( DepositType::FIXED );
				$table->bigInteger( 'deposit_amount' )->default( 0 );
				$table->unsignedInteger( 'buffer_time' )->default( 0 );
				$table->boolean( 'active' )->default( true );
				$table->string( 'tile_color', 16 )->nullable();
				$table->longText( 'questions' )->nullable();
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
		Schema::dropIfExists( 'sb_booking_types' );
	}
}
