<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\Booking;

/** Clients are not stored: they are the distinct customer emails found in bookings. */
class ClientService {

	private const PER_PAGE = 10;

	public function list( int $page, string $search ): array {
		$page = max( 1, $page );
		$data = Booking::clientAggregates( $search, $page, self::PER_PAGE );

		return array(
			'results'      => $data['results'],
			'count'        => count( $data['results'] ),
			'total'        => $data['total'],
			'limit'        => self::PER_PAGE,
			'current_page' => $page,
			'has_more'     => (int) ceil( $data['total'] / self::PER_PAGE ) > $page,
		);
	}

	public function bookings( string $email ): array {
		return '' === $email ? array() : Booking::forClient( $email );
	}
}
