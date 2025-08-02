<?php

namespace Techimium\SoloBooking\App\Http\Controllers;

use Techimium\SoloBooking\Core\Response;
use Techimium\SoloBooking\Enums\BookingStatus;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\Core\QueryBuilder;

class DashboardController
{
    public function index($request)
    {
        $data = [];
        $data['total_bookings'] = Booking::query()->count();
        $data['approved_bookings'] = Booking::query()->where('status', BookingStatus::APPROVED->value)->count();
        $data['pending_bookings'] = Booking::query()->where('status', BookingStatus::PENDING->value)->count();
        $data['total_revenue'] = Booking::query()->where('status', BookingStatus::APPROVED->value)->sum('amount');

        $data['upcoming_bookings'] = QueryBuilder::query()
            ->table('sb_bookings as bookings')
            ->inner_join('sb_booking_types as booking_type', 'bookings.booking_type_id', 'booking_type.id')
            ->select(['bookings.name as name', 'bookings.start_time as start_time', 'bookings.end_time as end_time', 'bookings.date as date', 'bookings.status as status', 'booking_type.name as service'])
            ->limit(10)
            ->get();

        return Response::create()->json([
            'success' => true,
            'data' => $data
        ], Response::OK);
    }
}
