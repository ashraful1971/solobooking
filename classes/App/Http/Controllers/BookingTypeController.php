<?php

namespace Techimium\SoloBooking\App\Http\Controllers;

use Techimium\SoloBooking\Core\Response;
use Exception;
use Techimium\SoloBooking\Core\Contracts\Request;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\Core\Validation;

class BookingTypeController
{

    public function validate_data($data)
    {
        $validation = Validation::make($data, [
            'name' => ['required'],
            'duration' => ['required'],
        ]);

        if ($validation->failed()) {
            throw new Exception($validation->getMessage());
        }

        return true;
    }

    public function all_booking_types(Request $request)
    {
        return Response::create()->json([
            'success' => true,
            'data' => BookingType::query()->all()
        ], Response::OK);
    }
    
    public function index(Request $request)
    {
        $page = $request->page ?? 1;

        return Response::create()->json([
            'success' => true,
            'data' => BookingType::query()->paginate($page)
        ], Response::OK);
    }

    public function store(Request $request)
    {
        $data = $request->get_body();

        $this->validate_data($data);
        $data = BookingType::query()->create($data);

        return Response::create()->json([
            'success' => true,
            'message' => __('Booking type has been created', 'solo-booking'),
            'data' => $data
        ], Response::CREATED);
    }

    public function show(Request $request)
    {
        $id = (int) $request->id;
        $data = BookingType::query()->find($id);

        return Response::create()->json([
            'success' => true,
            'data' => $data
        ], Response::OK);
    }

    public function update(Request $request)
    {
        $id = (int) $request->id;
        $data = $request->get_body();

        $this->validate_data($data);
        BookingType::query()->where('id', $id)->update($data);

         return Response::create()->json([
            'success' => true,
            'message' => __('Booking type has been updated', 'solo-booking'),
            'data' => $data
        ], Response::OK);
    }

    public function destroy(Request $request)
    {
        $id = (int) $request->id;
        BookingType::query()->where('id', $id)->delete();

        return Response::create()->json([
            'success' => true,
            'message' => __('Booking type has been deleted', 'solo-booking'),
            'data' => []
        ], Response::OK);
    }
}
