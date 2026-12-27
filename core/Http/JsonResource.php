<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Http;

defined( 'ABSPATH' ) || exit;

use JsonSerializable;

/**
 * Turns a model or DTO into the exact JSON the API promises.
 *
 * Every field is listed in toArray(), so adding a database column never leaks it.
 *
 * @since 1.0.0
 */
abstract class JsonResource implements JsonSerializable {

	/**
	 * The model or DTO being presented.
	 *
	 * @since 1.0.0
	 * @var mixed
	 */
	protected $resource;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed $resource The model or DTO to present.
	 */
	final public function __construct( $resource ) {
		$this->resource = $resource;
	}

	/**
	 * Get the fields to send.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,mixed>
	 */
	abstract public function toArray(): array;

	/**
	 * Wrap one model or DTO.
	 *
	 * @since 1.0.0
	 *
	 * @param mixed $resource The model or DTO to present.
	 * @return static
	 */
	public static function make( $resource ): self {
		return new static( $resource );
	}

	/**
	 * Present a list.
	 *
	 * @since 1.0.0
	 *
	 * @param iterable<mixed> $resources Models or DTOs.
	 * @return array<int,array<string,mixed>>
	 */
	public static function collection( iterable $resources ): array {
		$items = [];

		foreach ( $resources as $resource ) {
			$items[] = static::make( $resource )->toArray();
		}

		return $items;
	}

	/**
	 * Present the `results` of a page returned by QueryBuilder::paginate().
	 *
	 * @since 1.0.0
	 *
	 * @param array<string,mixed> $page Page envelope.
	 * @return array<string,mixed>
	 */
	public static function page( array $page ): array {
		$page['results'] = static::collection( $page['results'] );

		return $page;
	}

	/**
	 * Create the response that carries this resource.
	 *
	 * @since 1.0.0
	 *
	 * @param string $message Translated message for the user.
	 * @param int    $status  HTTP status code.
	 * @return Response
	 */
	public function response( string $message = '', int $status = Response::OK ): Response {
		return Response::success( $this->toArray(), $message, $status );
	}

	/**
	 * Allow the resource to be nested in other data.
	 *
	 * @since 1.0.0
	 *
	 * @return array<string,mixed>
	 */
	public function jsonSerialize(): array {
		return $this->toArray();
	}
}
