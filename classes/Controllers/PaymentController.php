<?php

namespace Techimium\SoloBooking\Controllers;

use Exception;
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
        $page = $request->get_params()['page'] ?? null;
        return rest_ensure_response(Payment::query()->paginate($page) ?? []);
    }

    public function update($request)
    {
        $id = (int) $request['id'];
        $body = $request->get_body();
        $data = json_decode($body, true);

        try {
            $this->validateData($data);
            Payment::query()->where('id', $id)->update($data);
            return rest_ensure_response($data ?? []);
        } catch (Exception $e) {
            return new WP_REST_Response(['message' => $e->getMessage()], 403);
        }
    }

    public function destroy($request)
    {
        try {
            $id = (int) $request['id'];
            Payment::query()->where('id', $id)->delete();
            return rest_ensure_response([] ?? []);
        } catch (Exception $e) {
            return new WP_REST_Response(['message' => $e->getMessage()], 403);
        }
    }
}
