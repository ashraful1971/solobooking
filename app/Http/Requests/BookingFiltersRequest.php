<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\BookingStatus;
use Techimium\SoloBooking\App\DTOs\BookingFilters;
use Techimium\SoloBooking\App\DTOs\Pagination;
use Techimium\SoloBooking\App\Services\Schedule\TimezoneService;
use Techimium\SoloBooking\App\Support\Period;
use Techimium\SoloBooking\Core\Http\FormRequest;
use function Techimium\SoloBooking\app;

/**
 * The admin agenda's filters and page.
 *
 * @since 1.0.0
 */
class BookingFiltersRequest extends FormRequest {

	/**
	 * Get the translated field names used in validation messages.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,string>
	 */
	public function labels(): array {
		return [
			'view'            => __( 'View', 'solo-booking' ),
			'status'          => __( 'Status', 'solo-booking' ),
			'search'          => __( 'Search', 'solo-booking' ),
			'booking_type_id' => __( 'Service', 'solo-booking' ),
			'date'            => __( 'Date', 'solo-booking' ),
			'page'            => __( 'Page', 'solo-booking' ),
			'per_page'        => __( 'Per page', 'solo-booking' ),
			'locate'          => __( 'Booking', 'solo-booking' ),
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
			'view'            => [ 'nullable', 'in:' . implode( ',', BookingFilters::VIEWS ) ],
			'status'          => [ 'nullable', 'in:all,' . implode( ',', BookingStatus::ALL ) ],
			'search'          => [ 'nullable', 'max:200' ],
			'booking_type_id' => [ 'nullable', 'integer' ],
			'date'            => [ 'nullable', 'date' ],
			'page'            => [ 'nullable', 'integer' ],
			'per_page'        => [ 'nullable', 'integer', 'min:1' ],
			'locate'          => [ 'nullable', 'integer' ],
		];
	}

	/**
	 * Get the filters, with the current time fixed once for the whole request.
	 *
	 * @since 1.0.0
	 *
	 * @return BookingFilters
	 */
	public function toDto(): BookingFilters {
		$status = $this->string( 'status', 'all' );
		$typeId = $this->integer( 'booking_type_id' );
		$date   = $this->string( 'date' );

		return new BookingFilters(
			$this->string( 'view', 'all' ),
			$status === 'all' ? null : $status,
			$this->string( 'search' ),
			$typeId > 0 ? $typeId : null,
			$date === '' ? null : Period::between( $date, $date, app( TimezoneService::class ) ),
			gmdate( 'Y-m-d H:i:s' )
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
		return new Pagination( $this->integer( 'page', 1 ), $this->integer( 'per_page' ) );
	}

	/**
	 * Get the booking whose page to open instead of the requested page.
	 *
	 * @since 1.0.0
	 *
	 * @return int|null
	 */
	public function locate(): ?int {
		$id = $this->integer( 'locate' );

		return $id > 0 ? $id : null;
	}
}
