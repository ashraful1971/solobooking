<?php

namespace Techimium\SoloBooking\Enums;

enum BookingStatus: string
{
    case PENDING = 'pending';
    case APPROVED = 'approved';
    case REJECTED = 'rejected';
    case CANCELLED = 'cancelled';
    case EXPIRED = 'expired';

    public function isFinal(): bool
    {
        return match ($this) {
            self::APPROVED, self::REJECTED, self::CANCELLED, self::EXPIRED => true,
            default => false,
        };
    }
}
