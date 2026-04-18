<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core;

use Techimium\SoloBooking\Core\Contracts\Request;

class SiteRequest implements Request {

	protected $attributes = array();
	protected $headers    = array();

	public function __construct() {
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended,WordPress.Security.NonceVerification.Missing -- custom router; nonces verified per route
		$this->attributes = array_merge( $_GET, $_POST );
		$this->headers    = getallheaders();
	}

	public function __get( string $name ) {
		return $this->attributes[ $name ] ?? null;
	}

	public function __set( string $name, $value ) {
		$this->attributes[ $name ] = $value;
	}

	public static function instance() {
		return new static();
	}

	public function get_method() {
		// phpcs:ignore WordPress.Security.ValidatedSanitizedInput -- REQUEST_METHOD is server-set
		return $_SERVER['REQUEST_METHOD'];
	}

	public function get_route() {
		// phpcs:ignore WordPress.Security.ValidatedSanitizedInput -- REQUEST_URI sanitized by router before use
		return $_SERVER['REQUEST_URI'];
	}

	public function get_headers() {
		return $this->headers;
	}

	/**
	 * Get the headers associated with the request.
	 *
	 * @since 3.0.0
	 *
	 * @return array
	 */
	public function get_body() {
		return $this->body;
	}

	/**
	 * Get a header associated with the request.
	 *
	 * @param string $key
	 *
	 * @return array
	 */
	public function header( $key ) {
		return $this->headers[ $key ] ?? null;
	}

	public function all() {
		return $this->attributes;
	}

	public function except( array $attributes ) {
		return array_diff_key( $this->attributes, array_flip( $attributes ) );
	}

	public function only( string $key ) {
		return isset( $this->attributes[ $key ] ) ? $this->attributes[ $key ] : null;
	}

	public function input( string $key ) {
		return $this->only( $key );
	}

	public function get( string $key, $default = null ) {
		$value = isset( $this->attributes[ $key ] ) ? $this->attributes[ $key ] : $default;

		return $value;
	}
}
