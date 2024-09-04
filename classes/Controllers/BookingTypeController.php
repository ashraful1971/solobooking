<?php

namespace Techimium\SoloBooking\Controllers;

use Exception;
use Techimium\SoloBooking\Models\BookingType;
use Techimium\SoloBooking\Validation;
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
                'callback'  => [$this, 'all'],
                'permission_callback' => [$this, 'get_permissions_check'],
            ),
        ));

        register_rest_route($this->namespace, '/' . $this->resource_name, array(
            array(
                'methods'   => 'POST',
                'callback'  => [$this, 'store'],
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

        register_rest_route($this->namespace, '/' . $this->resource_name . '/(?P<id>[\d]+)', array(
            array(
                'methods'   => 'PUT',
                'callback'  => [$this, 'update'],
                'permission_callback' => [$this, 'get_permissions_check'],
            ),
        ));

        register_rest_route($this->namespace, '/' . $this->resource_name . '/(?P<id>[\d]+)', array(
            array(
                'methods'   => 'DELETE',
                'callback'  => [$this, 'destroy'],
                'permission_callback' => [$this, 'get_permissions_check'],
            ),
        ));
    }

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
            $data = [];
            $limit = 3;
            $page = $request->get_params()['page'] ?? null;
            $count = BookingType::count();
            
            if($page){
                $offset = ((int)$page - 1) * $limit;
                $data['items'] = BookingType::paginate($offset, $limit);
            } else {
                $offset = ((int)$page - 1) * $limit;
                $data['items'] = BookingType::all();
            }
            $data['per_page'] = $limit;
            $data['total_records'] = $count;
            $data['current_page'] = $page ?? 1;
            $data['last_page'] = $page ? (int)ceil($count/$limit) : 1;

            return rest_ensure_response($data ?? []);
        } catch (Exception $e) {
            return new WP_REST_Response(['message' => $e->getMessage()], 403);
        }
    }

    public function store($request)
    {
        $body = $request->get_body();

        $data = json_decode($body, true);

        try {
            $this->validateData($data);
            $data = BookingType::create($data);
            return rest_ensure_response($data ?? []);
        } catch (Exception $e) {
            return new WP_REST_Response(['message' => $e->getMessage()], 403);
        }
    }

    public function show($request)
    {
        try {
            $id = (int) $request['id'];
            $data = BookingType::findById($id);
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
