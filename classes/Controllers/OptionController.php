<?php

namespace Techimium\SoloBooking\Controllers;

use Exception;
use Techimium\SoloBooking\Models\Option;
use WP_REST_Response;

class OptionController
{

    public function index($request)
    {
        try {
            $data = Option::query()->all();

            return rest_ensure_response($data ?? []);
        } catch (Exception $e) {
            return new WP_REST_Response(['message' => $e->getMessage()], 403);
        }
    }

    public function store($request)
    {
        try {
            $body = $request->get_body();
            $options = json_decode($body, true);
            
            foreach($options as $key => $option){
                if(is_array($option)){
                    $option = json_encode($option);
                }
                $record = Option::query()->where('key', $key)->first();
                if($record){
                    Option::query()->where('id', $record->id)->update(['value' => $option]);
                } else {
                    Option::query()->create([
                        'key' => $key,
                        'value' => $option,
                    ]);
                }
            }

            return rest_ensure_response($data ?? []);
        } catch (Exception $e) {
            return new WP_REST_Response(['message' => $e->getMessage()], 403);
        }
    }

    public function show($request)
    {
        try {
            $id = (int) $request['id'];
            $data = Option::query()->find($id);
            return rest_ensure_response($data ?? []);
        } catch (Exception $e) {
            return new WP_REST_Response(['message' => $e->getMessage()], 403);
        }
    }
}
