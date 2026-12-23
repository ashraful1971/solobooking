<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Exception;
use Stripe\Exception\SignatureVerificationException;
use Techimium\SoloBooking\App\Services\Payment\StripeWebhookHandler;
use Techimium\SoloBooking\Core\Http\Request;
use Techimium\SoloBooking\Core\Http\Response;
use Techimium\SoloBooking\Core\Support\Log;
use UnexpectedValueException;

/**
 * Events sent by Stripe.
 *
 * @since 1.0.0
 */
class StripeWebhookController {

	/**
	 * Applies verified events.
	 *
	 * @since 1.0.0
	 * @var StripeWebhookHandler
	 */
	private StripeWebhookHandler $webhook;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param StripeWebhookHandler $webhook Applies verified events.
	 */
	public function __construct( StripeWebhookHandler $webhook ) {
		$this->webhook = $webhook;
	}

	/**
	 * Apply an event. Stripe retries it until it gets a 2xx status.
	 *
	 * @since 1.0.0
	 *
	 * @param Request $request The request.
	 * @return Response
	 */
	public function store( Request $request ): Response {
		try {
			$this->webhook->handle( $request->rawBody(), (string) $request->header( 'Stripe-Signature' ) );
		} catch ( SignatureVerificationException $exception ) {
			return Response::error( __( 'Invalid signature.', 'solo-booking' ) );
		} catch ( UnexpectedValueException $exception ) {
			return Response::error( __( 'Invalid payload.', 'solo-booking' ) );
		} catch ( Exception $exception ) {
			Log::error( 'Webhook error: ' . $exception->getMessage() );

			return Response::error( __( 'Internal error.', 'solo-booking' ), Response::INTERNAL_SERVER_ERROR );
		}

		return Response::success( [], __( 'Webhook processed', 'solo-booking' ) );
	}
}
