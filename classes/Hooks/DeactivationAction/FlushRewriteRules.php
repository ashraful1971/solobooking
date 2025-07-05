<?php

namespace Techimium\SoloBooking\Hooks\DeactivationAction;

use Techimium\SoloBooking\Contracts\Action;

class FlushRewriteRules implements Action
{
    public function handle()
    {
        flush_rewrite_rules();
    }
}
