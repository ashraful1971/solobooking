<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Http\Requests\PaymentFiltersRequest;
use Techimium\SoloBooking\App\Services\Payment\PaymentReport;
use Techimium\SoloBooking\Core\Http\Request;
use Techimium\SoloBooking\Core\Http\Response;

/** Read-only: payments are an audit trail; the owner's only action is the booking's Mark as paid. */
class PaymentController {

	private PaymentReport $report;

	public function __construct( PaymentReport $report ) {
		$this->report = $report;
	}

	public function index( Request $request ): Response {
		$filters = new PaymentFiltersRequest();

		return $this->ok( $this->report->list( $filters->filters( $request->all() ), $filters->listing( $request->all() ) ) );
	}

	public function summary( Request $request ): Response {
		return $this->ok( $this->report->summary( ( new PaymentFiltersRequest() )->filters( $request->all() ) ) );
	}

	public function export( Request $request ): Response {
		$filters = new PaymentFiltersRequest();

		return $this->ok( $this->report->export( $filters->filters( $request->all() ), $filters->listing( $request->all() ) ) );
	}

	private function ok( array $data ): Response {
		return Response::create()->json(
			array(
				'success' => true,
				'data'    => $data,
			),
			Response::OK
		);
	}
}
