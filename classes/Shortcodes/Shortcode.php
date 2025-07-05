<?php

namespace Techimium\SoloBooking\Shortcodes;

use Techimium\SoloBooking\Core\Contracts\Shortcode as ShortcodeContract;
use Exception;

abstract class Shortcode implements ShortcodeContract
{
    /**
     * Shortcode name.
     * @var string
     */
    protected $name;

    /**
     * Get the shortcode name.
     *
     * @return void
     * @throws Exception
     */
    public function get_name()
    {
        if (empty($this->name)) {
            throw new Exception('Shortcode name is required');
        }

        return $this->name;
    }

    /**
     * The shortcode callback function.
     *
     * @param array $attributes
     * @param string $content
     * @param string $shortcode_tag
     * @return string
     */
    abstract public function callback($attributes, string $content = '', string $shortcode_tag = '');
}
