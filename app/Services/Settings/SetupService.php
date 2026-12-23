<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Settings;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\OptionName;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Services\Payment\PaymentSettings;
use Techimium\SoloBooking\App\Services\Schedule\TimezoneService;
use Techimium\SoloBooking\App\Support\BusinessProfile;

/**
 * The owner's setup status: what is done, the booking page, and the figures the onboarding UI shows.
 */
class SetupService {

	public const PREVIEW_SERVICES = 3;

	private BookingPage $page;
	private PaymentSettings $payments;
	private TimezoneService $tz;

	public function __construct( BookingPage $page, PaymentSettings $payments, TimezoneService $tz ) {
		$this->page     = $page;
		$this->payments = $payments;
		$this->tz       = $tz;
	}

	public function status(): array {
		$page     = $this->page->current();
		$weekdays = $this->weekdays();

		return [
			'has_service'      => BookingType::offered()->exists(),
			'has_availability' => $weekdays > 0,
			'has_booking_page' => null !== $page,
			'has_bookings'     => Booking::query()->notExpired()->exists(),
			'payments_ready'   => $this->payments->acceptsCard(),
			'payments_blocked' => $this->payments->blocksPaidServices(),
			'accepts_cash'     => $this->payments->acceptsCash(),
			'booking_page'     => $this->page->summary( $page ),
			'profile'          => [
				'business_name' => BusinessProfile::name(),
				'owner_name'    => BusinessProfile::ownerName(),
			],
			'hours'            => [
				'weekdays' => $weekdays,
				'timezone' => $this->tz->getBusinessTimezone()->getName(),
			],
			'services'         => $this->services(),
		];
	}

	private function services(): array {
		$preview = BookingType::offered()->orderBy( 'id', 'ASC' )->limit( self::PREVIEW_SERVICES )->get();

		return [
			'total_count'  => BookingType::query()->count(),
			'active_count' => BookingType::offered()->count(),
			'preview'      => array_map(
				static fn ( BookingType $type ) => [
					'id'       => (int) $type->id,
					'name'     => (string) $type->name,
					'duration' => (int) $type->duration,
					'price'    => (int) $type->price,
				],
				$preview
			),
		];
	}

	/** Days of the week that have at least one working range. */
	private function weekdays(): int {
		$hours = json_decode( (string) Option::get( OptionName::AVAILABILITY ), true );

		if ( ! is_array( $hours ) ) {
			return 0;
		}

		return count( array_filter( $hours, static fn ( $ranges ) => ! empty( $ranges ) ) );
	}
}
