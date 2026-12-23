<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Database\Migrations;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\ExceptionSource;
use Techimium\SoloBooking\App\Constants\ExceptionType;
use Techimium\SoloBooking\Core\Database\Migration;
use Techimium\SoloBooking\Core\Database\Schema\Blueprint;
use Techimium\SoloBooking\Core\Database\Schema\Schema;

/**
 * Single source of truth for date-specific deviations from the weekly schedule:
 *
 * @since 1.0.0
 */
class CreateScheduleExceptionsTable extends Migration {

	/**
	 * Create the table.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public function up(): void {
		Schema::create(
			'sb_schedule_exceptions',
			static function ( Blueprint $table ): void {
				$table->id();
				$table->string( 'type', 20 )->default( ExceptionType::BLOCK );
				$table->dateTime( 'start_utc' );
				$table->dateTime( 'end_utc' );
				$table->string( 'source', 50 )->default( ExceptionSource::MANUAL );
				$table->string( 'external_id', 191 )->nullable();
				$table->string( 'title' )->nullable();
				$table->timestamps();

				$table->index( [ 'start_utc', 'end_utc' ] );
				$table->index( [ 'source', 'external_id' ] );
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
		Schema::dropIfExists( 'sb_schedule_exceptions' );
	}
}
