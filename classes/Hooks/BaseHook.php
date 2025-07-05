<?php

namespace Techimium\SoloBooking\Hooks;

use Techimium\SoloBooking\Core\Contracts\HookSubscriber;

/**
 * Class BaseHook
 */
abstract class BaseHook implements HookSubscriber
{
    const ACTION = 'action';
    const FILTER = 'filter';
    /**
     * Get the priority for this hook. Can be overridden by subclasses.
     *
     * @return int Hook priority. Lower numbers correspond to earlier execution.
     */
    public function get_priority()
    {
        return 10;
    }

    /**
     * Get the number of arguments accepted by the hook callback.
     * Can be overridden by subclasses.
     *
     * @return int Number of accepted arguments.
     */
    public function get_args_count()
    {
        return 1;
    }
}
