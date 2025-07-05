<?php

namespace Techimium\SoloBooking\App\Http\Controllers;

use Techimium\SoloBooking\Core\Response;
use Techimium\SoloBooking\Enums\BookingStatus;
use Techimium\SoloBooking\App\Models\Booking;

class DashboardController
{

    public function index($request)
    {
        $data = [];
        $data['total_bookings'] = Booking::query()->count();
        $data['approved_bookings'] = Booking::query()->where('status', BookingStatus::APPROVED->value)->count();
        $data['pending_bookings'] = Booking::query()->where('status', BookingStatus::PENDING->value)->count();
        $data['total_revenue'] = Booking::query()->where('status', BookingStatus::APPROVED->value)->sum('amount');

        $data['upcoming_bookings'] = Booking::query()->where('date', date('Y-m-d'))->get();

        return Response::create()->json([
            'success' => true,
            'data' => $data
        ], Response::OK);
    }
}
