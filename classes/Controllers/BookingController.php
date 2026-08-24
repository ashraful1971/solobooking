<?php

namespace Techimium\SoloBooking\Controllers;

use DateTimeImmutable;
use Exception;
use Stripe\Webhook;
use Techimium\SoloBooking\Enums\PaymentMethod;
use Techimium\SoloBooking\Services\Payment;
use Techimium\SoloBooking\Models\Booking;
use Techimium\SoloBooking\Models\BookingType;
use Techimium\SoloBooking\Models\Option;
use Techimium\SoloBooking\Models\Payment as ModelsPayment;
use Techimium\SoloBooking\Services\Log;
use Techimium\SoloBooking\Services\SlotGenerator;
use Techimium\SoloBooking\Validation;
use WP_REST_Response;

class BookingController
{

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

    public function index($request)
    {
        $page = $request->get_params()['page'] ?? null;
        return rest_ensure_response(Booking::query()->paginate($page) ?? []);
    }

    public function availability_slots($request)
    {
        $query_params = $request->get_query_params();
        $month = $query_params['month'];
        $year = $query_params['year'] ?? date('Y');
        $bookingType = BookingType::query()->find($query_params['type']);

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

            $bookingType = BookingType::query()->find((int)$data['booking_type_id']);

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

            Booking::query()->create($data);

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

            $bookingType = BookingType::query()->find((int)$data['booking_type_id']);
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

            $isCash = $paymentMethod === PaymentMethod::CASH->value;
            $needsStripePayment = $payable > 0 && !$isCash;

            $data['status'] = isset($data['status']) ? $data['status'] : ($needsStripePayment ? 'pending' : 'approved');
            $data['amount'] = $bookingType->price;
            $data['paid_amount'] = $payable;
            $data['start_time'] = $slotStart->format('H:i');
            $data['end_time'] = $slotEnd->format('H:i');

            unset($data['payment_method']);

            $id = Booking::query()->create($data);

            if ($needsStripePayment) {
                $payment = new Payment($paymentMethod);
                $clientSecret = $payment->create($payable, $id);
                return rest_ensure_response($clientSecret ?? []);
            }

            if ($payable > 0 && $isCash) {
                $paymentId = ModelsPayment::query()->create([
                    'amount' => $payable,
                    'method' => PaymentMethod::CASH->value,
                    'transaction_id' => 'cash_' . $id,
                    'status' => 'completed',
                    'data' => json_encode(['booking_id' => $id, 'collected_in_person' => true]),
                ]);
                Booking::query()->where('id', $id)->update(['payment_id' => $paymentId]);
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

                    $booking = Booking::query()->find($paymentIntent['metadata']['order_id']);
                    if ($booking && $booking->status != 'approved') {
                        $id = ModelsPayment::query()->create([
                            'amount' => round($paymentIntent['amount'] / 100, 2),
                            'method' => 'stripe',
                            'transaction_id' => $paymentIntent['id'],
                            'status' => 'completed',
                            'data' => json_encode($paymentIntent),
                        ]);
                        Booking::query()->where('id', $paymentIntent['metadata']['order_id'])->update([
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
            $data = BookingType::query()->find($id);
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

            $bookingType = BookingType::query()->find((int)$data['booking_type_id']);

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

            Booking::query()->where('id', $id)->update($data);
            return rest_ensure_response($data ?? []);
        } catch (Exception $e) {
            return new WP_REST_Response(['message' => $e->getMessage()], 403);
        }
    }

    public function destroy($request)
    {
        try {
            $id = (int) $request['id'];
            Booking::query()->where('id', $id)->delete();
            return rest_ensure_response([] ?? []);
        } catch (Exception $e) {
            return new WP_REST_Response(['message' => $e->getMessage()], 403);
        }
    }
}
