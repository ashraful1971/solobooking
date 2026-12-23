<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Services\Payment\PaymentSettings;
use Techimium\SoloBooking\App\Services\Payment\StripeConnection;
use Techimium\SoloBooking\App\Services\Settings\OptionService;
use Techimium\SoloBooking\App\Support\EmailTemplates;
use Techimium\SoloBooking\Core\Http\Request;
use Techimium\SoloBooking\Core\Http\Response;

class OptionController {

	private OptionService $options;

	public function __construct( OptionService $options ) {
		$this->options = $options;
	}

	public function index( Request $request ) {
		$response = Response::create()->json(
			array(
				'success' => true,
				'data'    => $this->options->all(),
			),
			Response::OK
		);

		// json() drops unknown top-level keys, so append after formatting.
		$payload                              = $response->get_data();
		$payload['has_stripe_secret']         = $this->options->hasStripeSecret();
		$payload['has_stripe_webhook_secret'] = $this->options->hasStripeWebhookSecret();
		$payload['stripe']                    = ( new StripeConnection() )->status();
		$payload['payments_blocked']          = ( new PaymentSettings() )->blocksPaidServices();
		$payload['email_defaults']            = EmailTemplates::defaults();
		$payload['email_placeholders']        = EmailTemplates::PLACEHOLDERS;
		$response->set_data( $payload );

		return $response;
	}

	public function store( Request $request ) {
		$options = $request->get_body();

		$this->options->save( is_array( $options ) ? $options : array() );

		return Response::create()->json(
			array(
				'success' => true,
				'message' => __( 'Options has been updated!', 'solo-booking' ),
				'data'    => array(),
			),
			Response::OK
		);
	}

	public function show( Request $request ) {
		return Response::create()->json(
			array(
				'success' => true,
				'data'    => $this->options->find( (int) $request->id ),
			),
			Response::OK
		);
	}
}
