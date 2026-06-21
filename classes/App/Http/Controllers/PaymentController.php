<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\Core\Contracts\Request;
use Techimium\SoloBooking\Core\Response;

class PaymentController {

	public function index( Request $request ): Response {
		$page = (int) ( $request->page ?? 1 );

		return Response::create()->json(
			array(
				'success' => true,
				'data'    => Payment::query()->paginate( $page ) ?? array(),
			),
			Response::OK
		);
	}

	public function destroy( Request $request ): Response {
		Payment::query()->where( 'id', (int) $request->id )->delete();

		return Response::create()->json(
			array(
				'success' => true,
				'message' => __( 'Payment has been deleted', 'solo-booking' ),
				'data'    => array(),
			),
			Response::OK
		);
	}
}
