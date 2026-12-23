<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use DateTimeImmutable;
use Techimium\SoloBooking\App\Constants\PaymentMethod;
use Techimium\SoloBooking\App\DTOs\Pagination;
use Techimium\SoloBooking\App\DTOs\PaymentFilters;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\App\Support\Period;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;
use Techimium\SoloBooking\Core\Http\FormRequest;

/**
 * The Payments screen's filters, order and page. An unknown order or page falls back instead of failing.
 *
 * @since 1.0.0
 */
class PaymentFiltersRequest extends FormRequest {

	/**
	 * Presets the period filter offers.
	 *
	 * @since 1.0.0
	 */
	public const PERIODS = [ 'today', 'last_7_days', 'last_30_days', 'this_month', 'last_month', 'all' ];

	/**
	 * Get the translated field names used in validation messages.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,string>
	 */
	public function labels(): array {
		return [
			'period'    => __( 'Period', 'solo-booking' ),
			'from'      => __( 'Start date', 'solo-booking' ),
			'to'        => __( 'End date', 'solo-booking' ),
			'status'    => __( 'Status', 'solo-booking' ),
			'method'    => __( 'Method', 'solo-booking' ),
			'search'    => __( 'Search', 'solo-booking' ),
			'sort'      => __( 'Sort', 'solo-booking' ),
			'direction' => __( 'Direction', 'solo-booking' ),
			'page'      => __( 'Page', 'solo-booking' ),
			'per_page'  => __( 'Per page', 'solo-booking' ),
		];
	}

	/**
	 * Get the validation rules.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,string[]>
	 */
	public function rules(): array {
		return [
			'period'    => [ 'nullable', 'in:' . implode( ',', self::PERIODS ) ],
			'from'      => [ 'nullable', 'date' ],
			'to'        => [ 'nullable', 'date' ],
			'status'    => [ 'nullable', 'in:all,' . implode( ',', Payment::STATES ) ],
			'method'    => [ 'nullable', 'in:' . PaymentMethod::STRIPE . ',' . PaymentMethod::CASH ],
			'search'    => [ 'nullable', 'max:100' ],
			'sort'      => [ 'nullable' ],
			'direction' => [ 'nullable' ],
			'page'      => [ 'nullable' ],
			'per_page'  => [ 'nullable' ],
		];
	}

	/**
	 * Get the filters. A preset wins over a custom range.
	 *
	 * @since 1.0.0
	 *
	 * @return PaymentFilters
	 */
	public function toDto(): PaymentFilters {
		$custom = ! $this->isPreset();
		$status = $this->string( 'status', 'all' );
		$sort   = $this->string( 'sort' );

		return new PaymentFilters(
			$custom ? null : $this->string( 'period' ),
			$custom ? ( $this->string( 'from' ) ?: null ) : null,
			$custom ? ( $this->string( 'to' ) ?: null ) : null,
			'all' === $status ? '' : $status,
			$this->string( 'method' ),
			$this->string( 'search' ),
			array_key_exists( $sort, Payment::sortable() ) ? $sort : 'date',
			'asc' === strtolower( $this->string( 'direction' ) ) ? 'asc' : 'desc'
		);
	}

	/**
	 * Get the page to show.
	 *
	 * @since 1.0.0
	 *
	 * @return Pagination
	 */
	public function pagination(): Pagination {
		return new Pagination( $this->integer( 'page', 1 ), max( 1, $this->integer( 'per_page', Pagination::DEFAULT_PER_PAGE ) ) );
	}

	/**
	 * Check a custom range.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 * @throws ValidationException When it is incomplete, reversed or too long.
	 */
	protected function passedValidation(): void {
		$from = $this->string( 'from' );
		$to   = $this->string( 'to' );

		if ( $this->isPreset() || ( '' === $from && '' === $to ) ) {
			return;
		}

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

	/**
	 * Tell whether a preset period was chosen.
	 *
	 * @since 1.0.0
	 *
	 * @return bool
	 */
	private function isPreset(): bool {
		return '' !== $this->string( 'period' );
	}
}
