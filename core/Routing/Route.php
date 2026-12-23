<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Routing;

defined( 'ABSPATH' ) || exit;

use Closure;
use Techimium\SoloBooking\Core\Exceptions\ApiExceptionHandler;
use Techimium\SoloBooking\Core\Exceptions\InvalidMiddlewareException;
use Techimium\SoloBooking\Core\Exceptions\InvalidRouteActionException;
use Techimium\SoloBooking\Core\Http\Request;
use function Techimium\SoloBooking\app;

/**
 * Handles route registration and middleware for the Solo Booking REST API.
 *
 * @since 3.0.0
 */
class Route {

	/**
	 * REST API namespace.
	 *
	 * @since 3.0.0
	 * @var string
	 */
	protected static $namespace = '';

	/**
	 * Array of registered routes.
	 *
	 * @since 3.0.0
	 * @var array
	 */
	protected static $routes = array();

	/**
	 * Group stack to hold the group options.
	 *
	 * @since 3.0.0
	 * @var array
	 */
	protected static $group_stack = array();

	/**
	 * HTTP method for the route.
	 *
	 * @since 3.0.0
	 * @var string
	 */
	protected $method;

	/**
	 * The endpoint path for the route.
	 *
	 * @since 3.0.0
	 * @var string
	 */
	protected $endpoint;

	/**
	 * Controller class and method for handling the route.
	 *
	 * @since 3.0.0
	 * @var array
	 */
	protected $action;

	/**
	 * Middleware classes, run in order; the first to return anything but true stops the request.
	 *
	 * @since 3.0.0
	 * @var string[]
	 */
	protected $middleware = array();

	/**
	 * Regex patterns.
	 *
	 * @since 3.0.0
	 * @var array
	 */
	protected $patterns = array();

	/**
	 * Set the API namespace for all registered routes.
	 *
	 * @since 3.0.0
	 *
	 * @param string $namespace The namespace for REST API routes.
	 * @return void
	 */
	public static function set_namespace( string $namespace ) {
		static::$namespace = $namespace;
	}

	/**
	 * Attach middleware to the current route.
	 *
	 * @since 3.0.0
	 *
	 * @param string|string[] $middleware Fully qualified middleware class name(s).
	 * @return $this
	 */
	public function middleware( $middleware ) {
		$this->middleware = array_values( array_unique( array_merge( $this->middleware, (array) $middleware ) ) );

		return $this;
	}

	/**
	 * Set a regex pattern for the specific route param.
	 *
	 * @since 3.0.0
	 *
	 * @param string $name
	 * @param string $regex
	 * @return static
	 */
	public function where( string $name, string $regex ) {
		$this->patterns[ $name ] = $regex;

		return $this;
	}

	/**
	 * Get the endpoint in proper format that register_rest_route() expects.
	 *
	 * @return void
	 */
	protected function get_formatted_endpoint() {
		return preg_replace_callback(
			'/\{(\w+)\}/',
			function ( $matches ) {
				$param   = $matches[1];
				$pattern = isset( $this->patterns[ $param ] ) ? $this->patterns[ $param ] : '[^/]+';
				return '(?P<' . $param . '>' . $pattern . ')';
			},
			$this->endpoint
		);
	}

	/**
	 * Register a GET route.
	 *
	 * @since 3.0.0
	 *
	 * @param string $endpoint The route endpoint.
	 * @param array  $action   The controller and method to handle the route.
	 * @return static
	 */
	public static function get( string $endpoint, array $action ) {
		$instance           = new static();
		$instance->method   = 'get';
		$instance->endpoint = $endpoint;
		$instance->action   = $action;

		$instance->apply_group_options();

		static::$routes[] = $instance;

		return $instance;
	}

	/**
	 * Register a POST route.
	 *
	 * @since 3.0.0
	 *
	 * @param string      $endpoint   The route endpoint.
	 * @param array       $action     The controller and method to handle the route.
	 * @return static
	 */
	public static function post( string $endpoint, array $action ) {
		$instance           = new static();
		$instance->method   = 'post';
		$instance->endpoint = $endpoint;
		$instance->action   = $action;

		$instance->apply_group_options();

		static::$routes[] = $instance;

		return $instance;
	}

	/**
	 * Register a PUT route.
	 *
	 * @since 3.0.0
	 *
	 * @param string      $endpoint   The route endpoint.
	 * @param array       $action     The controller and method to handle the route.
	 * @return static
	 */
	public static function put( string $endpoint, array $action ) {
		$instance           = new static();
		$instance->method   = 'put';
		$instance->endpoint = $endpoint;
		$instance->action   = $action;

		$instance->apply_group_options();

		static::$routes[] = $instance;

		return $instance;
	}

	/**
	 * Register a PATCH route.
	 *
	 * @since 3.0.0
	 *
	 * @param string      $endpoint   The route endpoint.
	 * @param array       $action     The controller and method to handle the route.
	 * @return static
	 */
	public static function patch( string $endpoint, array $action ) {
		$instance           = new static();
		$instance->method   = 'patch';
		$instance->endpoint = $endpoint;
		$instance->action   = $action;

		$instance->apply_group_options();

		static::$routes[] = $instance;

		return $instance;
	}

	/**
	 * Register a DELETE route.
	 *
	 * @since 3.0.0
	 *
	 * @param string      $endpoint   The route endpoint.
	 * @param array       $action     The controller and method to handle the route.
	 * @return static
	 */
	public static function delete( string $endpoint, array $action ) {
		$instance           = new static();
		$instance->method   = 'delete';
		$instance->endpoint = $endpoint;
		$instance->action   = $action;

		$instance->apply_group_options();

		static::$routes[] = $instance;

		return $instance;
	}

	/**
	 * Register a RESTful resource controller with optional middleware.
	 *
	 * @since 3.0.0
	 *
	 * @param string $name The base URI for the resource (e.g., 'bookings').
	 * @param string $controller The controller class.
	 * @param string|string[] $middleware Optional middleware.
	 * @return void
	 */
	public static function resource( string $name, string $controller, $middleware = array() ) {
		// Index - GET /resource
		static::get( "/{$name}", array( $controller, 'index' ) )->middleware( $middleware );

		// Store - POST /resource
		static::post( "/{$name}", array( $controller, 'store' ) )->middleware( $middleware );

		// Show - GET /resource/{id}
		static::get( "/{$name}/{id}", array( $controller, 'show' ) )
			->where( 'id', '\d+' )
			->middleware( $middleware );

		// Update - PUT /resource/{id}
		static::put( "/{$name}/{id}", array( $controller, 'update' ) )
			->where( 'id', '\d+' )
			->middleware( $middleware );

		// Destroy - DELETE /resource/{id}
		static::delete( "/{$name}/{id}", array( $controller, 'destroy' ) )
			->where( 'id', '\d+' )
			->middleware( $middleware );
	}


	/**
	 * Register a group of routes with shared options.
	 *
	 * This method allows grouping routes under common configuration options
	 * like middleware, or prefix. The closure receives the context
	 * of the group and defines the routes within it.
	 *
	 * @since 3.0.0
	 *
	 * @param array    $options  The shared configuration options for the group.
	 * @param \Closure $closure The callback that defines the grouped routes.
	 *
	 * @return void
	 */
	public static function group( array $options, Closure $closure ) {
		static::$group_stack[] = $options;

		$closure();

		array_pop( static::$group_stack );
	}

	/**
	 * Get all registered routes.
	 *
	 * @since 3.0.0
	 *
	 * @return array
	 */
	public static function get_routes() {
		return static::$routes;
	}

	/**
	 * Apply route group options like prefix and middleware to the route.
	 *
	 * This method is typically called when a route is defined within a group,
	 * applying any shared prefix or middleware from the group stack.
	 *
	 * @since 3.0.0
	 *
	 * @return void
	 */
	public function apply_group_options() {
		if ( ! empty( static::$group_stack ) ) {
			$group = end( static::$group_stack );

			if ( ! empty( $group['prefix'] ) ) {
				$this->endpoint = rtrim( $group['prefix'], '/' ) . '/' . ltrim( $this->endpoint, '/' );
			}

			if ( ! empty( $group['middleware'] ) ) {
				$this->middleware( $group['middleware'] );
			}
		}
	}

	/**
	 * Register the route with WordPress.
	 *
	 * @since 3.0.0
	 *
	 * @return void
	 */
	public function register() {
		register_rest_route(
			static::$namespace,
			$this->get_formatted_endpoint(),
			array(
				'methods'             => strtoupper( $this->method ),
				'callback'            => $this->resolve_route(),
				'permission_callback' => $this->resolve_middleware(),
			)
		);
	}

	/**
	 * Resolve the route handler.
	 *
	 * @since 3.0.0
	 *
	 * @return callable
	 * @throws InvalidRouteActionException
	 */
	protected function resolve_route(): callable {
		return function ( $restRequest ) {
			$request = Request::from_wp_rest_request( $restRequest );

			if ( ! is_array( $this->action ) || count( $this->action ) !== 2 ) {
				throw new InvalidRouteActionException(
					/* translators: %s = route endpoint path */
					esc_html( sprintf( __( 'Invalid action for route %s', 'solo-booking' ), $this->endpoint ) )
				);
			}

			[$controller, $method] = $this->action;

			if ( ! class_exists( $controller ) ) {
				throw new InvalidRouteActionException(
					/* translators: %s = controller class name */
					esc_html( sprintf( __( 'Controller %s not found', 'solo-booking' ), $controller ) )
				);
			}

			$controllerInstance = app()->make( $controller );

			if ( ! method_exists( $controllerInstance, $method ) ) {
				throw new InvalidRouteActionException(
					/* translators: 1: method name, 2: controller class name */
					esc_html( sprintf( __( 'Method %1$s not found on %2$s', 'solo-booking' ), $method, $controller ) )
				);
			}

			try {
				return $controllerInstance->$method( $request );
			} catch ( \Throwable $exception ) {
				return ApiExceptionHandler::get_response( $exception );
			}
		};
	}

	/**
	 * Resolve the middleware handler.
	 *
	 * @since 3.0.0
	 *
	 * @return callable
	 * @throws InvalidMiddlewareException
	 */
	protected function resolve_middleware() {
		if ( empty( $this->middleware ) ) {
			// Public route. WP requires an explicit permission_callback since 5.5;
			// null triggers a _doing_it_wrong notice on every REST bootstrap.
			return '__return_true';
		}

		foreach ( $this->middleware as $middleware ) {
			if ( ! class_exists( $middleware ) ) {
				throw new InvalidMiddlewareException(
					/* translators: %s = middleware class name */
					esc_html( sprintf( __( 'Middleware %s not found', 'solo-booking' ), $middleware ) )
				);
			}
		}

		// WordPress calls a permission callback again for the Allow header (rest_send_allow_header),
		// so each request runs the middleware once and reuses the result; rate limits count it once.
		$checked = new \SplObjectStorage();

		return function ( $restRequest ) use ( $checked ) {
			if ( is_object( $restRequest ) && $checked->contains( $restRequest ) ) {
				return $checked[ $restRequest ];
			}

			$result  = true;
			$request = Request::from_wp_rest_request( $restRequest );

			foreach ( $this->middleware as $middleware ) {
				$result = ( new $middleware() )->handle( $request );

				if ( true !== $result ) {
					break;
				}
			}

			if ( is_object( $restRequest ) ) {
				$checked[ $restRequest ] = $result;
			}

			return $result;
		};
	}
}
