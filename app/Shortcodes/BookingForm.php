<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Shortcodes;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\FormDesign;
use Techimium\SoloBooking\App\Constants\OptionName;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Services\Payment\PaymentSettings;
use Techimium\SoloBooking\App\Services\Settings\BookingPage;
use Techimium\SoloBooking\App\Support\BusinessProfile;
use Techimium\SoloBooking\App\Support\Fonts;
use Techimium\SoloBooking\Core\WordPress\Shortcode;
use function Techimium\SoloBooking\app;

/**
 * The [solo-booking] shortcode.
 *
 * @since 1.0.0
 */
class BookingForm extends Shortcode {

	/**
	 * Name of the shortcode.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	protected string $name = 'solo-booking';

	/**
	 * Load the form's script and render the element it mounts on.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed  $attributes   Shortcode attributes; `design` is the only one.
	 * @param string $content      Text between the opening and closing tag.
	 * @param string $shortcodeTag Name of the shortcode.
	 * @return string
	 */
	public function callback( $attributes, string $content = '', string $shortcodeTag = '' ) {
		$attributes = shortcode_atts( [ 'design' => '' ], is_array( $attributes ) ? $attributes : [], $this->name );
		$design     = $this->design( $attributes['design'] );

		if ( is_singular() ) {
			app( BookingPage::class )->recordIfMissing( (int) get_queried_object_id() );
		}

		$asset = include SOLO_BOOKING_PLUGIN_PATH . 'build/frontend.asset.php';
		wp_register_script(
			'solo-booking-frontend-script',
			SOLO_BOOKING_PLUGIN_URL . '/build/frontend.js',
			$asset['dependencies'],
			$asset['version'],
			[
				'in_footer' => true,
			]
		);
		wp_enqueue_script( 'solo-booking-frontend-script' );
		Fonts::enqueue();
		wp_set_script_translations(
			'solo-booking-frontend-script',
			'solo-booking',
			SOLO_BOOKING_PLUGIN_PATH . 'languages'
		);

		$redirectUrl = Option::get( OptionName::REDIRECT_URL ) ?? '';
		if ( $redirectUrl ) {
			$siteHost  = wp_parse_url( get_site_url(), PHP_URL_HOST );
			$redirHost = wp_parse_url( $redirectUrl, PHP_URL_HOST );
			if ( ! filter_var( $redirectUrl, FILTER_VALIDATE_URL ) || $redirHost !== $siteHost ) {
				$redirectUrl = '';
			}
		}

		$payments = app( PaymentSettings::class );

		wp_localize_script(
			'solo-booking-frontend-script',
			'soloBooking',
			[
				'plugin_url'      => plugin_dir_url( SOLO_BOOKING_PLUGIN_FILE ),
				'rest_url'        => rest_url(),
				'stripe_key'      => Option::get( OptionName::STRIPE_PUBLISHABLE_KEY ),
				'redirect_url'    => $redirectUrl,
				'nonce'           => wp_create_nonce( 'solo_booking_public' ),
				'business_tz'     => Option::get( OptionName::BUSINESS_TIMEZONE ) ?? wp_timezone_string(),
				'timezone_mode'   => Option::get( OptionName::TIMEZONE_MODE ) ?? 'business',
				'currency'        => BusinessProfile::currency(),
				'start_of_week'   => (int) get_option( 'start_of_week', 0 ),
				'business_name'   => BusinessProfile::name(),
				'business_email'  => BusinessProfile::email(),
				'success_message' => Option::get( OptionName::SUCCESS_MESSAGE ) ?: __( 'Thank you! Your booking is confirmed.', 'solo-booking' ),
				'design'          => $design,
				'owner_name'      => trim( (string) Option::get( OptionName::NAME ) ),
				'bio'             => trim( (string) Option::get( OptionName::BIO ) ),
				'max_advance'     => max( 0, (int) ( Option::get( OptionName::MAX_ADVANCE ) ?? 30 ) ),
				'style_url'       => add_query_arg( 'ver', $asset['version'], SOLO_BOOKING_PLUGIN_URL . '/build/frontend.css' ),
			]
		);

		// wp_localize_script() stringifies scalars; the form expects real booleans.
		wp_add_inline_script(
			'solo-booking-frontend-script',
			sprintf(
				'soloBooking.accept_cash = %s; soloBooking.accept_card = %s;',
				wp_json_encode( $payments->acceptsCash() ),
				wp_json_encode( $payments->acceptsCard() )
			),
			'before'
		);

		return '<div id="solo-booking" data-design="' . esc_attr( $design ) . '"></div>';
	}

	/**
	 * The visitor form design: an owner's unsaved preview (`sb_design_preview`, never stored),
	 * else the block or shortcode `design`, else the saved option, else the fallback.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed $override Design asked for by the block or shortcode.
	 * @return string
	 */
	public function design( $override = null ): string {
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- read-only preview for administrators.
		$preview = isset( $_GET['sb_design_preview'] ) ? FormDesign::sanitize( sanitize_text_field( wp_unslash( $_GET['sb_design_preview'] ) ) ) : null;

		if ( null !== $preview && current_user_can( 'manage_options' ) ) {
			return $preview;
		}

		return FormDesign::sanitize( $override ) ?? FormDesign::sanitize( Option::get( OptionName::FORM_DESIGN ) ) ?? FormDesign::FALLBACK;
	}
}
