<?php

namespace Techimium\SoloBooking\Core;

use Techimium\SoloBooking\App\Exceptions\InvalidMiddlewareException;
use Techimium\SoloBooking\Core\SiteRequest;

/**
 * Custom site router for handling front-end routes using rewrite rules.
 * Supports GET/POST methods, middleware, and pattern-based parameters.
 */
class SiteRouter
{
    /**
     * All registered routes.
     *
     * @var array
     */
    protected static $routes = [];

    /**
     * HTTP method (GET, POST).
     *
     * @var string
     */
    protected $method;

    /**
     * The URI pattern (e.g., /checkout/{id}).
     *
     * @var string
     */
    protected $pattern;

    /**
     * Controller and method to call.
     *
     * @var array
     */
    protected $action;

    /**
     * Optional middleware class.
     *
     * @var string|null
     */
    protected $middleware;

    /**
     * Param regex constraints (name => regex).
     *
     * @var array
     */
    protected $regex = [];

    public function __construct()
    {
        $this->regex = [];
    }

    /**
     * Bootstrap the router.
     *
     * @return void
     */
    public static function register()
    {
        add_action('init', [static::class, 'register_rewrite_rules']);
        add_filter('query_vars', [static::class, 'add_query_var']);
        add_action('template_redirect', [static::class, 'resolve']);
    }

    /**
     * Register a GET route.
     */
    public static function get($pattern, $action)
    {
        return static::add('GET', $pattern, $action);
    }

    /**
     * Register a POST route.
     */
    public static function post($pattern, $action)
    {
        return static::add('POST', $pattern, $action);
    }

    /**
     * Add a route.
     */
    protected static function add($method, $pattern, $action)
    {
        $route = new static();
        $route->method = strtoupper($method);
        $route->pattern = $pattern;
        $route->action = $action;

        static::$routes[] = $route;

        return $route;
    }

    /**
     * Convert pattern to regex and register the rewrite rule.
     */
    public static function register_rewrite_rules()
    {
        foreach (static::$routes as $route) {
            $regex = $route->get_formatted_pattern_regex();
            $query = 'index.php?sb_custom_route=' . static::pattern_to_key($route->pattern);
            add_rewrite_rule($regex, $query, 'top');
        }
    }

    /**
     * Add custom query var.
     */
    public static function add_query_var($vars)
    {
        $vars[] = 'sb_custom_route';
        return $vars;
    }

    /**
     * Match the current request to a route and dispatch it.
     */
    public static function resolve()
    {
        $query = get_query_var('sb_custom_route');

        if (empty($query)) {
            return;
        }

        if (!empty($query)) {
            $route = static::find_route($_SERVER['REQUEST_METHOD'], $query);

            if (empty($route)) {
                wp_die('Route not found.');
            }

            if (!class_exists($route->action[0]) || !method_exists($route->action[0], $route->action[1])) {
                wp_die('Controller or method not found.');
            }

            if (!empty($route->middleware)) {
                if (!$route->has_passed_middleware()) {
                    wp_die('Failed to pass middleware.');
                }
            }

            $controller = new $route->action[0];
            $method_name = $route->action[1];

            $params = static::extract_params($route->pattern);
            array_unshift($params, static::get_request_instance());

            if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] === $route->method) {
                $result = call_user_func_array([$controller, $method_name], $params);

                if (is_string($result)) {
                    echo $result;
                }

                exit;
            }

            wp_die('Method not allowed.');
        }
    }

    /**
     * Convert URI pattern to rewrite rule regex.
     */
    protected function get_formatted_pattern_regex()
    {
        $regex = preg_replace_callback('/\{(\w+)\}/', function ($matches) {
            $param = $matches[1];
            return isset($this->regex[$param]) ? '(' . $this->regex[$param] . ')' : '([^/]+)';
        }, trim($this->pattern, '/'));

        return '^' . $regex . '/?$';
    }

    /**
     * Match current URL to pattern and extract params.
     */
    protected static function extract_params($pattern)
    {
        $url = trim(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH), '/');
        $url_parts = explode('/', $url);
        $pattern_parts = explode('/', trim($pattern, '/'));

        $params = [];

        foreach ($pattern_parts as $i => $part) {
            if (preg_match('#^{(.+)}$#', $part)) {
                $params[] = isset($url_parts[$i]) ? $url_parts[$i] : null;
            }
        }

        return $params;
    }

    /**
     * Convert a pattern to a query-safe key.
     */
    protected static function pattern_to_key($pattern)
    {
        return str_replace('/', '.', $pattern);
    }

    /**
     * Convert a query-safe key back to pattern.
     */
    protected static function key_to_pattern($pattern)
    {
        return str_replace('.', '/', $pattern);
    }

    /**
     * Find a route by method and pattern key.
     */
    protected static function find_route($method, $key)
    {
        $pattern = static::key_to_pattern($key);

        foreach (static::$routes as $route) {
            if (strtolower($route->method) === strtolower($method) && $route->pattern === $pattern) {
                return $route;
            }
        }

        return null;
    }

    /**
     * Attach middleware to the route.
     */
    public function middleware($middleware)
    {
        $this->middleware = $middleware;
        return $this;
    }

    /**
     * Add regex pattern constraints to route parameters.
     */
    public function where($name, $regex)
    {
        $this->regex[$name] = $regex;
        return $this;
    }

    /**
     * Execute middleware.
     */
    protected function has_passed_middleware()
    {
        if (!$this->middleware) {
            return true;
        }

        if (!class_exists($this->middleware)) {
            throw new InvalidMiddlewareException(
                sprintf(__('Middleware %s not found', 'crowdfunding'), $this->middleware)
            );
        }

        /** @var Middleware $middleware */
        $middleware = new $this->middleware();
        return $middleware->handle(static::get_request_instance());
    }

    /**
     * Get the SiteRequest instance.
     */
    protected static function get_request_instance()
    {
        return SiteRequest::instance();
    }
}
