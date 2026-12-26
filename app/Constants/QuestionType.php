<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Constants;

defined( 'ABSPATH' ) || exit;

/**
 * Kinds of question a service can ask when it is booked.
 *
 * @since 1.0.0
 */
final class QuestionType {

	/**
	 * One line of text.
	 *
	 * @since 1.0.0
	 */
	const TEXT = 'text';

	/**
	 * Several lines of text.
	 *
	 * @since 1.0.0
	 */
	const TEXTAREA = 'textarea';

	/**
	 * One of the options the owner listed.
	 *
	 * @since 1.0.0
	 */
	const SELECT = 'select';

	/**
	 * A single yes tick.
	 *
	 * @since 1.0.0
	 */
	const CHECKBOX = 'checkbox';

	/**
	 * Every type.
	 *
	 * @since 1.0.0
	 */
	const ALL = [ self::TEXT, self::TEXTAREA, self::SELECT, self::CHECKBOX ];

	/**
	 * The stored value of a ticked checkbox.
	 *
	 * @since 1.0.0
	 */
	const CHECKED = 'yes';

	/**
	 * Longest answer of each type, in characters; a ticked checkbox is always CHECKED.
	 *
	 * @since 1.0.0
	 */
	const MAX_LENGTH = [
		self::TEXT     => 255,
		self::TEXTAREA => 2000,
		self::SELECT   => 255,
		self::CHECKBOX => 3,
	];
}
