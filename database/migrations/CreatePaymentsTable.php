<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Database\Migrations;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\Core\Database\Migration;
use Techimium\SoloBooking\Core\Database\Schema\Blueprint;
use Techimium\SoloBooking\Core\Database\Schema\Schema;

/**
 * The table of payments.
 *
 * @since 1.0.0
 */
class CreatePaymentsTable extends Migration {

	/**
	 * Create the table.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public function up(): void {
		Schema::create(
			'sb_payments',
			static function ( Blueprint $table ): void {
				$table->id();
				$table->foreignId( 'booking_id' )->constrained( 'sb_bookings' );
				$table->string( 'purpose', 20 );
				$table->bigInteger( 'amount' )->default( 0 );
				$table->bigInteger( 'refunded_amount' )->default( 0 );
				$table->char( 'currency', 3 );
				$table->string( 'method', 50 );
				$table->string( 'transaction_id', 191 )->nullable()->unique();
				$table->string( 'status', 20 )->default( PaymentStatus::PENDING )->index();
				$table->longText( 'data' )->nullable();
				$table->dateTime( 'paid_at' )->nullable()->index();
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
		Schema::dropIfExists( 'sb_payments' );
	}
}
