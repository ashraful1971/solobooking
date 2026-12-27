<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\DTOs\BookingTypeFilters;
use Techimium\SoloBooking\App\DTOs\Pagination;
use Techimium\SoloBooking\Core\Http\FormRequest;

/**
 * The service list's filters and page. An unknown order or page falls back instead of failing.
 *
 * @since 1.0.0
 */
class BookingTypeListRequest extends FormRequest {

	/**
	 * Get the translated field names used in validation messages.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,string>
	 */
	public function labels(): array {
		return [
			'status'    => __( 'Status', 'solo-booking' ),
			'search'    => __( 'Search', 'solo-booking' ),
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
			'status'    => [ 'nullable', 'in:all,active,hidden' ],
			'search'    => [ 'nullable', 'max:100' ],
			'direction' => [ 'nullable' ],
			'page'      => [ 'nullable' ],
			'per_page'  => [ 'nullable' ],
		];
	}

	/**
	 * Get the filters.
	 *
	 * @since 1.0.0
	 *
	 * @return BookingTypeFilters
	 */
	public function toDto(): BookingTypeFilters {
		return new BookingTypeFilters(
			$this->string( 'status', 'all' ),
			$this->string( 'search' ),
			strtolower( $this->string( 'direction' ) ) === 'desc' ? 'desc' : 'asc'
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
}
