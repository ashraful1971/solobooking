<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Shortcodes;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\FormDesign;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Services\Payment\PaymentSettings;
use Techimium\SoloBooking\App\Services\Settings\BookingPage;
use Techimium\SoloBooking\App\Support\BusinessProfile;
use Techimium\SoloBooking\App\Support\Fonts;
use Techimium\SoloBooking\Core\WordPress\Shortcode;

class BookingForm extends Shortcode {

	protected $name = 'solo-booking';

	public function callback( $attributes, string $content = '', string $shortcode_tag = '' ) {
		$attributes = shortcode_atts( array( 'design' => '' ), is_array( $attributes ) ? $attributes : array(), $this->name );
		$design     = $this->design( $attributes['design'] );

		if ( is_singular() ) {
			( new BookingPage() )->recordIfMissing( (int) get_queried_object_id() );
		}

		$asset = include SOLO_BOOKING_PLUGIN_PATH . 'build/frontend.asset.php';
		wp_register_script(
			'solo-booking-frontend-script',
			SOLO_BOOKING_PLUGIN_URL . '/build/frontend.js',
			$asset['dependencies'],
			$asset['version'],
			array(
				'in_footer' => true,
			)
		);
		wp_enqueue_script( 'solo-booking-frontend-script' );
		Fonts::enqueue();
		wp_set_script_translations(
			'solo-booking-frontend-script',
			'solo-booking',
			SOLO_BOOKING_PLUGIN_PATH . 'languages'
		);

		$redirect_url = Option::get( 'redirect_url' ) ?? '';
		if ( $redirect_url ) {
			$site_host  = wp_parse_url( get_site_url(), PHP_URL_HOST );
			$redir_host = wp_parse_url( $redirect_url, PHP_URL_HOST );
			if ( ! filter_var( $redirect_url, FILTER_VALIDATE_URL ) || $redir_host !== $site_host ) {
				$redirect_url = '';
			}
		}

		$payments = new PaymentSettings();

		wp_localize_script(
			'solo-booking-frontend-script',
			'soloBooking',
			array(
				'plugin_url'      => plugin_dir_url( SOLO_BOOKING_PLUGIN_FILE ),
				'rest_url'        => rest_url(),
				'stripe_key'      => Option::get( 'stripe_publishable_key' ),
				'redirect_url'    => $redirect_url,
				'nonce'           => wp_create_nonce( 'solo_booking_public' ),
				'business_tz'     => Option::get( 'business_timezone' ) ?? wp_timezone_string(),
				'timezone_mode'   => Option::get( 'timezone_mode' ) ?? 'business',
				'currency'        => BusinessProfile::currency(),
				'start_of_week'   => (int) get_option( 'start_of_week', 0 ),
				'business_name'   => BusinessProfile::name(),
				'business_email'  => BusinessProfile::email(),
				'success_message' => Option::get( 'success_message' ) ?: __( 'Thank you! Your booking is confirmed.', 'solo-booking' ),
				'design'          => $design,
				'owner_name'      => trim( (string) Option::get( 'name' ) ),
				'bio'             => trim( (string) Option::get( 'bio' ) ),
				'max_advance'     => max( 0, (int) ( Option::get( 'max_advance' ) ?? 30 ) ),
				'style_url'       => add_query_arg( 'ver', $asset['version'], SOLO_BOOKING_PLUGIN_URL . '/build/frontend.css' ),
			)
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
	 * @param mixed $override
	 */
	public function design( $override = null ): string {
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- read-only preview for administrators.
		$preview = isset( $_GET['sb_design_preview'] ) ? FormDesign::sanitize( sanitize_text_field( wp_unslash( $_GET['sb_design_preview'] ) ) ) : null;

		if ( null !== $preview && current_user_can( 'manage_options' ) ) {
			return $preview;
		}

		return FormDesign::sanitize( $override ) ?? FormDesign::sanitize( Option::get( 'form_design' ) ) ?? FormDesign::FALLBACK;
	}
}
