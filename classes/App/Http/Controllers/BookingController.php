<?php

namespace Techimium\SoloBooking\App\Http\Controllers;

use DateTimeImmutable;
use Exception;
use Stripe\Webhook;
use Techimium\SoloBooking\Core\Contracts\Request;
use Techimium\SoloBooking\Core\Response;
use Techimium\SoloBooking\Enums\PaymentMethod;
use Techimium\SoloBooking\App\Services\Payment;
use Techimium\SoloBooking\App\Models\Booking;
use Techimium\SoloBooking\App\Models\BookingType;
use Techimium\SoloBooking\App\Models\Option;
use Techimium\SoloBooking\App\Models\Payment as ModelsPayment;
use Techimium\SoloBooking\App\Services\SlotGenerator;
use Techimium\SoloBooking\Core\Validation;

class BookingController
{

    public function validate_data($data)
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

    public function index(Request $request)
    {
        $page = $request->page ?? 1;

        return Response::create()->json([
            'success' => true,
            'data' => Booking::query()->paginate($page)
        ], Response::OK);
    }

    public function availability_slots(Request $request)
    {
        $month = $request->month;
        $year = $request->year ?? date('Y');
        $bookingType = BookingType::query()->find($request->type);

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

        return Response::create()->json([
            'success' => true,
            'data' => $slots->generateMonthlySlots() ?? []
        ], Response::OK);
    }

    public function store(Request $request)
    {
        $data = $request->get_body();

        $this->validate_data($data);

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

        return Response::create()->json([
            'success' => true,
            'message' => __('Booking has been created', 'solo-booking'),
            'data' => $data
        ], Response::CREATED);
    }

    public function book(Request $request)
    {
        $data = $request->get_body();


        $this->validate_data($data);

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

        $data['status'] = isset($data['status']) ? $data['status'] : ($payable > 0 ? 'pending' : 'approved');
        $data['amount'] = $bookingType->price;
        $data['paid_amount'] = $payable;
        $data['start_time'] = $slotStart->format('H:i');
        $data['end_time'] = $slotEnd->format('H:i');

        unset($data['payment_method']);

        $id = Booking::query()->create($data);

        if ($payable > 0 && $paymentMethod !== PaymentMethod::CASH->value) {
            $payment = new Payment($paymentMethod);
            $clientSecret = $payment->create($payable, $id);
            return rest_ensure_response($clientSecret ?? []);
        }

        return Response::create()->json([
            'success' => true,
            'message' => __('Booking has been created', 'solo-booking'),
            'data' => $data
        ], Response::CREATED);
    }

    public function webhook(Request $request)
    {
        $data = $request->all();
        $body = file_get_contents('php://input');
        $sig_header = $request->header('Stripe-Signature');

        $endpoint_secret = Option::get('stripe_webhook_secret');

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

        return Response::create()->json([
            'success' => true,
            'message' => __('Booking has been updated', 'solo-booking'),
            'data' => $data
        ], Response::OK);
    }


    public function show(Request $request)
    {
        $id = (int) $request->id;
        $data = BookingType::query()->find($id);

        return Response::create()->json([
            'success' => true,
            'data' => $data
        ], Response::OK);
    }

    public function update(Request $request)
    {
        $id = (int) $request->id;
        $data = $request->get_body();

        $this->validate_data($data);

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

        return Response::create()->json([
            'success' => true,
            'message' => __('Booking has been updated', 'solo-booking'),
            'data' => $data
        ], Response::OK);
    }

    public function destroy(Request $request)
    {
        $id = (int) $request->id;
        Booking::query()->where('id', $id)->delete();

        return Response::create()->json([
            'success' => true,
            'message' => __('Booking has been deleted', 'solo-booking'),
            'data' => []
        ], Response::OK);
    }
}
