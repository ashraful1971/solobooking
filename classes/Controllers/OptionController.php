<?php

namespace Techimium\SoloBooking\Controllers;

use Exception;
use Techimium\SoloBooking\Models\Option;
use Techimium\SoloBooking\Services\Log;
use Techimium\SoloBooking\Validation;
use WP_Error;
use WP_REST_Response;

class OptionController
{
    public $namespace;
    public $resource_name;

    public function __construct()
    {
        $this->namespace     = '/solo-booking/v1';
        $this->resource_name = 'options';
    }

    public function register_routes()
    {
        register_rest_route($this->namespace, '/' . $this->resource_name, array(
            array(
                'methods'   => 'GET',
                'callback'  => [$this, 'all'],
                'permission_callback' => [$this, 'get_permissions_check'],
            ),
        ));

        register_rest_route($this->namespace, '/' . $this->resource_name, array(
            array(
                'methods'   => 'POST',
                'callback'  => [$this, 'storeOrUpdate'],
                'permission_callback' => [$this, 'get_permissions_check'],
            ),
        ));

        register_rest_route($this->namespace, '/' . $this->resource_name . '/(?P<id>[\d]+)', array(
            array(
                'methods'   => 'GET',
                'callback'  => [$this, 'show'],
                'permission_callback' => [$this, 'get_permissions_check'],
            ),
        ));
    }

    public function get_permissions_check($request)
    {
        // if ( ! current_user_can( 'read' ) ) {
        // 	return new WP_Error( 'rest_forbidden', esc_html__( 'You cannot view the post resource.' ), array( 'status' => 403 ) );
        // }
        return true;
    }

    public function all($request)
    {
        try {
            $data = Option::all();

            return rest_ensure_response($data ?? []);
        } catch (Exception $e) {
            return new WP_REST_Response(['message' => $e->getMessage()], 403);
        }
    }

    public function storeOrUpdate($request)
    {
        try {
            $body = $request->get_body();
            $options = json_decode($body, true);
            
            foreach($options as $key => $option){
                if(is_array($option)){
                    $option = json_encode($option);
                }
                $record = Option::findByColumn('key', $key);
                if($record){
                    Option::update($record->id, ['value' => $option]);
                } else {
                    Option::create([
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
            $data = Option::findById($id);
            return rest_ensure_response($data ?? []);
        } catch (Exception $e) {
            return new WP_REST_Response(['message' => $e->getMessage()], 403);
        }
    }
}
