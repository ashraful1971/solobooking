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
 *
 * @since 1.0.0
 */
class SetupService {

	/**
	 * Services shown in the preview.
	 *
	 * @since 1.0.0
	 */
	public const PREVIEW_SERVICES = 3;

	/**
	 * Knows where the booking form is.
	 *
	 * @since 1.0.0
	 * @var BookingPage
	 */
	private BookingPage $page;

	/**
	 * Reads the payment settings.
	 *
	 * @since 1.0.0
	 * @var PaymentSettings
	 */
	private PaymentSettings $payments;

	/**
	 * Knows the business timezone.
	 *
	 * @since 1.0.0
	 * @var TimezoneService
	 */
	private TimezoneService $tz;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param BookingPage     $page     Page number, starting at 1.
	 * @param PaymentSettings $payments The payments.
	 * @param TimezoneService $tz       Knows the business timezone.
	 */
	public function __construct( BookingPage $page, PaymentSettings $payments, TimezoneService $tz ) {
		$this->page     = $page;
		$this->payments = $payments;
		$this->tz       = $tz;
	}

	/**
	 * Get what is done and what is left to set up.
	 *
	 * @since 1.0.0
	 *
	 * @return array
	 */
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

	/**
	 * Get the services shown in the preview.
	 *
	 * @since 1.0.0
	 *
	 * @return array
	 */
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

	/**
	 * Days of the week that have at least one working range.
	 *
	 * @since 1.0.0
	 *
	 * @return int
	 */
	private function weekdays(): int {
		$hours = json_decode( (string) Option::get( OptionName::AVAILABILITY ), true );

		if ( ! is_array( $hours ) ) {
			return 0;
		}

		return count( array_filter( $hours, static fn ( $ranges ) => ! empty( $ranges ) ) );
	}
}
