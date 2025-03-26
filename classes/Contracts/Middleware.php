<?php

namespace Techimium\SoloBooking\Contracts;

interface Middleware
{
    public function handle($request);
}
