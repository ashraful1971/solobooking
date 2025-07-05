<?php

namespace Techimium\SoloBooking\App\Http\Controllers;

use Techimium\SoloBooking\Core\Contracts\Request;
use Techimium\SoloBooking\Core\Response;
use Techimium\SoloBooking\App\Models\Option;

class OptionController
{
    public function index(Request $request)
    {
        $data = Option::query()->all();

        return Response::create()->json([
            'success' => true,
            'data' => $data
        ], Response::OK);
    }

    public function store(Request $request)
    {
        $options = $request->get_body();

        foreach ($options as $key => $option) {
            if (is_array($option)) {
                $option = json_encode($option);
            }

            $record = Option::query()->where('name', $key)->first();

            if ($record) {
                Option::query()->where('id', $record->id)->update(['value' => $option]);
            } else {
                Option::query()->create([
                    'name' => $key,
                    'value' => $option,
                ]);
            }
        }

        return Response::create()->json([
            'success' => true,
            'message' => __('Options has been updated!', 'solo-booking'),
            'data' => []
        ], Response::OK);
    }

    public function show($request)
    {
        $id = (int) $request->id;
        $data = Option::query()->find($id);

        return Response::create()->json([
            'success' => true,
            'data' => $data
        ], Response::OK);
    }
}
