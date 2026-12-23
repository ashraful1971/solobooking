<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Support\Period;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;
use Techimium\SoloBooking\Core\Http\FormRequest;

/** Filters shared by the payments list, summary and export, plus the list's paging and order. */
class PaymentFiltersRequest extends FormRequest {

	public const DEFAULT_PER_PAGE = 10;
	public const MAX_PER_PAGE     = 100;

	public const PERIODS = array( 'today', 'last_7_days', 'last_30_days', 'this_month', 'last_month', 'all' );

	public function labels(): array {
		return array(
			'period' => __( 'Period', 'solo-booking' ),
			'from'   => __( 'Start date', 'solo-booking' ),
			'to'     => __( 'End date', 'solo-booking' ),
			'status' => __( 'Status', 'solo-booking' ),
			'method' => __( 'Method', 'solo-booking' ),
			'search' => __( 'Search', 'solo-booking' ),
		);
	}

	public function rules(): array {
		return array(
			'period' => array( 'nullable', 'in:' . implode( ',', self::PERIODS ) ),
			'from'   => array( 'nullable', 'date' ),
			'to'     => array( 'nullable', 'date' ),
			'status' => array( 'nullable', 'in:all,' . implode( ',', Payment::STATES ) ),
			'method' => array( 'nullable', 'in:stripe,cash' ),
			'search' => array( 'nullable', 'max:100' ),
		);
	}

	/**
	 * @return array{period:?string, from:?string, to:?string, status:string, method:string, search:string}
	 * @throws ValidationException
	 */
	public function filters( array $data ): array {
		$valid  = $this->validate( $data );
		$period = (string) ( $valid['period'] ?? '' );
		$from   = (string) ( $valid['from'] ?? '' );
		$to     = (string) ( $valid['to'] ?? '' );
		$status = (string) ( $valid['status'] ?? '' );

		if ( '' === $period && ( '' !== $from || '' !== $to ) ) {
			$this->assertRange( $from, $to );
		}

		return array(
			'period' => '' === $period ? null : $period,
			'from'   => '' === $period && '' !== $from ? $from : null,
			'to'     => '' === $period && '' !== $to ? $to : null,
			'status' => 'all' === $status ? '' : $status,
			'method' => (string) ( $valid['method'] ?? '' ),
			'search' => trim( (string) ( $valid['search'] ?? '' ) ),
		);
	}

	/**
	 * Lenient paging and order: out-of-range or unknown values fall back instead of failing.
	 *
	 * @return array{page:int, per_page:int, sort:string, direction:string}
	 */
	public function listing( array $data ): array {
		$perPage   = is_numeric( $data['per_page'] ?? null ) ? (int) $data['per_page'] : self::DEFAULT_PER_PAGE;
		$sort      = (string) ( $data['sort'] ?? '' );

		return array(
			'page'      => is_numeric( $data['page'] ?? null ) ? max( 1, (int) $data['page'] ) : 1,
			'per_page'  => max( 1, min( self::MAX_PER_PAGE, $perPage ) ),
			'sort'      => array_key_exists( $sort, Payment::sortable() ) ? $sort : 'date',
			'direction' => 'asc' === strtolower( (string) ( $data['direction'] ?? '' ) ) ? 'asc' : 'desc',
		);
	}

	/** @throws ValidationException */
	private function assertRange( string $from, string $to ): void {
		if ( '' === $from || '' === $to ) {
			throw new ValidationException( esc_html__( 'Choose a start and an end date.', 'solo-booking' ) );
		}

		if ( $to < $from ) {
			throw new ValidationException( esc_html__( 'Choose an end date on or after the start date.', 'solo-booking' ) );
		}

		if ( (int) ( new DateTimeImmutable( $from ) )->diff( new DateTimeImmutable( $to ) )->days + 1 > Period::MAX_DAYS ) {
			throw new ValidationException( esc_html__( 'Choose a range of up to 366 days.', 'solo-booking' ) );
		}
	}
}
