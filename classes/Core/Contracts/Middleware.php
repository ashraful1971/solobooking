<?php

namespace Techimium\SoloBooking\Core\Contracts;

interface Middleware
{
    public function handle($request);
}
