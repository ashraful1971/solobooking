<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Resources;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\DTOs\Client;
use Techimium\SoloBooking\Core\Http\JsonResource;

/**
 * A client with their history.
 *
 * @since 1.0.0
 */
class ClientProfileResource extends JsonResource {

	/**
	 * Get the fields to send.
	 *
	 * @since 1.0.0
	 *
	 * @return array
	 */
	public function toArray(): array {
		$profile = $this->resource;
		/** @var Client $client */
		$client = $profile['client'];

		return [
			'client'    => array_merge(
				ClientResource::make( $client )->toArray(),
				[
					'first_booking'          => $client->firstBooking,
					'rebook_booking_type_id' => $client->rebookTypeId,
				]
			),
			'bookings'  => ClientBookingResource::collection( $profile['bookings'] ),
			'truncated' => $profile['truncated'],
			'today'     => $profile['today'],
		];
	}
}
