<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Hooks\Activation;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\OptionName;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\Core\Contracts\Action;

class SeedDefaultOptions implements Action {

	private const DEFAULTS = [
		OptionName::BUSINESS_TIMEZONE     => '',
		OptionName::TIMEZONE_MODE         => 'business',
		OptionName::CURRENCY              => 'USD',
		OptionName::MIN_NOTICE            => '1',
		OptionName::MAX_ADVANCE           => '30',
		OptionName::BUFFER_BEFORE         => '0',
		OptionName::BUFFER_AFTER          => '0',
		OptionName::REMINDER_HOURS        => '24',
		OptionName::ALLOW_CUSTOMER_CANCEL => '1',
		OptionName::CANCEL_CUTOFF_HOURS   => '24',
	];

	public function handle() {
		foreach ( self::DEFAULTS as $name => $value ) {
			if ( Option::get( $name ) === null ) {
				$actual = $name === OptionName::BUSINESS_TIMEZONE ? wp_timezone_string() : $value;
				Option::query()->create(
					[
						'name'  => $name,
						'value' => $actual,
					]
				);
			}
		}
	}
}
