<?php

namespace Techimium\SoloBooking\Controllers;

use DateTimeImmutable;
use Exception;
use Stripe\V2\Event;
use Stripe\Webhook;
use Techimium\SoloBooking\Services\Payment;
use Techimium\SoloBooking\Models\Booking;
use Techimium\SoloBooking\Models\BookingType;
use Techimium\SoloBooking\Models\Option;
use Techimium\SoloBooking\Models\Payment as ModelsPayment;
use Techimium\SoloBooking\Services\Log;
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

        register_rest_route($this->namespace, '/' . $this->resource_name . '/book', array(
            array(
                'methods'   => 'POST',
                'callback'  => [$this, 'book'],
                'permission_callback' => [$this, 'get_permissions_check'],
            ),
        ));
        register_rest_route($this->namespace, '/' . $this->resource_name . '/stripe/webhook', array(
            array(
                'methods'   => 'POST',
                'callback'  => [$this, 'webhook'],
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
            'booking_type_id' => ['required'],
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

            if ($page) {
                $offset = ((int)$page - 1) * $limit;
                $data['items'] = Booking::paginate($offset, $limit);
            } else {
                $data['items'] = Booking::all();
            }
            $data['per_page'] = $page ? $limit : count($data['items']);
            $data['total_records'] = $count;
            $data['current_page'] = $page ?? 1;
            $data['last_page'] = $page ? (int)ceil($count / $limit) : 1;

            return rest_ensure_response($data ?? []);
        } catch (Exception $e) {
            return new WP_REST_Response(['message' => $e->getMessage()], 403);
        }
    }

    public function availability_slots($request)
    {
        $query_params = $request->get_query_params();
        $month = $query_params['month'];
        $year = $query_params['year'] ?? date('Y');
        $bookingType = BookingType::findById($query_params['type']);

        $availability = Option::get('availability');
        $availability = $availability ? json_decode($availability, true) : [
            'monday' => [['start' => '09:00:00', 'end' => '21:00:00']],
            'tuesday' => [['start' => '09:00:00', 'end' => '21:00:00']],
            'wednesday' => [['start' => '09:00:00', 'end' => '21:00:00']],
            'thursday' => [['start' => '09:00:00', 'end' => '21:00:00']],
            'friday' => [['start' => '09:00:00', 'end' => '21:00:00']],
            'saturday' => [['start' => '09:00:00', 'end' => '21:00:00']],
            'sunday' => [['start' => '09:00:00', 'end' => '21:00:00']],
        ];

        $customAvailability = Option::get('custom_availability');
        $customAvailability = $customAvailability ? json_decode($customAvailability, true) : [];

        $slots = new SlotGenerator($availability, $customAvailability, $bookingType->duration, 0, $month, $year);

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

            $slotStart = DateTimeImmutable::createFromFormat('Y-m-d H:i:s', $data['date'] . ' ' . $startTime);
            $slotEnd = DateTimeImmutable::createFromFormat('Y-m-d H:i:s', $data['date'] . ' ' . $endTime);

            $isBooked = Booking::isBooked($slotStart, $slotStart->modify("+{$bookingType->duration} minute"));
            if ($isBooked) {
                throw new Exception('Slot is already booked');
            }

            $data['status'] = isset($data['status']) ? $data['status'] : 'pending';
            $data['amount'] = $bookingType->price;
            $data['paid_amount'] = $bookingType->price == 0 ? 0 : ($bookingType->deposit_type == 'fixed' ? $bookingType->deposit_amount : $bookingType->deposit_amount * $bookingType->price / 100);
            $data['start_time'] = $slotStart->format('H:i');
            $data['end_time'] = $slotEnd->format('H:i');

            $data = Booking::create($data);

            return rest_ensure_response($data ?? []);
        } catch (Exception $e) {
            return new WP_REST_Response(['message' => $e->getMessage()], 403);
        }
    }

    public function book($request)
    {
        $body = $request->get_body();

        $data = json_decode($body, true);


        try {
            $this->validateData($data);

            $bookingType = BookingType::findById((int)$data['booking_type_id']);
            $payable = $bookingType->price == 0 ? 0 : ($bookingType->deposit_type == 'fixed' ? $bookingType->deposit_amount : $bookingType->deposit_amount * $bookingType->price / 100);
            $paymentMethod = isset($data['payment_method']) ? $data['payment_method'] : null;
            [$startTime, $endTime] = explode('-', $data['start_time']);

            if ($payable > 0 && !$paymentMethod) {
                throw new Exception('Payment method is required');
            }

            $slotStart = DateTimeImmutable::createFromFormat('Y-m-d H:i:s', $data['date'] . ' ' . $startTime);
            $slotEnd = DateTimeImmutable::createFromFormat('Y-m-d H:i:s', $data['date'] . ' ' . $endTime);

            $isBooked = Booking::isBooked($slotStart, $slotStart->modify("+{$bookingType->duration} minute"));
            if ($isBooked) {
                throw new Exception('Slot is already booked');
            }

            $data['status'] = isset($data['status']) ? $data['status'] : ($payable > 0 ? 'pending' : 'approved');
            $data['amount'] = $bookingType->price;
            $data['paid_amount'] = $payable;
            $data['start_time'] = $slotStart->format('H:i');
            $data['end_time'] = $slotEnd->format('H:i');

            unset($data['payment_method']);

            $id = Booking::create($data);

            if ($payable > 0) {
                $payment = new Payment('stripe');
                $clientSecret = $payment->create($payable, $id);
                return rest_ensure_response($clientSecret ?? []);
            }

            return rest_ensure_response([
                'status' => 'success',
                'message' => 'Booking created successfully',
            ]);
        } catch (Exception $e) {
            return new WP_REST_Response(['message' => $e->getMessage()], 403);
        }
    }

    public function webhook($request)
    {
        $body = $request->get_body();
        $data = json_decode($body, true);
        $sig_header = $request->get_header('Stripe-Signature');

        $endpoint_secret = Option::get('stripe_webhook_secret');

        try {
            $event = Webhook::constructEvent(
                $body,
                $sig_header,
                $endpoint_secret
            );

            // Handle the event
            switch ($event->type) {
                case 'payment_intent.succeeded':
                    $paymentIntent = $event->data->object;

                    $booking = Booking::findById($paymentIntent['metadata']['order_id']);
                    if ($booking && $booking->status != 'approved') {
                        $id = ModelsPayment::create([
                            'amount' => round($paymentIntent['amount'] / 100, 2),
                            'method' => 'stripe',
                            'transaction_id' => $paymentIntent['id'],
                            'status' => 'completed',
                            'data' => json_encode($paymentIntent),
                        ]);
                        Booking::update($paymentIntent['metadata']['order_id'], [
                            'payment_id' => $id,
                            'status' => 'approved',
                        ]);
                    }
                default:
                    echo 'Received unknown event type ' . $event->type;
            }

            return rest_ensure_response(['type' => 'success'] ?? []);
        } catch (Exception $e) {
            Log::error($e->getMessage());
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

            $startEndArray = explode('-', $data['start_time']);
            
            if (count($startEndArray) > 1) {
                [$startTime, $endTime] = $startEndArray;
                $slotStart = DateTimeImmutable::createFromFormat('Y-m-d H:i:s', $data['date'] . ' ' . $startTime);
                $slotEnd = DateTimeImmutable::createFromFormat('Y-m-d H:i:s', $data['date'] . ' ' . $endTime);

                $isBooked = Booking::isBooked($slotStart, $slotStart->modify("+{$bookingType->duration} minute"));
                if ($isBooked) {
                    throw new Exception('Slot is already booked');
                }

                $data['start_time'] = $slotStart->format('H:i');
                $data['end_time'] = $slotEnd->format('H:i');
            }

            $data['status'] = isset($data['status']) ? $data['status'] : 'pending';
            $data['amount'] = $bookingType->price;
            $data['paid_amount'] = $bookingType->price == 0 ? 0 : ($bookingType->deposit_type == 'fixed' ? $bookingType->deposit_amount : $bookingType->deposit_amount * $bookingType->price / 100);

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
