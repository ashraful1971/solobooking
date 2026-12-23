<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Requests;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\DTOs\BookingFilters;
use Techimium\SoloBooking\App\Services\Schedule\TimezoneService;
use Techimium\SoloBooking\App\Support\Period;
use Techimium\SoloBooking\Core\Http\FormRequest;
use function Techimium\SoloBooking\app;

class BookingFiltersRequest extends FormRequest {

	public const DEFAULT_PER_PAGE = 10;
	public const MAX_PER_PAGE     = 100;

	public function labels(): array {
		return array(
			'view'            => __( 'View', 'solo-booking' ),
			'status'          => __( 'Status', 'solo-booking' ),
			'search'          => __( 'Search', 'solo-booking' ),
			'booking_type_id' => __( 'Service', 'solo-booking' ),
			'date'            => __( 'Date', 'solo-booking' ),
			'page'            => __( 'Page', 'solo-booking' ),
			'per_page'        => __( 'Per page', 'solo-booking' ),
			'locate'          => __( 'Booking', 'solo-booking' ),
		);
	}

	public function rules(): array {
		return array(
			'view'            => array( 'nullable', 'in:' . implode( ',', BookingFilters::VIEWS ) ),
			'status'          => array( 'nullable', 'in:all,pending,approved,rejected,cancelled,expired' ),
			'search'          => array( 'nullable', 'max:200' ),
			'booking_type_id' => array( 'nullable', 'integer' ),
			'date'            => array( 'nullable', 'date' ),
			'page'            => array( 'nullable', 'integer' ),
			'per_page'        => array( 'nullable', 'integer', 'min:1' ),
			'locate'          => array( 'nullable', 'integer' ),
		);
	}

	/** @throws \Techimium\SoloBooking\Core\Exceptions\ValidationException */
	public function filters( array $data ): BookingFilters {
		$valid  = $this->validate( $data );
		$status = (string) ( $valid['status'] ?? '' );
		$typeId = (int) ( $valid['booking_type_id'] ?? 0 );
		$date   = (string) ( $valid['date'] ?? '' );

		return new BookingFilters(
			(string) ( $valid['view'] ?? '' ) ?: 'all',
			'' === $status || 'all' === $status ? null : $status,
			trim( (string) ( $valid['search'] ?? '' ) ),
			$typeId > 0 ? $typeId : null,
			'' === $date ? null : Period::between( $date, $date, app( TimezoneService::class ) ),
			gmdate( 'Y-m-d H:i:s' )
		);
	}

	/** @return array{page:int, per_page:int, locate:?int} */
	public function paging( array $data ): array {
		$valid   = $this->validate( $data );
		$perPage = (int) ( $valid['per_page'] ?? 0 );
		$locate  = (int) ( $valid['locate'] ?? 0 );

		return array(
			'page'     => max( 1, (int) ( $valid['page'] ?? 1 ) ),
			'per_page' => $perPage < 1 ? self::DEFAULT_PER_PAGE : min( self::MAX_PER_PAGE, $perPage ),
			'locate'   => $locate > 0 ? $locate : null,
		);
	}
}
