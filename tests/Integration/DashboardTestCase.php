<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Tests\Integration;

use DateTimeImmutable;
use DateTimeZone;
use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\Http\Resources\DashboardSummaryResource;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Services\Dashboard\DashboardService;
use function Techimium\SoloBooking\app;

abstract class DashboardTestCase extends IntegrationTestCase {

	protected ?BookingType $type = null;

	public function set_up() {
		parent::set_up();
		$this->type = null;
		$this->setOption( 'business_timezone', 'UTC' );
	}

	protected function now( string $time = '2026-12-16 14:30:00', string $zone = 'UTC' ): DateTimeImmutable {
		return new DateTimeImmutable( $time, new DateTimeZone( $zone ) );
	}

	protected function summary( ?DateTimeImmutable $now = null ): array {
		return DashboardSummaryResource::make( app( DashboardService::class )->summary( $now ?? $this->now() ) )->toArray();
	}

	/** A slot-holding booking at UTC wall times (business zone is UTC unless a test changes it). */
	protected function bookingAt( string $start, string $end, array $overrides = [] ): Booking {
		$this->type = $this->type ?? $this->createBookingType();

		return $this->storeBooking(
			array_merge(
				[
					'booking_type_id' => $this->type->id,
					'name'            => 'Jane',
					'phone'           => '1',
					'email'           => 'jane@example.com',
					'start_local'     => $start,
					'end_local'       => $end,
					'start_utc'       => $start,
					'end_utc'         => $end,
					'business_tz'     => 'UTC',
					'amount'          => 9000,
					'status'          => BookingStatus::APPROVED,
				],
				$overrides
			)
		);
	}

	protected function payment( Booking $booking, string $method, string $status, int $amount = 2000 ): Payment {
		return $this->storePayment(
			$booking,
			[
				'amount' => $amount,
				'method' => $method,
				'status' => $status,
			]
		);
	}
}
