<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Http\Requests\PreferenceRequest;
use Techimium\SoloBooking\App\Services\Settings\LayoutPreferences;
use Techimium\SoloBooking\Core\Http\Response;

/**
 * The signed-in user's layout preferences.
 *
 * @since 1.0.0
 */
class PreferenceController {

	/**
	 * Stores preferences per user.
	 *
	 * @since 1.0.0
	 * @var LayoutPreferences
	 */
	private LayoutPreferences $preferences;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param LayoutPreferences $preferences Stores preferences per user.
	 */
	public function __construct( LayoutPreferences $preferences ) {
		$this->preferences = $preferences;
	}

	/**
	 * Change preferences.
	 *
	 * @since 1.0.0
	 *
	 * @param PreferenceRequest $request The request.
	 * @return Response
	 */
	public function update( PreferenceRequest $request ): Response {
		return Response::success( $this->preferences->update( get_current_user_id(), $request->validated() ) );
	}
}
