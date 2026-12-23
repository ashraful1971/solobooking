<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Http\Resources\OptionResource;
use Techimium\SoloBooking\App\Services\Payment\PaymentSettings;
use Techimium\SoloBooking\App\Services\Payment\StripeConnection;
use Techimium\SoloBooking\App\Services\Settings\OptionService;
use Techimium\SoloBooking\App\Support\EmailTemplates;
use Techimium\SoloBooking\Core\Http\Request;
use Techimium\SoloBooking\Core\Http\Response;

/**
 * The owner's settings.
 *
 * @since 1.0.0
 */
class OptionController {

	/**
	 * Reads and stores settings.
	 *
	 * @since 1.0.0
	 * @var OptionService
	 */
	private OptionService $options;

	/**
	 * Knows the state of the Stripe connection.
	 *
	 * @since 1.0.0
	 * @var StripeConnection
	 */
	private StripeConnection $stripe;

	/**
	 * Knows which payment methods are accepted.
	 *
	 * @since 1.0.0
	 * @var PaymentSettings
	 */
	private PaymentSettings $payments;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param OptionService    $options  Reads and stores settings.
	 * @param StripeConnection $stripe   Knows the state of the Stripe connection.
	 * @param PaymentSettings  $payments Knows which payment methods are accepted.
	 */
	public function __construct( OptionService $options, StripeConnection $stripe, PaymentSettings $payments ) {
		$this->options  = $options;
		$this->stripe   = $stripe;
		$this->payments = $payments;
	}

	/**
	 * List the settings, with what the Settings screen shows next to them.
	 *
	 * @since 1.0.0
	 *
	 * @return Response
	 */
	public function index(): Response {
		return Response::success( OptionResource::collection( $this->options->all() ) )->additional(
			[
				'has_stripe_secret'         => $this->options->hasStripeSecret(),
				'has_stripe_webhook_secret' => $this->options->hasStripeWebhookSecret(),
				'stripe'                    => $this->stripe->status(),
				'payments_blocked'          => $this->payments->blocksPaidServices(),
				'email_defaults'            => EmailTemplates::defaults(),
				'email_placeholders'        => EmailTemplates::PLACEHOLDERS,
			]
		);
	}

	/**
	 * Store settings. OptionService checks and sanitizes each known key and ignores the rest.
	 *
	 * @since 1.0.0
	 *
	 * @param Request $request The request.
	 * @return Response
	 */
	public function store( Request $request ): Response {
		$this->options->save( $request->all() );

		return Response::success( [], __( 'Options has been updated!', 'solo-booking' ) );
	}

	/**
	 * Show a setting.
	 *
	 * @since 1.0.0
	 *
	 * @param int $id Taken from the URL.
	 * @return Response
	 */
	public function show( int $id ): Response {
		return OptionResource::make( $this->options->find( $id ) )->response();
	}
}
