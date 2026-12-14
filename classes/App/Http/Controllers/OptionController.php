<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\Core\Contracts\Request;
use Techimium\SoloBooking\Core\Response;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Services\SlotService;

class OptionController {

	private SlotService $slotService;

	public function __construct( SlotService $slotService ) {
		$this->slotService = $slotService;
	}

	/** Secrets are write-only: never returned to the browser, never overwritten with an empty value. */
	private const SECRET_OPTIONS = array( 'stripe_secret_key', 'stripe_webhook_secret' );

	/** Options that hold a URL and need URL sanitizing. */
	private const URL_OPTIONS = array( 'redirect_url' );

	public function index( Request $request ) {
		$data = Option::query()->all();

		foreach ( $data as $option ) {
			if ( isset( $option->name ) && in_array( $option->name, self::SECRET_OPTIONS, true ) ) {
				$option->value = '';
			}
		}

		$response = Response::create()->json(
			array(
				'success' => true,
				'data'    => $data,
			),
			Response::OK
		);

		// json() drops unknown top-level keys, so append after formatting.
		$payload                      = $response->get_data();
		$payload['has_stripe_secret'] = (bool) Option::get( 'stripe_secret_key' );
		$response->set_data( $payload );

		return $response;
	}

	public function store( Request $request ) {
		$options = $request->get_body();

		if ( ! is_array( $options ) ) {
			$options = array();
		}

		foreach ( $options as $key => $option ) {
			$key = sanitize_key( (string) $key );

			if ( '' === $key ) {
				continue;
			}

			$value = $this->sanitizeOptionValue( $key, $option );

			// Write-only secrets: keep the stored value when the field is submitted empty.
			if ( '' === $value && in_array( $key, self::SECRET_OPTIONS, true ) ) {
				continue;
			}

			$record = Option::query()->where( 'name', $key )->first();

			if ( $record ) {
				Option::query()->where( 'id', $record->id )->update( array( 'value' => $value ) );
			} else {
				Option::query()->create(
					array(
						'name'  => $key,
						'value' => $value,
					)
				);
			}
		}

		$this->slotService->flushCache();

		return Response::create()->json(
			array(
				'success' => true,
				'message' => __( 'Options has been updated!', 'solo-booking' ),
				'data'    => array(),
			),
			Response::OK
		);
	}

	public function show( $request ) {
		$id   = (int) $request->id;
		$data = Option::query()->find( $id );

		if ( $data && isset( $data->name ) && in_array( $data->name, self::SECRET_OPTIONS, true ) ) {
			$data->value = '';
		}

		return Response::create()->json(
			array(
				'success' => true,
				'data'    => $data,
			),
			Response::OK
		);
	}

	/**
	 * @param mixed $value
	 */
	private function sanitizeOptionValue( string $key, $value ): string {
		if ( is_array( $value ) ) {
			return (string) wp_json_encode( $this->sanitizeRecursive( $value ) );
		}

		$value = (string) $value;

		if ( in_array( $key, self::URL_OPTIONS, true ) ) {
			return esc_url_raw( $value );
		}

		return sanitize_text_field( $value );
	}

	private function sanitizeRecursive( array $value ): array {
		foreach ( $value as $k => $v ) {
			$value[ $k ] = is_array( $v ) ? $this->sanitizeRecursive( $v ) : sanitize_text_field( (string) $v );
		}

		return $value;
	}
}
