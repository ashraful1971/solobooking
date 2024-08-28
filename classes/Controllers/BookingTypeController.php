<?php

namespace Techimium\SoloBooking\Controllers;

use Exception;
use Techimium\SoloBooking\Models\BookingType;
use WP_Error;
use WP_REST_Response;

class BookingTypeController
{
    public $namespace;
    public $resource_name;

    public function __construct()
    {
        $this->namespace     = '/solo-booking/v1';
        $this->resource_name = 'booking_types';
    }

    public function register_routes()
    {
        register_rest_route($this->namespace, '/' . $this->resource_name, array(
            array(
                'methods'   => 'GET',
                'callback'  => array($this, 'all'),
                'permission_callback' => array($this, 'get_permissions_check'),
            ),
        ));

        register_rest_route($this->namespace, '/' . $this->resource_name, array(
            array(
                'methods'   => 'POST',
                'callback'  => array($this, 'store'),
                'permission_callback' => array($this, 'get_permissions_check'),
            ),
        ));

        register_rest_route($this->namespace, '/' . $this->resource_name . '/(?P<id>[\d]+)', array(
            array(
                'methods'   => 'GET',
                'callback'  => array($this, 'show'),
                'permission_callback' => array($this, 'get_permissions_check'),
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
            $data = BookingType::all();
            return rest_ensure_response($data ?? []);
        } catch(Exception $e){
            return new WP_REST_Response(['msg'=>$e->getMessage()], 403);
        }
    }

    public function store($request)
    {
        $body = $request->get_body();

        $data = json_decode($body, true);

        try {
            $data = BookingType::create($data);
            return rest_ensure_response($data ?? []);
        } catch(Exception $e){
            return new WP_REST_Response(['msg'=>$e->getMessage()], 403);
        }
    }

    public function show($request)
    {
        $id = (int) $request['id'];
        $data = BookingType::findById($id);
        return rest_ensure_response($data ?? []);
    }
}
