<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Option;

/**
 * The owner's "get started" checklist.
 */
class SetupService {

	private BookingPage $page;
	private PaymentSettings $payments;

	public function __construct( BookingPage $page, PaymentSettings $payments ) {
		$this->page     = $page;
		$this->payments = $payments;
	}

	public function status(): array {
		$page = $this->page->current();

		return array(
			'has_service'      => BookingType::offered()->exists(),
			'has_availability' => $this->hasAvailability(),
			'has_booking_page' => null !== $page,
			'booking_page_url' => $page ? (string) get_permalink( $page ) : null,
			'payments_ready'   => $this->payments->acceptsCard(),
			'payments_blocked' => $this->payments->blocksPaidServices(),
		);
	}

	private function hasAvailability(): bool {
		$hours = json_decode( (string) Option::get( 'availability' ), true );

		if ( ! is_array( $hours ) ) {
			return false;
		}

		foreach ( $hours as $ranges ) {
			if ( ! empty( $ranges ) ) {
				return true;
			}
		}

		return false;
	}
}
