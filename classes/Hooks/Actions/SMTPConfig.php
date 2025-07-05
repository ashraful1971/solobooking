<?php

namespace Techimium\SoloBooking\Hooks\Actions;

use Techimium\SoloBooking\Hooks\BaseHook;
use PHPMailer\PHPMailer\PHPMailer;

class SMTPConfig extends BaseHook
{
    public function get_name()
    {
        return 'phpmailer_init';
    }

    public function get_type()
    {
        return static::ACTION;
    }

    public function handle(...$args)
    {
        if (empty($args)) {
            return;
        }

        $phpmailer = $args[0];

        if (!$phpmailer instanceof PHPMailer) {
            return;
        }

        $options = get_option('smtp_options', null);

        if (empty($options)) {
            return;
        }

        $phpmailer->isSMTP();
        $phpmailer->Host       = $options['host'] ?? '';
        $phpmailer->SMTPAuth   = !empty($options['smtp_auth']);
        $phpmailer->Port       = (int) ($options['port'] ?? 587);
        $phpmailer->Username   = $options['username'] ?? '';
        $phpmailer->Password   = $options['password'] ?? '';
        $phpmailer->SMTPSecure = $options['encryption'] ?? 'tls';
    }
}
