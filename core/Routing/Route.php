<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Routing;

defined( 'ABSPATH' ) || exit;

use Closure;
use SplObjectStorage;
use Techimium\SoloBooking\Core\Exceptions\ApiExceptionHandler;
use Techimium\SoloBooking\Core\Exceptions\InvalidMiddlewareException;
use Techimium\SoloBooking\Core\Http\Request;
use Throwable;
use WP_Error;
use WP_REST_Request;
use function Techimium\SoloBooking\app;

/**
 * Declares the plugin's REST routes and registers them with WordPress.
 *
 * @since 1.0.0
 */
class Route {

	/**
	 * REST namespace shared by every route.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	protected static string $namespace = '';

	/**
	 * Every declared route.
	 *
	 * @since 1.0.0
	 * @var self[]
	 */
	protected static array $routes = [];

	/**
	 * Options of the groups being declared, innermost last.
	 *
	 * @since 1.0.0
	 * @var array<int,array<string,mixed>>
	 */
	protected static array $groupStack = [];

	/**
	 * HTTP method.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	protected string $method = 'GET';

	/**
	 * Path with `{parameter}` placeholders.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	protected string $endpoint = '';

	/**
	 * Controller class and method.
	 *
	 * @since 1.0.0
	 * @var array{0: string, 1: string}
	 */
	protected array $action = [ '', '' ];

	/**
	 * Middleware to run in order; the first to return anything but true stops the request.
	 *
	 * @since 1.0.0
	 * @var string[]
	 */
	protected array $middleware = [];

	/**
	 * Pattern per path parameter.
	 *
	 * @since 1.0.0
	 * @var array<string,string>
	 */
	protected array $patterns = [];

	/**
	 * Set the REST namespace, e.g. `solo-booking/v1`.
	 *
	 * @since 1.0.0
	 *
	 * @param string $namespace The namespace.
	 * @return void
	 */
	public static function setNamespace( string $namespace ): void {
		static::$namespace = $namespace;
	}

	/**
	 * Declare a GET route.
	 *
	 * @since 1.0.0
	 *
	 * @param string                      $endpoint Path.
	 * @param array{0: string, 1: string} $action   Controller class and method.
	 * @return self
	 */
	public static function get( string $endpoint, array $action ): self {
		return static::add( 'GET', $endpoint, $action );
	}

	/**
	 * Declare a POST route.
	 *
	 * @since 1.0.0
	 *
	 * @param string                      $endpoint Path.
	 * @param array{0: string, 1: string} $action   Controller class and method.
	 * @return self
	 */
	public static function post( string $endpoint, array $action ): self {
		return static::add( 'POST', $endpoint, $action );
	}

	/**
	 * Declare a PUT route.
	 *
	 * @since 1.0.0
	 *
	 * @param string                      $endpoint Path.
	 * @param array{0: string, 1: string} $action   Controller class and method.
	 * @return self
	 */
	public static function put( string $endpoint, array $action ): self {
		return static::add( 'PUT', $endpoint, $action );
	}

	/**
	 * Declare a PATCH route.
	 *
	 * @since 1.0.0
	 *
	 * @param string                      $endpoint Path.
	 * @param array{0: string, 1: string} $action   Controller class and method.
	 * @return self
	 */
	public static function patch( string $endpoint, array $action ): self {
		return static::add( 'PATCH', $endpoint, $action );
	}

	/**
	 * Declare a DELETE route.
	 *
	 * @since 1.0.0
	 *
	 * @param string                      $endpoint Path.
	 * @param array{0: string, 1: string} $action   Controller class and method.
	 * @return self
	 */
	public static function delete( string $endpoint, array $action ): self {
		return static::add( 'DELETE', $endpoint, $action );
	}

	/**
	 * Declare index, store, show, update and destroy routes for a controller.
	 *
	 * @since 1.0.0
	 *
	 * @param string $name       Base path, e.g. `bookings`.
	 * @param string $controller Controller class.
	 * @return void
	 */
	public static function resource( string $name, string $controller ): void {
		static::get( "/{$name}", [ $controller, 'index' ] );
		static::post( "/{$name}", [ $controller, 'store' ] );
		static::get( "/{$name}/{id}", [ $controller, 'show' ] )->where( 'id', '\d+' );
		static::put( "/{$name}/{id}", [ $controller, 'update' ] )->where( 'id', '\d+' );
		static::delete( "/{$name}/{id}", [ $controller, 'destroy' ] )->where( 'id', '\d+' );
	}

	/**
	 * Declare routes that share a prefix or middleware.
	 *
	 * @since 1.0.0
	 *
	 * @param array{prefix?: string, middleware?: string|string[]} $options Shared options.
	 * @param Closure                                              $routes  Declares the routes.
	 * @return void
	 */
	public static function group( array $options, Closure $routes ): void {
		static::$groupStack[] = $options;

		$routes();

		array_pop( static::$groupStack );
	}

	/**
	 * Get every declared route.
	 *
	 * @since 1.0.0
	 *
	 * @return self[]
	 */
	public static function getRoutes(): array {
		return static::$routes;
	}

	/**
	 * Add middleware to this route.
	 *
	 * @since 1.0.0
	 *
	 * @param string|string[] $middleware Class name(s), optionally with `:parameter,parameter`.
	 * @return self
	 */
	public function middleware( $middleware ): self {
		$this->middleware = array_values( array_unique( array_merge( $this->middleware, (array) $middleware ) ) );

		return $this;
	}

	/**
	 * Restrict a path parameter to a pattern.
	 *
	 * @since 1.0.0
	 *
	 * @param string $parameter Parameter name.
	 * @param string $pattern   Regular expression without delimiters.
	 * @return self
	 */
	public function where( string $parameter, string $pattern ): self {
		$this->patterns[ $parameter ] = $pattern;

		return $this;
	}

	/**
	 * Register the route with WordPress.
	 *
	 * @since 1.0.0
	 *
	 * @return void
	 */
	public function register(): void {
		register_rest_route(
			static::$namespace,
			$this->pattern(),
			[
				'methods'             => $this->method,
				'callback'            => $this->callback(),
				'permission_callback' => $this->permissionCallback(),
			]
		);
	}

	/**
	 * Declare a route and apply the options of the group it is in.
	 *
	 * @since 1.0.0
	 *
	 * @param string                      $method   HTTP method.
	 * @param string                      $endpoint Path.
	 * @param array{0: string, 1: string} $action   Controller class and method.
	 * @return self
	 */
	protected static function add( string $method, string $endpoint, array $action ): self {
		$route           = new static();
		$route->method   = $method;
		$route->endpoint = $endpoint;
		$route->action   = $action;

		foreach ( array_reverse( static::$groupStack ) as $group ) {
			if ( ! empty( $group['prefix'] ) ) {
				$route->endpoint = '/' . trim( $group['prefix'], '/' ) . $route->endpoint;
			}
		}

		foreach ( static::$groupStack as $group ) {
			$route->middleware( $group['middleware'] ?? [] );
		}

		static::$routes[] = $route;

		return $route;
	}

	/**
	 * Get the path as the regular expression register_rest_route() expects.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 */
	protected function pattern(): string {
		return (string) preg_replace_callback(
			'/\{(\w+)\}/',
			fn ( array $matches ) => '(?P<' . $matches[1] . '>' . ( $this->patterns[ $matches[1] ] ?? '[^/]+' ) . ')',
			$this->endpoint
		);
	}

	/**
	 * Get the callback that runs the controller and turns exceptions into error responses.
	 *
	 * @since 1.0.0
	 *
	 * @return Closure
	 */
	protected function callback(): Closure {
		return function ( WP_REST_Request $request ) {
			try {
				return app( ControllerDispatcher::class )->dispatch( $this->action[0], $this->action[1], $request );
			} catch ( Throwable $exception ) {
				return ApiExceptionHandler::getResponse( $exception );
			}
		};
	}

	/**
	 * Get the permission callback that runs the middleware.
	 *
	 * @since 1.0.0
	 *
	 * @return callable
	 * @throws InvalidMiddlewareException When a middleware class does not exist.
	 */
	protected function permissionCallback(): callable {
		if ( ! $this->middleware ) {
			return '__return_true';
		}

		foreach ( $this->middleware as $middleware ) {
			if ( ! class_exists( explode( ':', $middleware, 2 )[0] ) ) {
				throw new InvalidMiddlewareException(
					/* translators: %s = middleware class name */
					esc_html( sprintf( __( 'Middleware %s not found', 'solo-booking' ), $middleware ) )
				);
			}
		}

		// WordPress calls a permission callback again for the Allow header (rest_send_allow_header),
		// so each request runs the middleware once and reuses the result; rate limits count it once.
		$checked = new SplObjectStorage();

		return function ( WP_REST_Request $request ) use ( $checked ) {
			if ( ! isset( $checked[ $request ] ) ) {
				$checked[ $request ] = $this->runMiddleware( Request::fromWordPress( $request ) );
			}

			return $checked[ $request ];
		};
	}

	/**
	 * Run the middleware in order until one refuses the request.
	 *
	 * @since 1.0.0
	 *
	 * @param Request $request The request.
	 * @return true|WP_Error
	 */
	private function runMiddleware( Request $request ) {
		foreach ( $this->middleware as $middleware ) {
			[ $class, $parameters ] = array_pad( explode( ':', $middleware, 2 ), 2, '' );

			$parameters = '' === $parameters ? [] : explode( ',', $parameters );
			$result     = app( $class )->handle( $request, ...$parameters );

			if ( true !== $result ) {
				return $result;
			}
		}

		return true;
	}
}
