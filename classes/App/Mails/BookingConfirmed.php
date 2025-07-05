<?php

namespace Techimium\SoloBooking\App\Mails;

use Techimium\SoloBooking\Core\Mailer;

class BookingConfirmed extends Mailer
{
    public function __construct($data)
    {
        $this->with($data);
    }
    protected function view()
    {
        return 'mails.new_user';
    }
}
