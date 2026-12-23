<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Services\Settings\LayoutPreferences;
use Techimium\SoloBooking\Core\Exceptions\ValidationException;
use Techimium\SoloBooking\Core\Http\Request;
use Techimium\SoloBooking\Core\Http\Response;

class PreferenceController {

	private LayoutPreferences $preferences;

	public function __construct( LayoutPreferences $preferences ) {
		$this->preferences = $preferences;
	}

	public function update( Request $request ): Response {
		$changes = array_intersect_key( (array) $request->get_body(), LayoutPreferences::DEFAULTS );

		foreach ( $changes as $value ) {
			if ( ! is_bool( $value ) ) {
				throw new ValidationException( esc_html__( 'Layout preferences must be true or false.', 'solo-booking' ) );
			}
		}

		return Response::create()->json(
			array(
				'success' => true,
				'data'    => $this->preferences->update( get_current_user_id(), $changes ),
			),
			Response::OK
		);
	}
}
