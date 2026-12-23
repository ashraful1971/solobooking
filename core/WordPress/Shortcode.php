<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\WordPress;

defined( 'ABSPATH' ) || exit;

use Exception;

/**
 * A WordPress shortcode.
 *
 * @since 1.0.0
 */
abstract class Shortcode {

	/**
	 * Shortcode name.
	 *
	 * @since 1.0.0
	 * @var string
	 */
	protected string $name;

	/**
	 * Get the shortcode name.
	 *
	 * @since 1.0.0
	 *
	 * @return string
	 * @throws Exception
	 */
	public function getName(): string {
		if ( empty( $this->name ) ) {
			throw new Exception( 'Shortcode name is required' );
		}

		return $this->name;
	}

	/**
	 * The shortcode callback function.
	 *
	 * @since 1.0.0
	 *
	 * @param array  $attributes   Shortcode attributes, '' when there are none.
	 * @param string $content      Text between the opening and closing tag.
	 * @param string $shortcodeTag Name of the shortcode.
	 * @return string
	 */
	abstract public function callback( $attributes, string $content = '', string $shortcodeTag = '' );
}
