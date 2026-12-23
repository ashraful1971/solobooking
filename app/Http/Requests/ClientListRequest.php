<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\Core\Http\FormRequest;

class ClientListRequest extends FormRequest {

	public const DEFAULT_PER_PAGE = 10;
	public const MAX_PER_PAGE     = 100;

	public function labels(): array {
		return array(
			'page'      => __( 'Page', 'solo-booking' ),
			'per_page'  => __( 'Per page', 'solo-booking' ),
			'search'    => __( 'Search', 'solo-booking' ),
			'filter'    => __( 'Filter', 'solo-booking' ),
			'sort'      => __( 'Sort', 'solo-booking' ),
			'direction' => __( 'Direction', 'solo-booking' ),
		);
	}

	public function rules(): array {
		return array(
			'page'      => array( 'nullable', 'integer', 'min:1' ),
			'per_page'  => array( 'nullable', 'integer', 'min:1', 'max:' . self::MAX_PER_PAGE ),
			'search'    => array( 'nullable', 'max:100' ),
			'filter'    => array( 'nullable', 'in:all,returning,unbooked' ),
			'sort'      => array( 'nullable', 'in:' . implode( ',', array_keys( Booking::CLIENT_SORTABLE ) ) ),
			'direction' => array( 'nullable', 'in:asc,desc' ),
		);
	}

	/**
	 * @return array{page:int, per_page:int, search:string, filter:string, sort:string, direction:string}
	 * @throws \Techimium\SoloBooking\Core\Exceptions\ValidationException
	 */
	public function validate( array $data ): array {
		$valid = parent::validate( $data );

		return array(
			'page'      => max( 1, (int) ( $valid['page'] ?? 1 ) ),
			'per_page'  => (int) ( $valid['per_page'] ?? 0 ) ?: self::DEFAULT_PER_PAGE,
			'search'    => trim( (string) ( $valid['search'] ?? '' ) ),
			'filter'    => (string) ( $valid['filter'] ?? '' ) ?: 'all',
			'sort'      => (string) ( $valid['sort'] ?? '' ) ?: 'next',
			'direction' => (string) ( $valid['direction'] ?? '' ) ?: 'asc',
		);
	}
}
