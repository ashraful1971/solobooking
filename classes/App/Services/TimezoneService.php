<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services;

use DateTimeImmutable;
use DateTimeZone;
use Techimium\SoloBooking\App\Models\Option;

class TimezoneService {

	public function getBusinessTimezone(): DateTimeZone {
		$name = Option::get( 'business_timezone' ) ?? wp_timezone_string();
		try {
			return new DateTimeZone( $name );
		} catch ( \Exception $e ) {
			return new DateTimeZone( 'UTC' );
		}
	}

	public function getMode(): string {
		return Option::get( 'timezone_mode' ) ?? 'business';
	}

	public function toUtc( string $date, string $time ): DateTimeImmutable {
		$tz = $this->getBusinessTimezone();

		return DateTimeImmutable::createFromFormat( 'Y-m-d H:i:s', "$date $time", $tz )
			->setTimezone( new DateTimeZone( 'UTC' ) );
	}
}
