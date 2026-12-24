<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Support;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\OptionName;
use Techimium\SoloBooking\App\Models\Option;

/**
 * How the business presents itself to customers.
 *
 * @since 1.0.0
 */
final class BusinessProfile {

	/**
	 * Get the business's name, else the site's.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public static function name(): string {
		return (string) ( Option::get( OptionName::BUSINESS_NAME ) ?: get_bloginfo( 'name' ) );
	}

	/**
	 * The owner's name: the saved profile name, else the signed-in user's display name.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public static function ownerName(): string {
		$name = trim( (string) Option::get( OptionName::NAME ) );

		return $name !== '' ? $name : (string) wp_get_current_user()->display_name;
	}

	/**
	 * Where customers reach the owner: the reply-to address, else the owner's email.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public static function email(): string {
		return (string) ( Option::get( OptionName::REPLY_TO_EMAIL ) ?: Option::get( OptionName::ADMIN_EMAIL ) ?: get_option( 'admin_email' ) );
	}

	/**
	 * ISO currency code the business charges in, in upper case.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public static function currency(): string {
		return strtoupper( (string) ( Option::get( OptionName::CURRENCY ) ?: 'USD' ) );
	}
}
