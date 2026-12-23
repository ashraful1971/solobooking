<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Hooks\ActivationActions;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Contracts\Action;
use Techimium\SoloBooking\App\Models\Option;

class SeedDefaultOptions implements Action {

	private const DEFAULTS = array(
		'business_timezone'     => '',
		'timezone_mode'         => 'business',
		'currency'              => 'USD',
		'min_notice'            => '1',
		'max_advance'           => '30',
		'buffer_before'         => '0',
		'buffer_after'          => '0',
		'reminder_hours'        => '24',
		'allow_customer_cancel' => '1',
		'cancel_cutoff_hours'   => '24',
	);

	public function handle() {
		foreach ( self::DEFAULTS as $name => $value ) {
			if ( Option::get( $name ) === null ) {
				$actual = $name === 'business_timezone' ? wp_timezone_string() : $value;
				Option::query()->create(
					array(
						'name'  => $name,
						'value' => $actual,
					)
				);
			}
		}
	}
}
