<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Resources;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Http\JsonResource;

/**
 * The Payments summary: figures as computed, with the cash still to collect as payments.
 *
 * @since 1.0.0
 */
class PaymentSummaryResource extends JsonResource {

	/**
	 * Get the fields to send.
	 *
	 * @since 1.0.0
	 *
	 * @return array
	 */
	public function toArray(): array {
		$summary = $this->resource;

		$summary['cash_to_collect']['items'] = PaymentResource::collection( $summary['cash_to_collect']['items'] );

		return $summary;
	}
}
