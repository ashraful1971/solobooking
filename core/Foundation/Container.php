<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Foundation;

defined( 'ABSPATH' ) || exit;

use Closure;
use ReflectionClass;
use ReflectionException;
use ReflectionNamedType;
use RuntimeException;

/**
 * Lightweight dependency injection container.
 *
 * Supports: interface binding, singletons, pre-built instances, and
 * constructor auto-wiring via reflection. Extend as new capabilities
 * are needed — the five public methods are the stable contract.
 */
class Container {

	/** @var array<string, array{concrete: Closure|string, shared: bool}> */
	protected array $bindings = array();

	/** @var array<string, mixed> */
	protected array $instances = array();

	/** @var list<string> — tracks in-progress resolutions for cycle detection */
	protected array $building = array();

	/**
	 * Register a binding. $concrete may be a class name or a factory closure.
	 * Omit $concrete to bind a class to itself (useful for singletons).
	 *
	 * @param Closure|string|null $concrete
	 */
	public function bind( string $abstract, $concrete = null, bool $shared = false ): void {
		$this->bindings[ $abstract ] = array(
			'concrete' => $concrete ?? $abstract,
			'shared'   => $shared,
		);
	}

	/**
	 * Register a shared (singleton) binding.
	 * The first resolution is cached; subsequent calls return the same instance.
	 *
	 * @param Closure|string|null $concrete
	 */
	public function singleton( string $abstract, $concrete = null ): void {
		$this->bind( $abstract, $concrete, true );
	}

	/**
	 * Register an already-constructed instance as a permanent singleton.
	 *
	 * @param mixed $instance
	 */
	public function instance( string $abstract, $instance ): void {
		$this->instances[ $abstract ] = $instance;
	}

	/**
	 * Return true when the abstract has a binding or a stored instance.
	 */
	public function bound( string $abstract ): bool {
		return isset( $this->bindings[ $abstract ] ) || isset( $this->instances[ $abstract ] );
	}

	/**
	 * Resolve an abstract type out of the container.
	 *
	 * Resolution order:
	 *   1. Pre-built / singleton instance
	 *   2. Explicit binding (concrete class or factory closure)
	 *   3. Auto-wiring: reflect $abstract directly if no binding exists
	 *
	 * @return mixed
	 */
	public function make( string $abstract, array $parameters = array() ) {
		if ( isset( $this->instances[ $abstract ] ) ) {
			return $this->instances[ $abstract ];
		}

		if ( in_array( $abstract, $this->building, true ) ) {
			throw new RuntimeException( esc_html( "Circular dependency detected while resolving [$abstract]." ) );
		}

		$concrete = $this->bindings[ $abstract ]['concrete'] ?? $abstract;
		$shared   = $this->bindings[ $abstract ]['shared'] ?? false;

		$this->building[] = $abstract;

		try {
			$object = $this->build( $concrete, $parameters );
		} finally {
			array_pop( $this->building );
		}

		if ( $shared ) {
			$this->instances[ $abstract ] = $object;
		}

		return $object;
	}

	// ── Internals ────────────────────────────────────────────────────────────

	/**
	 * @param Closure|string $concrete
	 * @return mixed
	 */
	protected function build( $concrete, array $parameters ) {
		if ( $concrete instanceof Closure ) {
			return $concrete( $this, $parameters );
		}

		try {
			$reflector = new ReflectionClass( $concrete );
		} catch ( ReflectionException $e ) {
			// phpcs:ignore WordPress.Security.EscapeOutput.ExceptionNotEscaped -- $e is the previous exception object, not output
			throw new RuntimeException( esc_html( "Target class [$concrete] does not exist." ), 0, $e );
		}

		if ( ! $reflector->isInstantiable() ) {
			throw new RuntimeException(
				esc_html( "Target [$concrete] is not instantiable. Did you forget to bind it to a concrete class?" )
			);
		}

		$constructor = $reflector->getConstructor();

		if ( $constructor === null ) {
			return new $concrete();
		}

		return $reflector->newInstanceArgs(
			$this->resolve_dependencies( $constructor->getParameters(), $parameters )
		);
	}

	/**
	 * @param \ReflectionParameter[] $params
	 */
	protected function resolve_dependencies( array $params, array $overrides ): array {
		$resolved = array();

		foreach ( $params as $param ) {
			// Caller-supplied primitive wins over everything
			if ( array_key_exists( $param->getName(), $overrides ) ) {
				$resolved[] = $overrides[ $param->getName() ];
				continue;
			}

			$type = $param->getType();

			// Class/interface type hint → recurse through the container. An
			// explicit binding always wins; otherwise an optional param falls
			// back to its default instead of blind-constructing the class
			// (e.g. ?DateTimeZone $tz = null must stay null, not autowire).
			if ( $type instanceof ReflectionNamedType && ! $type->isBuiltin() ) {
				if ( $this->bound( $type->getName() ) || ! $param->isDefaultValueAvailable() ) {
					$resolved[] = $this->make( $type->getName() );
				} else {
					$resolved[] = $param->getDefaultValue();
				}
				continue;
			}

			// Primitive with a default → use it
			if ( $param->isDefaultValueAvailable() ) {
				$resolved[] = $param->getDefaultValue();
				continue;
			}

			$declaringClass = $param->getDeclaringClass();
			$className      = $declaringClass !== null ? $declaringClass->getName() : 'unknown';

			throw new RuntimeException(
				esc_html( "Cannot resolve \${$param->getName()} in [{$className}]: no binding, no type hint, and no default value." )
			);
		}

		return $resolved;
	}
}
