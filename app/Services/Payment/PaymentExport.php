<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Payment;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\Constants\PaymentStatus;
use Techimium\SoloBooking\App\DTOs\PaymentFilters;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Services\Schedule\TimezoneService;
use Techimium\SoloBooking\App\Support\BusinessProfile;
use Techimium\SoloBooking\App\Support\Money;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;
use Techimium\SoloBooking\Core\Support\Csv;

/** The payments CSV: every payment the list matches, in its order. */
class PaymentExport {

	/** Rows read per query. */
	private const CHUNK = 500;

	/** Runs the query the list uses. */
	private PaymentReport $report;

	/** Converts payment times to the business timezone. */
	private TimezoneService $tz;

	/** Constructor. */
	public function __construct( PaymentReport $report, TimezoneService $tz ) {
		$this->report = $report;
		$this->tz     = $tz;
	}

	/**
	 * Build the file.
	 *
	 * @return array{filename: string, csv: string, count: int}
	 * @throws ValidationException When the period is not valid.
	 */
	public function csv( PaymentFilters $filters ): array {
		$currency = BusinessProfile::currency();
		$rows     = [];

		$this->report->query( $filters, $this->report->period( $filters ) )->chunk(
			self::CHUNK,
			function ( array $payments ) use ( &$rows, $currency ) {
				foreach ( $this->report->withServices( $payments ) as $payment ) {
					$rows[] = $this->row( $payment, $currency );
				}
			}
		);

		return [
			'filename' => 'solo-booking-payments-' . gmdate( 'Y-m-d' ) . '.csv',
			'csv'      => Csv::build( $this->header(), $rows ),
			'count'    => count( $rows ),
		];
	}

	/**
	 * Build the cells of one payment.
	 *
	 * @return array<int,int|string|null>
	 */
	private function row( Payment $payment, string $currency ): array {
		$booking = $payment->booking;

		return [
			$payment->reference(),
			(string) $payment->transaction_id,
			$booking ? $booking->name : '',
			$booking ? $booking->email : '',
			$booking && $booking->bookingType ? $booking->bookingType->name : '',
			$this->tz->utcToLocal( $payment->occurredAt(), 'Y-m-d' ),
			PaymentMethod::STRIPE === $payment->method ? __( 'Card', 'solo-booking' ) : __( 'Cash', 'solo-booking' ),
			$payment->isDeposit() ? __( 'Deposit', 'solo-booking' ) : __( 'Full payment', 'solo-booking' ),
			$this->stateLabel( $payment->displayState() ),
			$currency,
			Money::toDecimal( (int) $payment->amount ),
			Money::toDecimal( (int) $payment->refunded_amount ),
			Money::toDecimal( $payment->netAmount() ),
		];
	}

	/**
	 * Get the column titles.
	 *
	 * @return string[]
	 */
	private function header(): array {
		return [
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
		];
	}

	/** Get the translated name of a display state. */
	private function stateLabel( string $state ): string {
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
