<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Payment;

defined( 'ABSPATH' ) || exit;

use InvalidArgumentException;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\DTOs\Pagination;
use Techimium\SoloBooking\App\DTOs\PaymentFilters;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Services\Schedule\TimezoneService;
use Techimium\SoloBooking\App\Support\Period;
use Techimium\SoloBooking\App\Support\Series;
use Techimium\SoloBooking\Core\Database\QueryBuilder;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;

/**
 * The Payments screen: one filtered query shared by the list and its export, and whole-period
 * figures for the summary. Filters come from PaymentFiltersRequest.
 *
 * @since 1.0.0
 */
class PaymentReport {

	/**
	 * Cash payments listed in the summary.
	 *
	 * @since 1.0.0
	 */
	private const CASH_ITEMS = 2;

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
	 * @param TimezoneService $tz Knows the business timezone.
	 */
	public function __construct( TimezoneService $tz ) {
		$this->tz = $tz;
	}

	/**
	 * A preset, `all` (first payment through today, uncapped) or a custom range.
	 *
	 * @since 1.0.0
	 *
	 * @param PaymentFilters $filters What to include.
	 * @return Period
	 * @throws ValidationException
	 */
	public function period( PaymentFilters $filters ): Period {
		try {
			if ( 'all' === $filters->period ) {
				$today = Period::preset( 'today', $this->tz )->startDate();
				$first = Payment::query()->selectRaw( 'MIN(COALESCE(paid_at, created_at)) AS first_at' )->first();
				$start = $first && $first->first_at ? $this->tz->utcToLocal( (string) $first->first_at, 'Y-m-d' ) : null;

				return Period::between( null === $start || $start > $today ? $today : $start, $today, $this->tz, PHP_INT_MAX );
			}

			return Period::fromInput( $filters->period, $filters->from, $filters->to, $this->tz );
		} catch ( InvalidArgumentException $e ) {
			throw new ValidationException( esc_html__( 'Choose a valid date range.', 'solo-booking' ) );
		}
	}

	/**
	 * The list's match, in its order; the export walks the same query.
	 *
	 * @since 1.0.0
	 *
	 * @param PaymentFilters $filters What to include.
	 * @param Period         $period  Business-local days to cover.
	 * @return QueryBuilder
	 */
	public function query( PaymentFilters $filters, Period $period ): QueryBuilder {
		return Payment::query()
			->forList()
			->inPeriod( $period )
			->state( $filters->status )
			->method( $filters->method )
			->matching( $filters->search )
			->sortBy( $filters->sort, $filters->direction );
	}

	/**
	 * Get a page of payments.
	 *
	 * @since 1.0.0
	 *
	 * @param PaymentFilters $filters    What to include.
	 * @param Pagination     $pagination Which page to return.
	 * @return array
	 * @throws ValidationException
	 */
	public function list( PaymentFilters $filters, Pagination $pagination ): array {
		$period = $this->period( $filters );
		$page   = $this->query( $filters, $period )
			->paginate( $pagination->page, $pagination->perPage );

		$page['results'] = $this->withServices( $page['results'] );
		$page['today']   = Period::preset( 'today', $this->tz )->startDate();

		return $page;
	}

	/**
	 * Whole-period figures; the list's status, method and search filters do not apply.
	 *
	 * @since 1.0.0
	 *
	 * @param PaymentFilters $filters What to include.
	 * @return array
	 * @throws ValidationException
	 */
	public function summary( PaymentFilters $filters ): array {
		$period   = $this->period( $filters );
		$received = Payment::query()->receivedIn( $period )
			->select( [ 'method', 'status', 'amount', 'refunded_amount', 'paid_at', 'created_at' ] )
			->get();
		$methods  = [
			PaymentMethod::STRIPE => [
				'amount' => 0,
				'count'  => 0,
			],
			PaymentMethod::CASH   => [
				'amount' => 0,
				'count'  => 0,
			],
		];
		foreach ( $received as $payment ) {
			if ( isset( $methods[ $payment->method ] ) ) {
				$methods[ $payment->method ]['amount'] += $payment->netAmount();
				++$methods[ $payment->method ]['count'];
			}
		}

		$byDay    = Series::byDay(
			$period,
			$received,
			static fn ( Payment $payment ) => $payment->paid_at ?? $payment->created_at,
			static fn ( Payment $payment ) => $payment->netAmount()
		);
		$statuses = Payment::query()->inPeriod( $period )->countBy( 'status' );
		$pending  = Payment::query()->inPeriod( $period )->state( 'pending' )->count();
		$cash     = Payment::query()->forList()->inPeriod( $period )->cashToCollect( gmdate( 'Y-m-d H:i:s' ) )
			->orderBy( 'appointment_utc', 'ASC' )->orderBy( 'id', 'ASC' )->get();

		return [
			'period'          => [
				'start' => $period->startDate(),
				'end'   => $period->endDate(),
				'days'  => $period->dayCount(),
				'today' => Period::preset( 'today', $this->tz )->startDate(),
			],
			'has_any'         => Payment::query()->exists(),
			'received'        => [
				'amount' => array_sum( $byDay ),
				'count'  => count( $received ),
			],
			'methods'         => $methods,
			'chart'           => Series::buckets( $byDay ),
			'counts'          => [
				'all'       => array_sum( $statuses ),
				'completed' => $statuses[ PaymentStatus::COMPLETED ] ?? 0,
				'pending'   => $pending,
				'refunded'  => $statuses[ PaymentStatus::REFUNDED ] ?? 0,
				'rejected'  => $statuses[ PaymentStatus::REJECTED ] ?? 0,
				'closed'    => ( $statuses[ PaymentStatus::PENDING ] ?? 0 ) - $pending,
			],
			'cash_to_collect' => [
				'amount' => array_sum( array_map( static fn ( Payment $payment ) => (int) $payment->amount, $cash ) ),
				'count'  => count( $cash ),
				'items'  => $this->withServices( array_slice( $cash, 0, self::CASH_ITEMS ) ),
			],
		];
	}

	/**
	 * Load what a row shows from each payment's booking.
	 *
	 * @since 1.0.0
	 *
	 * @param Payment[] $payments The payments.
	 * @return Payment[] The same payments.
	 */
	public function withServices( array $payments ): array {
		$bookings = array_values( array_filter( array_map( static fn ( Payment $payment ) => $payment->booking, $payments ) ) );
		Booking::loadRelations( $bookings, [ 'bookingType' ] );

		return $payments;
	}
}
