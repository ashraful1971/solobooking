<?php

namespace Techimium\SoloBooking\Controllers;

use Exception;
use Techimium\SoloBooking\Models\BookingType;
use Techimium\SoloBooking\Models\Payment;
use Techimium\SoloBooking\Validation;
use WP_REST_Response;

class PaymentController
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

    public function index($request)
    {
        try {
            $data = [];
            $limit = 3;
            $page = $request->get_params()['page'] ?? null;
            $count = Payment::count();
            
            if($page){
                $offset = ((int)$page - 1) * $limit;
                $data['items'] = Payment::paginate($offset, $limit);
            } else {
                $data['items'] = Payment::all();
            }
            $data['per_page'] = $page ? $limit : count($data['items']);
            $data['total_records'] = $count;
            $data['current_page'] = $page ?? 1;
            $data['last_page'] = $page ? (int)ceil($count/$limit) : 1;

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
            $data = BookingType::update($id, $data);
            return rest_ensure_response($data ?? []);
        } catch (Exception $e) {
            return new WP_REST_Response(['message' => $e->getMessage()], 403);
        }
    }

    public function destroy($request)
    {
        try {
            $id = (int) $request['id'];
            $data = BookingType::delete($id);
            return rest_ensure_response($data ?? []);
        } catch (Exception $e) {
            return new WP_REST_Response(['message' => $e->getMessage()], 403);
        }
    }
}
