<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Resources;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\DTOs\Client;
use Techimium\SoloBooking\Core\Http\JsonResource;

/**
 * A client in the directory.
 *
 * @since 1.0.0
 */
class ClientResource extends JsonResource {

	/**
	 * Get the fields to send.
	 *
	 * @since 1.0.0
	 *
	 * @return array
	 */
	public function toArray(): array {
		/** @var Client $client */
		$client = $this->resource;

		return [
			'name'           => $client->name,
			'email'          => $client->email,
			'phone'          => $client->phone,
			'bookings_count' => $client->bookingsCount,
			'total_paid'     => $client->totalPaid,
			'returning'      => $client->isReturning,
			'last_booking'   => $client->lastBooking,
			'next_booking'   => $client->nextBooking,
		];
	}
}
