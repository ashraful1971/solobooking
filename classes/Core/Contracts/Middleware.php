<?php

declare(strict_types=1);

namespace Techimium\SoloBooking\Core\Contracts;

interface Middleware {

	public function handle( $request );
}
