<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Http\FormRequest;

class BookingTypeListRequest extends FormRequest {

	public const DEFAULT_PER_PAGE = 10;
	public const MAX_PER_PAGE     = 100;

	public function labels(): array {
		return array(
			'status' => __( 'Status', 'solo-booking' ),
			'search' => __( 'Search', 'solo-booking' ),
		);
	}

	public function rules(): array {
		return array(
			'status' => array( 'nullable', 'in:all,active,hidden' ),
			'search' => array( 'nullable', 'max:100' ),
		);
	}

	/**
	 * @return array{status:string,search:string,sort:string,direction:string,page:int,per_page:int}
	 * @throws \Techimium\SoloBooking\Core\Exceptions\ValidationException
	 */
	public function validate( array $data ): array {
		$valid = parent::validate( $data );

		$perPage = (int) ( $data['per_page'] ?? 0 );

		return array(
			'status'    => (string) ( $valid['status'] ?? 'all' ) ?: 'all',
			'search'    => trim( (string) ( $valid['search'] ?? '' ) ),
			'sort'      => 'created',
			'direction' => 'desc' === strtolower( (string) ( $data['direction'] ?? '' ) ) ? 'desc' : 'asc',
			'page'      => max( 1, (int) ( $data['page'] ?? 1 ) ),
			'per_page'  => $perPage < 1 ? self::DEFAULT_PER_PAGE : min( self::MAX_PER_PAGE, $perPage ),
		);
	}
}
