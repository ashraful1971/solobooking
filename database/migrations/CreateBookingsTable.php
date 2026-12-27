<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Database\Migrations;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\Core\Database\Migration;
use Techimium\SoloBooking\Core\Database\Schema\Blueprint;
use Techimium\SoloBooking\Core\Database\Schema\Schema;

/**
 * The table of bookings.
 *
 * @since 1.0.0
 */
class CreateBookingsTable extends Migration {

	/**
	 * Create the table.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public function up(): void {
		Schema::create(
			'sb_bookings',
			static function ( Blueprint $table ): void {
				$table->id();
				$table->foreignId( 'booking_type_id' )->constrained( 'sb_booking_types' );
				$table->string( 'service_name' );
				$table->string( 'name', 150 );
				$table->string( 'phone', 30 );
				$table->string( 'email', 254 );
				$table->text( 'description' )->nullable();
				$table->longText( 'answers' )->nullable();
				$table->bigInteger( 'amount' )->default( 0 );
				$table->bigInteger( 'paid_amount' )->default( 0 );
				$table->char( 'currency', 3 );
				$table->dateTime( 'start_local' )->index();
				$table->dateTime( 'end_local' );
				$table->dateTime( 'start_utc' )->index();
				$table->dateTime( 'end_utc' );
				$table->string( 'business_tz', 50 )->default( 'UTC' );
				$table->string( 'customer_tz', 50 )->nullable();
				$table->string( 'status', 20 )->default( BookingStatus::PENDING );
				$table->string( 'source', 20 );
				$table->dateTime( 'cancelled_at' )->nullable();
				$table->string( 'cancelled_by', 20 )->nullable();
				$table->char( 'manage_seed', 64 )->nullable();
				$table->dateTime( 'reminder_sent_at' )->nullable();
				$table->timestamps();

				$table->index( 'email', 191 );
				$table->index( 'created_at' );
				$table->index( [ 'status', 'start_utc' ] );
				$table->index( [ 'status', 'end_utc' ] );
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
		Schema::dropIfExists( 'sb_bookings' );
	}
}
