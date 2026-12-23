<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Payment;

defined( 'ABSPATH' ) || exit;

use InvalidArgumentException;
use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Services\Schedule\TimezoneService;
use Techimium\SoloBooking\App\Support\BusinessProfile;
use Techimium\SoloBooking\App\Support\Money;
use Techimium\SoloBooking\App\Support\Period;
use Techimium\SoloBooking\App\Support\Series;
use Techimium\SoloBooking\Core\Database\QueryBuilder;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;
use Techimium\SoloBooking\Core\Support\Csv;

/**
 * The Payments screen: one filtered query shared by the list and its export, and whole-period
 * figures for the summary. Filters come from PaymentFiltersRequest.
 */
class PaymentReport {

	private const CHUNK = 500;

	private const CASH_ITEMS = 2;

	private TimezoneService $tz;

	public function __construct( TimezoneService $tz ) {
		$this->tz = $tz;
	}

	/**
	 * A preset, `all` (first payment through today, uncapped) or a custom range.
	 *
	 * @throws ValidationException
	 */
	public function period( array $filters ): Period {
		try {
			if ( 'all' === $filters['period'] ) {
				$today = Period::preset( 'today', $this->tz )->startDate();
				$first = Payment::query()->select_raw( 'MIN(COALESCE(paid_at, created_at)) AS first_at' )->first();
				$start = $first && $first->first_at ? $this->tz->utcToLocal( (string) $first->first_at, 'Y-m-d' ) : null;

				return Period::between( null === $start || $start > $today ? $today : $start, $today, $this->tz, PHP_INT_MAX );
			}

			return Period::fromInput( $filters['period'], $filters['from'], $filters['to'], $this->tz );
		} catch ( InvalidArgumentException $e ) {
			throw new ValidationException( esc_html__( 'Choose a valid date range.', 'solo-booking' ) );
		}
	}

	/** The list's match, in its order; the export walks the same query. */
	public function query( array $filters, Period $period, string $sort, string $direction ): QueryBuilder {
		return Payment::query()
			->forList()
			->inPeriod( $period )
			->state( $filters['status'] )
			->method( $filters['method'] )
			->matching( $filters['search'] )
			->sort_by( $sort, $direction );
	}

	/** @throws ValidationException */
	public function list( array $filters, array $listing ): array {
		$period = $this->period( $filters );
		$page   = $this->query( $filters, $period, $listing['sort'], $listing['direction'] )
			->paginate( $listing['page'], $listing['per_page'] );

		$page['results'] = $this->present( $page['results'] );
		$page['today']   = Period::preset( 'today', $this->tz )->startDate();

		return $page;
	}

	/**
	 * Whole-period figures; the list's status, method and search filters do not apply.
	 *
	 * @throws ValidationException
	 */
	public function summary( array $filters ): array {
		$period   = $this->period( $filters );
		$received = Payment::query()->receivedIn( $period )
			->select( array( 'method', 'status', 'amount', 'refunded_amount', 'paid_at', 'created_at' ) )
			->get();
		$methods  = array(
			PaymentMethod::STRIPE => array(
				'amount' => 0,
				'count'  => 0,
			),
			PaymentMethod::CASH   => array(
				'amount' => 0,
				'count'  => 0,
			),
		);
		foreach ( $received as $payment ) {
			if ( isset( $methods[ $payment->method ] ) ) {
				$methods[ $payment->method ]['amount'] += $payment->netAmount();
				++$methods[ $payment->method ]['count'];
			}
		}

		$byDay   = Series::byDay(
			$period,
			$received,
			static fn ( Payment $payment ) => $payment->paid_at ?? $payment->created_at,
			static fn ( Payment $payment ) => $payment->netAmount()
		);
		$statuses = Payment::query()->inPeriod( $period )->countBy( 'status' );
		$pending  = Payment::query()->inPeriod( $period )->state( 'pending' )->count();
		$cash     = Payment::query()->forList()->inPeriod( $period )->cashToCollect( gmdate( 'Y-m-d H:i:s' ) )
			->order_by( 'appointment_utc', 'ASC' )->order_by( 'id', 'ASC' )->get();

		return array(
			'period'          => array(
				'start' => $period->startDate(),
				'end'   => $period->endDate(),
				'days'  => $period->dayCount(),
				'today' => Period::preset( 'today', $this->tz )->startDate(),
			),
			'has_any'         => Payment::query()->exists(),
			'received'        => array(
				'amount' => array_sum( $byDay ),
				'count'  => count( $received ),
			),
			'methods'         => $methods,
			'chart'           => Series::buckets( $byDay ),
			'counts'          => array(
				'all'       => array_sum( $statuses ),
				'completed' => $statuses[ PaymentStatus::COMPLETED ] ?? 0,
				'pending'   => $pending,
				'refunded'  => $statuses[ PaymentStatus::REFUNDED ] ?? 0,
				'rejected'  => $statuses[ PaymentStatus::REJECTED ] ?? 0,
				'closed'    => ( $statuses[ PaymentStatus::PENDING ] ?? 0 ) - $pending,
			),
			'cash_to_collect' => array(
				'amount' => array_sum( array_map( static fn ( Payment $payment ) => (int) $payment->amount, $cash ) ),
				'count'  => count( $cash ),
				'items'  => $this->present( array_slice( $cash, 0, self::CASH_ITEMS ) ),
			),
		);
	}

	/**
	 * Every matching payment in the list's order, spreadsheet-safe.
	 *
	 * @return array{filename:string, csv:string, count:int}
	 * @throws ValidationException
	 */
	public function export( array $filters, array $listing ): array {
		$period   = $this->period( $filters );
		$currency = BusinessProfile::currency();
		$rows     = array();

		$this->query( $filters, $period, $listing['sort'], $listing['direction'] )->chunk(
			self::CHUNK,
			function ( array $payments ) use ( &$rows, $currency ) {
				foreach ( $this->present( $payments ) as $payment ) {
					$rows[] = $this->csvRow( $payment, $currency );
				}
			}
		);

		return array(
			'filename' => 'solo-booking-payments-' . gmdate( 'Y-m-d' ) . '.csv',
			'csv'      => Csv::build( $this->csvHeader(), $rows ),
			'count'    => count( $rows ),
		);
	}

	/**
	 * Rows as the screen shows them; never the gateway payload in `data`.
	 *
	 * @param Payment[] $payments
	 * @return array[]
	 */
	public function present( array $payments ): array {
		$bookings = array_values( array_filter( array_map( static fn ( Payment $payment ) => $payment->booking, $payments ) ) );
		Booking::loadRelations( $bookings, array( 'bookingType' ) );

		return array_map( array( $this, 'presentOne' ), $payments );
	}

	private function presentOne( Payment $payment ): array {
		$booking  = $payment->booking;
		$occurred = (string) ( $payment->paid_at ?? $payment->created_at );

		return array(
			'id'              => $payment->id,
			'amount'          => (int) $payment->amount,
			'refunded_amount' => (int) $payment->refunded_amount,
			'received_amount' => $payment->netAmount(),
			'method'          => $payment->method,
			'status'          => $payment->status,
			'state'           => $payment->displayState(),
			'transaction_id'  => $payment->transaction_id,
			'reference'       => $payment->transaction_id ? (string) $payment->transaction_id : 'P-' . $payment->id,
			'paid_at'         => $payment->paid_at,
			'created_at'      => $payment->created_at,
			'occurred_at'     => $occurred,
			'occurred_local'  => $this->tz->utcToLocal( $occurred ),
			'is_deposit'      => null !== $booking && (int) $payment->amount < (int) $booking->amount,
			'can_mark_paid'   => null !== $booking
				&& ! BookingStatus::isTerminal( (string) $booking->status )
				&& PaymentStatus::PENDING === $payment->status
				&& PaymentMethod::CASH === $payment->method,
			'booking'         => null === $booking ? null : array(
				'id'              => $booking->id,
				'name'            => $booking->name,
				'email'           => $booking->email,
				'phone'           => $booking->phone,
				'status'          => $booking->status,
				'amount'          => (int) $booking->amount,
				'paid_amount'     => (int) $booking->paid_amount,
				'start_local'     => $booking->start_local,
				'end_local'       => $booking->end_local,
				'booking_type_id' => $booking->booking_type_id,
				'service'         => $booking->bookingType ? $booking->bookingType->name : null,
			),
		);
	}

	/** @return array<int,int|string|null> */
	private function csvRow( array $payment, string $currency ): array {
		$booking = $payment['booking'];

		return array(
			$payment['reference'],
			(string) $payment['transaction_id'],
			$booking ? $booking['name'] : '',
			$booking ? $booking['email'] : '',
			$booking ? (string) $booking['service'] : '',
			substr( (string) $payment['occurred_local'], 0, 10 ),
			PaymentMethod::STRIPE === $payment['method'] ? __( 'Card', 'solo-booking' ) : __( 'Cash', 'solo-booking' ),
			$payment['is_deposit'] ? __( 'Deposit', 'solo-booking' ) : __( 'Full payment', 'solo-booking' ),
			self::stateLabel( $payment['state'] ),
			$currency,
			Money::toDecimal( $payment['amount'] ),
			Money::toDecimal( $payment['refunded_amount'] ),
			Money::toDecimal( $payment['received_amount'] ),
		);
	}

	/** @return string[] */
	private function csvHeader(): array {
		return array(
			__( 'Reference', 'solo-booking' ),
			__( 'Transaction ID', 'solo-booking' ),
			__( 'Client', 'solo-booking' ),
			__( 'Email', 'solo-booking' ),
			__( 'Service', 'solo-booking' ),
			__( 'Payment date', 'solo-booking' ),
			__( 'Method', 'solo-booking' ),
			__( 'Type', 'solo-booking' ),
			__( 'Status', 'solo-booking' ),
			__( 'Currency', 'solo-booking' ),
			__( 'Amount', 'solo-booking' ),
			__( 'Refunded', 'solo-booking' ),
			__( 'Received', 'solo-booking' ),
		);
	}

	private static function stateLabel( string $state ): string {
		switch ( $state ) {
			case PaymentStatus::COMPLETED:
				return __( 'Paid', 'solo-booking' );
			case PaymentStatus::PENDING:
				return __( 'Pending', 'solo-booking' );
			case PaymentStatus::REFUNDED:
				return __( 'Refunded', 'solo-booking' );
			case PaymentStatus::REJECTED:
				return __( 'Failed', 'solo-booking' );
			default:
				return __( 'Closed', 'solo-booking' );
		}
	}
}
