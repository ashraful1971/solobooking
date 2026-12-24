<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\DTOs\ClientFilters;
use Techimium\SoloBooking\App\DTOs\Pagination;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\Core\Http\FormRequest;

/**
 * The client directory's filters, order and page.
 *
 * @since 1.0.0
 */
class ClientListRequest extends FormRequest {

	/**
	 * Get the translated field names used in validation messages.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,string>
	 */
	public function labels(): array {
		return [
			'page'      => __( 'Page', 'solo-booking' ),
			'per_page'  => __( 'Per page', 'solo-booking' ),
			'search'    => __( 'Search', 'solo-booking' ),
			'filter'    => __( 'Filter', 'solo-booking' ),
			'sort'      => __( 'Sort', 'solo-booking' ),
			'direction' => __( 'Direction', 'solo-booking' ),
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
			'page'      => [ 'nullable', 'integer', 'min:1' ],
			'per_page'  => [ 'nullable', 'integer', 'min:1', 'max:' . Pagination::MAX_PER_PAGE ],
			'search'    => [ 'nullable', 'max:100' ],
			'filter'    => [ 'nullable', 'in:all,returning,unbooked' ],
			'sort'      => [ 'nullable', 'in:' . implode( ',', array_keys( Booking::CLIENT_SORTABLE ) ) ],
			'direction' => [ 'nullable', 'in:asc,desc' ],
		];
	}

	/**
	 * Get the filters.
	 *
	 * @since 1.0.0
	 *
	 * @return ClientFilters
	 */
	public function toDto(): ClientFilters {
		return new ClientFilters(
			$this->string( 'search' ),
			$this->string( 'filter', 'all' ),
			$this->string( 'sort', 'next' ),
			$this->string( 'direction', 'asc' )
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
