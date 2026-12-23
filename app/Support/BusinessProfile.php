<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Support;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\OptionName;
use Techimium\SoloBooking\App\Models\Option;

/**
 * How the business presents itself to customers.
 */
final class BusinessProfile {

	public static function name(): string {
		return (string) ( Option::get( OptionName::BUSINESS_NAME ) ?: get_bloginfo( 'name' ) );
	}

	/** The owner's name: the saved profile name, else the signed-in user's display name. */
	public static function ownerName(): string {
		$name = trim( (string) Option::get( OptionName::NAME ) );

		return '' !== $name ? $name : (string) wp_get_current_user()->display_name;
	}

	/** Where customers reach the owner: the reply-to address, else the owner's email. */
	public static function email(): string {
		return (string) ( Option::get( OptionName::REPLY_TO_EMAIL ) ?: Option::get( OptionName::ADMIN_EMAIL ) ?: get_option( 'admin_email' ) );
	}

	/** ISO currency code the business charges in, as the owner saved it. */
	public static function currency(): string {
		return (string) ( Option::get( OptionName::CURRENCY ) ?: 'USD' );
	}
}
