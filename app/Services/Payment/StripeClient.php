<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Services\Payment;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Constants\OptionName;
use Techimium\SoloBooking\App\Exceptions\PaymentGatewayException;
use Techimium\SoloBooking\App\Models\Option;

/**
 * Calls the Stripe API through the WordPress HTTP API.
 *
 * Stripe's own PHP library is left out on purpose: plugins share one PHP process, so two plugins
 * bundling different versions of it break each other.
 *
 * @since 1.0.0
 */
class StripeClient {

	/**
	 * Where the API lives.
	 *
	 * @since 1.0.0
	 */
	private const BASE = 'https://api.stripe.com/v1/';

	/**
	 * API version the answers are shaped by, whatever the account's default is.
	 *
	 * @since 1.0.0
	 */
	private const VERSION = '2023-10-16';

	/**
	 * Seconds to wait for an answer.
	 *
	 * @since 1.0.0
	 */
	private const TIMEOUT = 15;

	/**
	 * Read from the API.
	 *
	 * @since 1.0.0
	 *
	 * @param string $path   Path after the version, e.g. `balance`.
	 * @param array  $params Query parameters.
	 * @return array Decoded answer.
	 * @throws PaymentGatewayException When Stripe refuses or cannot be reached.
	 */
	public function get( string $path, array $params = [] ): array {
		return $this->request( 'GET', $path . ( $params ? '?' . http_build_query( $params, '', '&' ) : '' ) );
	}

	/**
	 * Write to the API.
	 *
	 * @since 1.0.0
	 *
	 * @param string $path           Path after the version.
	 * @param array  $params         Body parameters.
	 * @param string $idempotencyKey Repeating a request with the same key has no further effect.
	 * @return array Decoded answer.
	 * @throws PaymentGatewayException When Stripe refuses or cannot be reached.
	 */
	public function post( string $path, array $params = [], string $idempotencyKey = '' ): array {
		return $this->request(
			'POST',
			$path,
			http_build_query( $params, '', '&' ),
			$idempotencyKey === '' ? [] : [ 'Idempotency-Key' => $idempotencyKey ]
		);
	}

	/**
	 * Send a request and decode the answer.
	 *
	 * @since 1.0.0
	 *
	 * @param string               $method  HTTP method.
	 * @param string               $path    Path and query after the version.
	 * @param string               $body    Encoded body.
	 * @param array<string,string> $headers Headers besides the standard ones.
	 * @return array
	 * @throws PaymentGatewayException When Stripe refuses or cannot be reached.
	 */
	private function request( string $method, string $path, string $body = '', array $headers = [] ): array {
		$key = (string) Option::get( OptionName::STRIPE_SECRET_KEY );
		if ( $key === '' ) {
			throw new PaymentGatewayException( 'No Stripe secret key is saved.', 401 );
		}

		$response = wp_remote_request(
			self::BASE . $path,
			[
				'method'      => $method,
				'timeout'     => self::TIMEOUT,
				'redirection' => 0,
				'user-agent'  => 'SoloBooking/' . SOLO_BOOKING_VERSION,
				'headers'     => array_merge(
					[
						'Authorization'  => 'Bearer ' . $key,
						'Content-Type'   => 'application/x-www-form-urlencoded',
						'Stripe-Version' => self::VERSION,
					],
					$headers
				),
				'body'        => $body,
			]
		);

		if ( is_wp_error( $response ) ) {
			throw new PaymentGatewayException( esc_html( 'Stripe could not be reached (' . $response->get_error_code() . ').' ) );
		}

		$status = (int) wp_remote_retrieve_response_code( $response );
		$answer = json_decode( wp_remote_retrieve_body( $response ), true );

		if ( $status !== 200 || ! is_array( $answer ) ) {
			$error  = is_array( $answer ) && is_array( $answer['error'] ?? null ) ? $answer['error'] : [];
			$reason = implode( ', ', array_filter( [ $error['type'] ?? '', $error['code'] ?? '', $error['param'] ?? '' ], 'is_string' ) );

			throw new PaymentGatewayException(
				esc_html( sprintf( 'Stripe answered %s %s with HTTP %d (%s).', $method, strtok( $path, '?' ), $status, trim( $reason, ', ' ) ) ),
				$status // phpcs:ignore WordPress.Security.EscapeOutput.ExceptionNotEscaped -- status code.
			);
		}

		return $answer;
	}
}
