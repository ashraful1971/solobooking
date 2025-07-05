<?php

namespace Techimium\SoloBooking\Core;

use Techimium\SoloBooking\Core\Contracts\Request as BaseRequest;
use WP_REST_Request;

/**
 * Handles REST API request data abstraction for crowdfunding operations.
 *
 * @since 3.0.0
 */
class Request implements BaseRequest
{
    /**
     * The request's input attributes.
     *
     * @since 3.0.0
     * @var array
     */
    protected $attributes = [];

    /**
     * The HTTP method used for the request (e.g. GET, POST).
     *
     * @since 3.0.0
     * @var string
     */
    protected $method;

    /**
     * The route URI for the request.
     *
     * @since 3.0.0
     * @var string
     */
    protected $route;

    /**
     * The headers associated with the request.
     *
     * @since 3.0.0
     * @var array
     */
    protected $headers;
    
    /**
     * The body associated with the request.
     *
     * @since 3.0.0
     * @var array
     */
    protected $body;

    /**
     * Magic getter to retrieve request attributes.
     *
     * @since 3.0.0
     *
     * @param string $name The name of the attribute.
     * @return mixed|null The attribute value or null if not set.
     */
    public function __get(string $name)
    {
        return $this->attributes[$name] ?? null;
    }

    /**
     * Magic setter to set request attributes.
     *
     * @since 3.0.0
     *
     * @param string $name  The name of the attribute.
     * @param mixed  $value The value to assign.
     * @return void
     */
    public function __set(string $name, $value)
    {
        $this->attributes[$name] = $value;
    }

    /**
     * Create a new Request instance from a WP_REST_Request.
     *
     * @since 3.0.0
     *
     * @param WP_REST_Request $request The WordPress REST request object.
     * @return self
     */
    public static function from_wp_rest_request(WP_REST_Request $request)
    {
        $instance = new static();

        $instance->attributes = array_merge($instance->attributes, $request->get_params(), $request->get_file_params());
        $instance->method = $request->get_method();
        $instance->route = $request->get_route();
        $instance->headers = $request->get_headers();
        $instance->body = json_decode($request->get_body(), true);

        return $instance;
    }

    /**
     * Get the HTTP method used in the request.
     *
     * @since 3.0.0
     *
     * @return string
     */
    public function get_method()
    {
        return $this->method;
    }

    /**
     * Get the route URI of the request.
     *
     * @since 3.0.0
     *
     * @return string
     */
    public function get_route()
    {
        return $this->route;
    }

    /**
     * Get the headers associated with the request.
     *
     * @since 3.0.0
     *
     * @return array
     */
    public function get_headers()
    {
        return $this->headers;
    }
    
    /**
     * Get the headers associated with the request.
     *
     * @since 3.0.0
     *
     * @return array
     */
    public function get_body()
    {
        return $this->body;
    }
    
    /**
     * Get a header associated with the request.
     * @param string $key
     *
     * @return array
     */
    public function header($key)
    {
        return $this->headers[$key] ?? null;
    }

    /**
     * Get all input attributes.
     *
     * @since 3.0.0
     *
     * @return array
     */
    public function all()
    {
        if ($this->has('_method')) {
            $this->remove('_method');
        }

        return $this->attributes;
    }

    /**
     * Check if an attribute exists.
     *
     * @since 3.0.0
     *
     * @param string $key The key of the attribute.
     * @return bool
     */
    public function has(string $key)
    {
        return isset($this->attributes[$key]);
    }

    /**
     * Remove an attribute.
     *
     * @since 3.0.0
     *
     * @param string $key The key of the attribute.
     * @return void
     */
    public function remove(string $key)
    {
        unset($this->attributes[$key]);
    }

    /**
     * Get all input attributes except the specified keys.
     *
     * @since 3.0.0
     *
     * @param array $attributes The attribute keys to exclude.
     * @return array
     */
    public function except(array $attributes)
    {
        return array_diff_key($this->attributes, array_flip($attributes));
    }

    /**
     * Get a single input attribute by key.
     *
     * @since 3.0.0
     *
     * @param string $key The key of the attribute.
     * @return mixed|null
     */
    public function only(string $key)
    {
        return $this->attributes[$key] ?? null;
    }

    /**
     * Alias for the `only()` method.
     *
     * @since 3.0.0
     *
     * @param string $key The key of the attribute.
     * @return mixed|null
     */
    public function input(string $key)
    {
        return $this->only($key);
    }

    /**
     * Get a value from the request with optional default.
     *
     * @since 3.0.0
     *
     * @param string $key The key to retrieve.
     * @param mixed $default Default value if the key doesn't exist.
     * @return mixed|null
     */
    public function get(string $key, $default = null)
    {
        $value = isset($this->attributes[$key]) ? $this->attributes[$key] : $default;

        return $value;
    }
}
