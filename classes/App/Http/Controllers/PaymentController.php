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
				'data'    => Payment::query()->paginate( $page ),
			),
			Response::OK
		);
	}
}
