<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\WordPress;

defined( 'ABSPATH' ) || exit;

use Exception;

abstract class Shortcode {

	/**
	 * Shortcode name.
	 *
	 * @var string
	 */
	protected $name;

	/**
	 * Get the shortcode name.
	 *
	 * @return void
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
	 * @param array  $attributes
	 * @param string $content
	 * @param string $shortcodeTag
	 * @return string
	 */
	abstract public function callback( $attributes, string $content = '', string $shortcodeTag = '' );
}
