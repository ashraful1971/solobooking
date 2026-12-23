<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\WordPress;

defined( 'ABSPATH' ) || exit;


/**
 * Class Hook
 */
abstract class Hook {

	const ACTION = 'action';
	const FILTER = 'filter';

	/**
	 * Get the WordPress hook to listen to, e.g. 'init'.
	 *
	 * @return string
	 */
	abstract public function getName(): string;

	/**
	 * Get the hook type: Hook::ACTION or Hook::FILTER.
	 *
	 * @return string
	 */
	abstract public function getType(): string;

	/**
	 * Run when the hook fires. The return value only matters for filters.
	 *
	 * @param mixed ...$args Arguments passed to the hook.
	 * @return mixed
	 */
	abstract public function handle( ...$args );

	/**
	 * Get the priority for this hook. Can be overridden by subclasses.
	 *
	 * @return int Hook priority. Lower numbers correspond to earlier execution.
	 */
	public function getPriority(): int {
		return 10;
	}

	/**
	 * Get the number of arguments accepted by the hook callback.
	 * Can be overridden by subclasses.
	 *
	 * @return int Number of accepted arguments.
	 */
	public function getArgsCount(): int {
		return 1;
	}
}
