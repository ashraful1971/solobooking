<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Database;

defined( 'ABSPATH' ) || exit;

/**
 * Describes how two models relate; Model::loadRelations() runs it as one query for
 * a whole set of parents. Create it with Model::belongsTo() / Model::hasOne() / Model::hasMany().
 *
 * @since 1.0.0
 */
final class Relation {

	/**
	 * This row points at one other row.
	 *
	 * @since 1.0.0
	 */
	public const BELONGS_TO = 'belongsTo';

	/**
	 * One other row points at this one.
	 *
	 * @since 1.0.0
	 */
	public const HAS_ONE = 'hasOne';

	/**
	 * Other rows point at this one.
	 *
	 * @since 1.0.0
	 */
	public const HAS_MANY = 'hasMany';

	/**
	 * One of the constants above.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $type;

	/**
	 * Model class on the other side.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $related;

	/**
	 * Column that points at the other table.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $foreignKey;

	/**
	 * Column the foreign key refers to.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	public string $localKey;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param string $type       One of the constants above.
	 * @param string $related    Model class on the other side.
	 * @param string $foreignKey Column that points at the other table.
	 * @param string $localKey   Column the foreign key refers to.
	 */
	public function __construct( string $type, string $related, string $foreignKey, string $localKey ) {
		$this->type       = $type;
		$this->related    = $related;
		$this->foreignKey = $foreignKey;
		$this->localKey   = $localKey;
	}
}
