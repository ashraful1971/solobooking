<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Http;

defined( 'ABSPATH' ) || exit;

use WP_REST_Request;

/**
 * Read access to a REST request's input, headers and route parameters.
 *
 * @since 1.0.0
 */
class Request {

	/**
	 * Query, body, file and route parameters, merged by WordPress.
	 *
	 * @since 1.0.0
	 * @var array<string,mixed>
	 */
	protected array $input = [];

	/**
	 * Parameters taken from the route's path, e.g. `id`.
	 *
	 * @since 1.0.0
	 * @var array<string,string>
	 */
	protected array $routeParameters = [];

	/**
	 * Headers keyed by WordPress' canonical name (lowercase, underscores).
	 *
	 * @since 1.0.0
	 * @var array<string,string[]>
	 */
	protected array $headers = [];

	/**
	 * The unparsed request body.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	protected string $rawBody = '';

	/**
	 * Create an instance from the request WordPress dispatches. A JSON body is read whatever its
	 * Content-Type, and then the query string is not input.
	 *
	 * @since 1.0.0
	 *
	 * @param WP_REST_Request $request The WordPress REST request.
	 * @return static
	 */
	public static function fromWordPress( WP_REST_Request $request ): self {
		$instance = new static();

		$body   = json_decode( (string) $request->get_body(), true );
		$params = is_array( $body ) ? array_merge( $request->get_url_params(), $body ) : $request->get_params();

		$instance->input           = array_merge( $params, $request->get_file_params() );
		$instance->routeParameters = $request->get_url_params();
		$instance->headers         = $request->get_headers();
		$instance->rawBody         = (string) $request->get_body();

		return $instance;
	}

	/**
	 * Get every input value.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,mixed>
	 */
	public function all(): array {
		return $this->input;
	}

	/**
	 * Get one input value.
	 *
	 * @since 1.0.0
	 *
	 * @param string $key      Input name.
	 * @param mixed  $fallback Returned when the input is missing or null.
	 * @return mixed
	 */
	public function input( string $key, $fallback = null ) {
		return $this->input[ $key ] ?? $fallback;
	}

	/**
	 * Tell whether an input value is present and not null.
	 *
	 * @since 1.0.0
	 *
	 * @param string $key Input name.
	 * @return bool
	 */
	public function has( string $key ): bool {
		return isset( $this->input[ $key ] );
	}

	/**
	 * Get an input value as a trimmed string.
	 *
	 * @since 1.0.0
	 *
	 * @param string $key      Input name.
	 * @param string $fallback Returned when the input is missing, blank or not a scalar.
	 * @return string
	 */
	public function string( string $key, string $fallback = '' ): string {
		$value = $this->input( $key );
		$value = is_scalar( $value ) ? trim( (string) $value ) : '';

		return $value === '' ? $fallback : $value;
	}

	/**
	 * Get an input value as an integer.
	 *
	 * @since 1.0.0
	 *
	 * @param string $key      Input name.
	 * @param int    $fallback Returned when the input is missing or not numeric.
	 * @return int
	 */
	public function integer( string $key, int $fallback = 0 ): int {
		$value = $this->input( $key );

		return is_numeric( $value ) ? (int) $value : $fallback;
	}

	/**
	 * Get an input value as a boolean: true for 1, "1", true, "true", "on" and "yes".
	 *
	 * @since 1.0.0
	 *
	 * @param string $key Input name.
	 * @return bool
	 */
	public function boolean( string $key ): bool {
		return filter_var( $this->input( $key ), FILTER_VALIDATE_BOOLEAN );
	}

	/**
	 * Get a parameter from the route's path.
	 *
	 * @since 1.0.0
	 *
	 * @param string $key Parameter name.
	 * @return string|null
	 */
	public function route( string $key ): ?string {
		return $this->routeParameters[ $key ] ?? null;
	}

	/**
	 * Get a header's first value. Any casing works, with dashes or underscores.
	 *
	 * @since 1.0.0
	 *
	 * @param string $name Header name, e.g. `X-SB-Nonce`.
	 * @return string|null
	 */
	public function header( string $name ): ?string {
		$value = $this->headers[ str_replace( '-', '_', strtolower( $name ) ) ] ?? null;

		return is_array( $value ) ? ( $value[0] ?? null ) : $value;
	}

	/**
	 * Get the unparsed request body, e.g. to verify a webhook signature.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	public function rawBody(): string {
		return $this->rawBody;
	}
}
