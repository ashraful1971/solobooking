<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Resources;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\Core\Http\JsonResource;

/**
 * A setting. Secrets are blanked by OptionService before they get here.
 *
 * @since 1.0.0
 */
class OptionResource extends JsonResource {

	/**
	 * Get the fields to send.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,mixed>
	 */
	public function toArray(): array {
		/** @var Option $option */
		$option = $this->resource;

		return [
			'id'         => $option->id,
			'name'       => $option->name,
			'value'      => $option->value,
			'created_at' => $option->created_at,
			'updated_at' => $option->updated_at,
		];
	}
}
