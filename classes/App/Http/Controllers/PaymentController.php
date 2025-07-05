<?php

namespace Techimium\SoloBooking\App\Http\Controllers;

use Exception;
use Techimium\SoloBooking\Core\Contracts\Request;
use Techimium\SoloBooking\Core\Response;
use Techimium\SoloBooking\App\Models\Payment;
use Techimium\SoloBooking\Core\Validation;

class PaymentController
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

    public function index(Request $request)
    {
        $page = $request->page ?? 1;

        return Response::create()->json([
            'success' => true,
            'data' => Payment::query()->paginate($page) ?? []
        ], Response::OK);
    }

    public function update($request)
    {
        $id = (int) $request;
        $data = $request->get_body();

        $this->validate_data($data);
        Payment::query()->where('id', $id)->update($data);

        return Response::create()->json([
            'success' => true,
            'data' => $data ?? []
        ], Response::OK);
    }

    public function destroy($request)
    {
        $id = (int) $request->id;
        Payment::query()->where('id', $id)->delete();

        return Response::create()->json([
            'success' => true,
            'message' => 'Payment has been deleted',
            'data' => []
        ], Response::OK);
    }
}
