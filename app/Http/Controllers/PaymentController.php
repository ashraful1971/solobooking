<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\App\Http\Controllers;

defined( 'ABSPATH' ) || exit;

use Techimium\SoloBooking\App\Http\Requests\PaymentFiltersRequest;
use Techimium\SoloBooking\App\Http\Resources\PaymentResource;
use Techimium\SoloBooking\App\Http\Resources\PaymentSummaryResource;
use Techimium\SoloBooking\App\Services\Payment\PaymentExport;
use Techimium\SoloBooking\App\Services\Payment\PaymentReport;
use Techimium\SoloBooking\Core\Http\Response;

/**
 * The Payments screen. Payments are an audit trail, so they are read-only.
 *
 * @since 1.0.0
 */
class PaymentController {

	/**
	 * Reads payments.
	 *
	 * @since 1.0.0
	 * @var PaymentReport
	 */
	private PaymentReport $report;

	/**
	 * Builds the CSV.
	 *
	 * @since 1.0.0
	 * @var PaymentExport
	 */
	private PaymentExport $export;

	/**
	 * Constructor.
	 *
	 * @since 1.0.0
	 *
	 * @param PaymentReport $report Reads payments.
	 * @param PaymentExport $export Builds the CSV.
	 */
	public function __construct( PaymentReport $report, PaymentExport $export ) {
		$this->report = $report;
		$this->export = $export;
	}

	/**
	 * List payments.
	 *
	 * @since 1.0.0
	 *
	 * @param PaymentFiltersRequest $request The request.
	 * @return Response
	 */
	public function index( PaymentFiltersRequest $request ): Response {
		return Response::success( PaymentResource::page( $this->report->list( $request->toDto(), $request->pagination() ) ) );
	}

	/**
	 * Get the figures for the whole period.
	 *
	 * @since 1.0.0
	 *
	 * @param PaymentFiltersRequest $request The request.
	 * @return Response
	 */
	public function summary( PaymentFiltersRequest $request ): Response {
		return PaymentSummaryResource::make( $this->report->summary( $request->toDto() ) )->response();
	}

	/**
	 * Get the CSV.
	 *
	 * @since 1.0.0
	 *
	 * @param PaymentFiltersRequest $request The request.
	 * @return Response
	 */
	public function export( PaymentFiltersRequest $request ): Response {
		return Response::success( $this->export->csv( $request->toDto() ) );
	}
}
