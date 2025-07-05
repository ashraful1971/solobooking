<?php

namespace Techimium\SoloBooking\Core\Contracts;

/**
 * Contract for interacting with an HTTP request in a normalized way.
 *
 * This interface abstracts key methods for accessing request data, headers, routes, and HTTP method.
 *
 * @since 3.0.0
 */
interface Request
{
    /**
     * Get the HTTP method of the request (GET, POST, etc).
     *
     * @since 3.0.0
     *
     * @return string
     */
    public function get_method();

    /**
     * Get the requested route or endpoint.
     *
     * @since 3.0.0
     *
     * @return string
     */
    public function get_route();

    /**
     * Get all HTTP headers from the request.
     *
     * @since 3.0.0
     *
     * @return array
     */
    public function get_headers();
    
    /**
     * Get all HTTP body from the request.
     *
     * @since 3.0.0
     *
     * @return array
     */
    public function get_body();
    
    /**
     * Get a HTTP headers from the request.
     *
     * @param string $key
     *
     * @return array
     */
    public function header(string $key);

    /**
     * Get all request input attributes.
     *
     * @since 3.0.0
     *
     * @return array
     */
    public function all();

    /**
     * Get request data excluding specified attributes.
     *
     * @since 3.0.0
     *
     * @param array $attributes Keys to exclude.
     * @return array
     */
    public function except(array $attributes);

    /**
     * Get a single attribute by key.
     *
     * @since 3.0.0
     *
     * @param string $key The key to retrieve.
     * @return mixed|null
     */
    public function only(string $key);

    /**
     * Alias of `only()`. Get input value by key.
     *
     * @since 3.0.0
     *
     * @param string $key The key to retrieve.
     * @return mixed|null
     */
    public function input(string $key);

    /**
     * Get a value from the request with optional default.
     *
     * @since 3.0.0
     *
     * @param string $key     The key to retrieve.
     * @param mixed  $default Default value if the key doesn't exist.
     * @return mixed
     */
    public function get(string $key, $default = null);
}
