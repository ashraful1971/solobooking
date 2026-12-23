<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Database;

defined( 'ABSPATH' ) || exit;

/**
 * Describes how two models relate; Model::loadRelations() runs it as one query for
 * a whole set of parents. Create it with Model::belongsTo() / Model::hasOne() / Model::hasMany().
 */
final class Relation {

	public const BELONGS_TO = 'belongsTo';
	public const HAS_ONE    = 'hasOne';
	public const HAS_MANY   = 'hasMany';

	public string $type;

	/** @var string Related model class. */
	public string $related;

	/** @var string Column holding the link: on the parent for belongsTo, on the related model for hasOne/hasMany. */
	public string $foreignKey;

	/** @var string Column the link points at: on the related model for belongsTo, on the parent for hasOne/hasMany. */
	public string $localKey;

	public function __construct( string $type, string $related, string $foreignKey, string $localKey ) {
		$this->type       = $type;
		$this->related    = $related;
		$this->foreignKey = $foreignKey;
		$this->localKey   = $localKey;
	}
}
