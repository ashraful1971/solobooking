<?php

namespace Techimium\SoloBooking\Controllers;

use DateTimeImmutable;
use Exception;
use Techimium\SoloBooking\Models\Booking;
use Techimium\SoloBooking\Models\BookingType;
use Techimium\SoloBooking\Models\Option;
use Techimium\SoloBooking\Services\SlotGenerator;
use Techimium\SoloBooking\Validation;
use WP_Error;
use WP_REST_Response;

class BookingController
{
    public $namespace;
    public $resource_name;

    public function __construct()
    {
        $this->namespace     = '/solo-booking/v1';
        $this->resource_name = 'bookings';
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
        
        register_rest_route($this->namespace, '/' . $this->resource_name . '/slots', array(
            array(
                'methods'   => 'GET',
                'callback'  => [$this, 'availability_slots'],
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
            'phone' => ['required'],
            'email' => ['required', 'email'],
            'date' => ['required'],
            'start_time' => ['required'],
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
            $count = Booking::count();
            
            if($page){
                $offset = ((int)$page - 1) * $limit;
                $data['items'] = Booking::paginate($offset, $limit);
            } else {
                $data['items'] = Booking::all();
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

    public function availability_slots($request)
    {
        $query_params = $request->get_query_params();
        $month = $query_params['month'];
        $bookingType = BookingType::findById($query_params['type']);

        $options = Option::all();

        $availability = array_filter($options, fn($option) => $option->key == 'availability');
        $availability = $availability ? json_decode(array_values($availability)[0]?->value, true) : [
            'monday' => [ ['start' => '09:00am', 'end' => '09:00pm'] ],
            'tuesday' => [ ['start' => '09:00am', 'end' => '09:00pm'] ],
            'wednesday' => [ ['start' => '09:00am', 'end' => '09:00pm'] ],
            'thursday' => [ ['start' => '09:00am', 'end' => '09:00pm'] ],
            'friday' => [ ['start' => '09:00am', 'end' => '09:00pm'] ],
            'saturday' => [ ['start' => '09:00am', 'end' => '09:00pm'] ],
            'sunday' => [ ['start' => '09:00am', 'end' => '09:00pm'] ],
        ];
        
        $customAvailability = array_filter($options, fn($option) => $option->key == 'custom_availability');
        $customAvailability = $customAvailability ? json_decode(array_values($customAvailability)[0]?->value, true) : [];

        $slots = new SlotGenerator($availability, $customAvailability, $bookingType->duration, 0, $month);

        try {
            return rest_ensure_response($slots->generateMonthlySlots() ?? []);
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

            $bookingType = BookingType::findById((int)$data['booking_type_id']);

            [$startTime, $endTime] = explode('-', $data['start_time']);

            $slotStart = DateTimeImmutable::createFromFormat('Y-m-d h:ia',$data['date'].' '. $startTime);
            $slotEnd = DateTimeImmutable::createFromFormat('Y-m-d h:ia',$data['date'].' '. $endTime);

            $isBooked = Booking::isBooked($slotStart, $slotStart->modify("+{$bookingType->duration} minute"));
            if($isBooked){
                throw new Exception('Slot is already booked');
            }

            $data['status'] = isset($data['status']) ? $data['status'] : 'pending';
            $data['amount'] = $bookingType->price;
            $data['paid_amount'] = $bookingType->price == 0 ? 0 : ($bookingType->deposit_type == 'fixed' ? $bookingType->deposit_amount : $bookingType->deposit_amount*$bookingType->price/100);
            $data['start_time'] = $slotStart->format('H:i');
            $data['end_time'] = $slotEnd->format('H:i');

            $data = Booking::create($data);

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

            $bookingType = BookingType::findById((int)$data['booking_type_id']);

            [$startTime, $endTime] = explode('-', $data['start_time']);

            $slotStart = DateTimeImmutable::createFromFormat('Y-m-d h:ia',$data['date'].' '. $startTime);
            $slotEnd = DateTimeImmutable::createFromFormat('Y-m-d h:ia',$data['date'].' '. $endTime);

            $isBooked = Booking::isBooked($slotStart, $slotStart->modify("+{$bookingType->duration} minute"));
            if($isBooked){
                throw new Exception('Slot is already booked');
            }

            $data['status'] = isset($data['status']) ? $data['status'] : 'pending';
            $data['amount'] = $bookingType->price;
            $data['paid_amount'] = $bookingType->price == 0 ? 0 : ($bookingType->deposit_type == 'fixed' ? $bookingType->deposit_amount : $bookingType->deposit_amount*$bookingType->price/100);
            $data['start_time'] = $slotStart->format('H:i');
            $data['end_time'] = $slotEnd->format('H:i');

            $data = Booking::update($id, $data);
            return rest_ensure_response($data ?? []);
        } catch (Exception $e) {
            return new WP_REST_Response(['message' => $e->getMessage()], 403);
        }
    }

    public function destroy($request)
    {
        try {
            $id = (int) $request['id'];
            $data = Booking::delete($id);
            return rest_ensure_response($data ?? []);
        } catch (Exception $e) {
            return new WP_REST_Response(['message' => $e->getMessage()], 403);
        }
    }
}
