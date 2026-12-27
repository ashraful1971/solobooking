<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Routing;

defined( 'ABSPATH' ) || exit;

use ReflectionMethod;
use ReflectionNamedType;
use ReflectionParameter;
use Techimium\SoloBooking\Core\Exceptions\InvalidRouteActionException;
use Techimium\SoloBooking\Core\Foundation\Container;
use Techimium\SoloBooking\Core\Http\FormRequest;
use Techimium\SoloBooking\Core\Http\Request;
use WP_REST_Request;

/**
 * Calls a controller method with the arguments its signature asks for.
 *
 * @since 1.0.0
 */
class ControllerDispatcher {

	/**
	 * Resolves controllers and injected services.
	 *
	 * @since 1.0.0
	 * @var Container
	 */
	private Container $container;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param Container $container Resolves controllers and injected services.
	 */
	public function __construct( Container $container ) {
		$this->container = $container;
	}

	/**
	 * Run a controller method.
	 *
	 * A Request (or FormRequest, validated first) is built from $request, a scalar comes from
	 * the route parameter of the same name, and any other class from the container.
	 *
	 * @since 1.0.0
	 *
	 * @param string          $controller Controller class name.
	 * @param string          $method     Method to call.
	 * @param WP_REST_Request $request    The WordPress REST request.
	 * @return mixed What the controller returned.
	 * @throws InvalidRouteActionException When the controller or method does not exist.
	 */
	public function dispatch( string $controller, string $method, WP_REST_Request $request ) {
		if ( ! method_exists( $controller, $method ) ) {
			throw new InvalidRouteActionException(
				/* translators: %s = controller class and method name */
				esc_html( sprintf( __( 'Route action %s not found', 'solo-booking' ), $controller . '::' . $method ) )
			);
		}

		$arguments = array_map(
			fn ( ReflectionParameter $parameter ) => $this->resolve( $parameter, $request ),
			( new ReflectionMethod( $controller, $method ) )->getParameters()
		);

		return $this->container->make( $controller )->$method( ...$arguments );
	}

	/**
	 * Get the value for one method parameter.
	 *
	 * @since 1.0.0
	 *
	 * @param ReflectionParameter $parameter The parameter to fill.
	 * @param WP_REST_Request     $request   The WordPress REST request.
	 * @return mixed
	 */
	private function resolve( ReflectionParameter $parameter, WP_REST_Request $request ) {
		$type = $parameter->getType();
		$name = $type instanceof ReflectionNamedType ? $type->getName() : 'string';

		if ( ! class_exists( $name ) && ! interface_exists( $name ) ) {
			$value = $request->get_url_params()[ $parameter->getName() ] ?? '';

			return $name === 'int' ? (int) $value : (string) $value;
		}

		if ( ! is_a( $name, Request::class, true ) ) {
			return $this->container->make( $name );
		}

		$resolved = $name::fromWordPress( $request );

		if ( $resolved instanceof FormRequest ) {
			$resolved->validateResolved();
		}

		return $resolved;
	}
}
