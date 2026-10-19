<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Contracts;

defined( 'ABSPATH' ) || exit;

interface Middleware {

	public function handle( $request );
}
