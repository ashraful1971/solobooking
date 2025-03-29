<?php

namespace Techimium\SoloBooking\Controllers;

use Exception;
use Techimium\SoloBooking\Models\BookingType;
use Techimium\SoloBooking\Validation;
use WP_REST_Response;

class BookingTypeController
{

    public function validateData($data)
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

    public function all_booking_types($request)
    {
        return rest_ensure_response(BookingType::query()->all() ?? []);
    }
    
    public function index($request)
    {
        $page = $request->get_params()['page'] ?? null;
        return rest_ensure_response(BookingType::query()->paginate($page) ?? []);
    }

    public function store($request)
    {
        $body = $request->get_body();

        $data = json_decode($body, true);

        try {
            $this->validateData($data);
            $data = BookingType::query()->create($data);
            return rest_ensure_response($data ?? []);
        } catch (Exception $e) {
            return new WP_REST_Response(['message' => $e->getMessage()], 403);
        }
    }

    public function show($request)
    {
        try {
            $id = (int) $request['id'];
            $data = BookingType::query()->find($id);
            return rest_ensure_response($data ?? []);
        } catch (Exception $e) {
            return new WP_REST_Response(['message' => $e->getMessage()], 403);
        }
    }

    public function update($request)
    {
        $id = (int) $request['id'];
        $body = $request->get_body();
        $data = json_decode($body, true);

        try {
            $this->validateData($data);
            BookingType::query()->where('id', $id)->update($data);
            return rest_ensure_response($data ?? []);
        } catch (Exception $e) {
            return new WP_REST_Response(['message' => $e->getMessage()], 403);
        }
    }

    public function destroy($request)
    {
        try {
            $id = (int) $request['id'];
            BookingType::query()->where('id', $id)->delete();
            return rest_ensure_response([] ?? []);
        } catch (Exception $e) {
            return new WP_REST_Response(['message' => $e->getMessage()], 403);
        }
    }
}
