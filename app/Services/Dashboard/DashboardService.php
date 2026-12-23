<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Dashboard;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use DateTimeZone;
use InvalidArgumentException;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Services\Schedule\BusinessHours;
use Techimium\SoloBooking\App\Services\Schedule\TimezoneService;
use Techimium\SoloBooking\App\Support\BusinessProfile;
use Techimium\SoloBooking\App\Support\Period;
use Techimium\SoloBooking\App\Support\Series;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;

/**
 * Figures for the admin dashboard. Timestamps in the tables (created_at,
 * updated_at, *_utc) are UTC; "days" are business-local days.
 *
 * @since 1.0.0
 */
class DashboardService {

	/**
	 * Most upcoming bookings listed.
	 *
	 * @since 1.0.0
	 */
	public const UPCOMING_LIMIT = 10;

	/**
	 * Most bookings listed as needing attention.
	 *
	 * @since 1.0.0
	 */
	public const ATTENTION_LIMIT = 5;

	/**
	 * Most bookings listed for a day.
	 *
	 * @since 1.0.0
	 */
	public const DAY_LIMIT = 200;

	/**
	 * Most days in the calendar.
	 *
	 * @since 1.0.0
	 */
	public const CALENDAR_MAX_DAYS = 42;

	/**
	 * Presets of the statistics.
	 *
	 * @since 1.0.0
	 */
	private const RANGES = [ 'last_7_days', 'last_30_days', 'this_month', 'last_month' ];

	/**
	 * Knows the business timezone.
	 *
	 * @since 1.0.0
	 * @var TimezoneService
	 */
	private TimezoneService $tz;

	/**
	 * Computes working hours.
	 *
	 * @since 1.0.0
	 * @var BusinessHours
	 */
	private BusinessHours $hours;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param TimezoneService $tz    Knows the business timezone.
	 * @param BusinessHours   $hours Computes working hours.
	 */
	public function __construct( TimezoneService $tz, BusinessHours $hours ) {
		$this->tz    = $tz;
		$this->hours = $hours;
	}

	/**
	 * Get today's bookings, the next ones and those that need attention.
	 *
	 * @since 1.0.0
	 *
	 * @param DateTimeImmutable|null $now Moment to count as now, null for the current time.
	 * @return array
	 */
	public function summary( ?DateTimeImmutable $now = null ): array {
		$now       = $now ?? new DateTimeImmutable( 'now', new DateTimeZone( 'UTC' ) );
		$utcNow    = $now->setTimezone( new DateTimeZone( 'UTC' ) )->format( 'Y-m-d H:i:s' );
		$today     = Period::preset( 'today', $this->tz, $now );
		$attention = Booking::query()->needsAttention( $utcNow );

		return [
			'now'               => $now->setTimezone( new DateTimeZone( 'UTC' ) )->format( 'Y-m-d\TH:i:s\Z' ),
			'business_tz'       => $this->tz->getBusinessTimezone()->getName(),
			'today'             => $today->startDate(),
			'owner'             => $this->owner(),
			'today_bookings'    => $this->withDetails( Booking::holdingSlot()->startingIn( $today )->orderBy( 'start_utc', 'ASC' )->get() ),
			'upcoming_bookings' => $this->withDetails( Booking::holdingSlot()->startingFrom( $today->endUtc() )->orderBy( 'start_utc', 'ASC' )->limit( self::UPCOMING_LIMIT )->get() ),
			'attention'         => [
				'total' => ( clone $attention )->count(),
				'items' => $this->withDetails( $attention->orderBy( 'start_utc', 'ASC' )->limit( self::ATTENTION_LIMIT )->get() ),
			],
		];
	}

	/**
	 * Get the number of bookings and the working hours of each day.
	 *
	 * @since 1.0.0
	 *
	 * @param string $from First business-local date, Y-m-d.
	 * @param string $to   Last business-local date, Y-m-d.
	 * @return array
	 * @throws ValidationException
	 */
	public function calendar( string $from, string $to ): array {
		$period = $this->period( $from, $to );

		if ( $period->dayCount() > self::CALENDAR_MAX_DAYS ) {
			throw new ValidationException( esc_html__( 'The calendar range is too long.', 'solo-booking' ) );
		}

		$rows   = Booking::holdingSlot()->startingIn( $period )->select( [ 'start_utc' ] )->get();
		$counts = Series::byDay( $period, $rows, static fn ( Booking $booking ) => $booking->start_utc );
		$hours  = $this->hours->windowsFor( $period );
		$days   = [];

		foreach ( $period->days() as $date ) {
			$days[ $date ] = [
				'bookings' => $counts[ $date ],
				'hours'    => $hours[ $date ],
			];
		}

		return [
			'from' => $from,
			'to'   => $to,
			'days' => $days,
		];
	}

	/**
	 * Get the bookings of one business-local day.
	 *
	 * @since 1.0.0
	 *
	 * @param string $date Business-local date, Y-m-d.
	 * @return Booking[]
	 * @throws ValidationException When the date is not valid.
	 */
	public function bookingsOn( string $date ): array {
		return $this->withDetails(
			Booking::holdingSlot()->startingIn( $this->period( $date, $date ) )->orderBy( 'start_utc', 'ASC' )->limit( self::DAY_LIMIT )->get()
		);
	}

	/**
	 * New bookings (by creation day, abandoned checkouts excluded) and money kept (completed
	 * payments less partial refunds, in cents, by completion day) for a business-local period.
	 *
	 * @since 1.0.0
	 *
	 * @param string|null            $range One of RANGES or 'custom'; null or '' takes it from the dates.
	 * @param string|null            $from  First business-local date, Y-m-d.
	 * @param string|null            $to    Last business-local date, Y-m-d.
	 * @param DateTimeImmutable|null $now   Moment to count as now, null for the current time.
	 * @return array
	 * @throws ValidationException
	 */
	public function statistics( ?string $range, ?string $from, ?string $to, ?DateTimeImmutable $now = null ): array {
		$period = $this->statisticsPeriod( $range, $from, $to, $now );

		$bookings = Booking::query()->notExpired()->createdIn( $period )->select( [ 'created_at' ] )->get();
		$payments = Payment::query()->receivedIn( $period )->inCurrency( BusinessProfile::currency() )->select( [ 'status', 'amount', 'refunded_amount', 'paid_at' ] )->get();

		$created  = Series::byDay( $period, $bookings, static fn ( Booking $booking ) => $booking->created_at );
		$received = Series::byDay( $period, $payments, static fn ( Payment $payment ) => $payment->paid_at, static fn ( Payment $payment ) => $payment->netAmount() );

		$days = [];
		foreach ( $period->days() as $date ) {
			$days[] = [
				'date'     => $date,
				'bookings' => $created[ $date ],
				'received' => $received[ $date ],
			];
		}

		return [
			'period' => [
				'range' => $this->rangeName( $range, $from, $to ),
				'start' => $period->startDate(),
				'end'   => $period->endDate(),
				'days'  => $period->dayCount(),
			],
			'days'   => $days,
			'totals' => [
				'bookings' => array_sum( $created ),
				'received' => array_sum( $received ),
			],
		];
	}

	/**
	 * Get the name of the range that applies.
	 *
	 * @since 1.0.0
	 *
	 * @param string|null $range One of RANGES or 'custom'; null or '' takes it from the dates.
	 * @param string|null $from  First business-local date, Y-m-d.
	 * @param string|null $to    Last business-local date, Y-m-d.
	 * @return string
	 */
	private function rangeName( ?string $range, ?string $from, ?string $to ): string {
		return ( $range === null || $range === '' ) && $from && $to ? 'custom' : ( $range ?: 'last_7_days' );
	}

	/**
	 * Get the period of the statistics.
	 *
	 * @since 1.0.0
	 *
	 * @param string|null            $range One of RANGES or 'custom'; null or '' takes it from the dates.
	 * @param string|null            $from  First business-local date, Y-m-d.
	 * @param string|null            $to    Last business-local date, Y-m-d.
	 * @param DateTimeImmutable|null $now   Moment to count as now, null for the current time.
	 * @return Period
	 * @throws ValidationException
	 */
	private function statisticsPeriod( ?string $range, ?string $from, ?string $to, ?DateTimeImmutable $now ): Period {
		$name = $this->rangeName( $range, $from, $to );

		if ( $name !== 'custom' && ! in_array( $name, self::RANGES, true ) ) {
			throw new ValidationException( esc_html__( 'Unknown statistics range.', 'solo-booking' ) );
		}

		if ( $name !== 'custom' ) {
			return Period::preset( $name, $this->tz, $now );
		}

		if ( ! $from || ! $to ) {
			throw new ValidationException( esc_html__( 'Choose a start and an end date.', 'solo-booking' ) );
		}

		$period = $this->period( $from, $to );
		$today  = Period::preset( 'today', $this->tz, $now )->startDate();

		if ( $period->endDate() > $today ) {
			throw new ValidationException( esc_html__( 'The period cannot end in the future.', 'solo-booking' ) );
		}

		return $period;
	}

	/**
	 * Get a period from two dates.
	 *
	 * @since 1.0.0
	 *
	 * @param string $from First business-local date, Y-m-d.
	 * @param string $to   Last business-local date, Y-m-d.
	 * @return Period
	 * @throws ValidationException
	 */
	private function period( string $from, string $to ): Period {
		try {
			return Period::between( $from, $to, $this->tz );
		} catch ( InvalidArgumentException $e ) {
			throw new ValidationException( esc_html( $this->periodMessage( $e ) ) );
		}
	}

	/**
	 * Get the translated reason a period was refused.
	 *
	 * @since 1.0.0
	 *
	 * @param InvalidArgumentException $e The exception, when there is one.
	 * @return string
	 */
	private function periodMessage( InvalidArgumentException $e ): string {
		switch ( $e->getMessage() ) {
			case Period::ENDS_BEFORE_START:
				return __( 'The end date is before the start date.', 'solo-booking' );
			case Period::TOO_LONG:
				return __( 'The period is too long.', 'solo-booking' );
			default:
				return __( 'Enter valid dates.', 'solo-booking' );
		}
	}

	/**
	 * Get who the dashboard greets.
	 *
	 * @since 1.0.0
	 *
	 * @return array
	 */
	private function owner(): array {
		return [
			'name'          => BusinessProfile::ownerName(),
			'business_name' => BusinessProfile::name(),
		];
	}

	/**
	 * Load the service and payment of bookings.
	 *
	 * @since 1.0.0
	 *
	 * @param Booking[] $bookings The bookings.
	 * @return Booking[] The same bookings.
	 */
	private function withDetails( array $bookings ): array {
		Booking::loadRelations( $bookings, [ 'bookingType', 'payment' ] );

		return $bookings;
	}
}
