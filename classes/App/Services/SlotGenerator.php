<?php

namespace Techimium\SoloBooking\App\Services;

use DateInterval;
use DatePeriod;
use DateTime;
use DateTimeImmutable;
use Techimium\SoloBooking\App\Models\Booking;

class SlotGenerator {
    private $availability;
    private $customAvailability;
    private $duration;
    private $buffer;
    private $month;
    private $year;

    public function __construct(array $availability, array $customAvailability, int $duration, int $buffer, int $month, int $year) {
        $this->availability = $availability;
        $this->customAvailability = $customAvailability;
        $this->duration = $duration;
        $this->buffer = $buffer;
        $this->month = $month;
        $this->year = $year;
    }

    public function generateMonthlySlots()
    {
        $startDate = new DateTime('now');
        $startDate->setDate($this->year, $this->month, 1);

        $endDate = new DateTime('now');
        $endDate->setDate($this->year, $this->month, $endDate->format('t'));

        $period = new DatePeriod($startDate, new DateInterval('P1D'), $endDate, 2);
        $dates = [];

        foreach($period as $date){
            $dayAvailbility = $this->availability[strtolower($date->format('l'))];

            $dayAvailbilityOverriden = array_filter($this->customAvailability, fn($item) => $item['date'] == $date->format('Y-m-d'));
            $dayAvailbilityOverriden = count($dayAvailbilityOverriden) > 0 ? array_values($dayAvailbilityOverriden)[0] : null;
            
            if ($dayAvailbilityOverriden && $dayAvailbilityOverriden['status'] == true) {
                $dates[$date->format('Y-m-d')] = $this->generateDailySlots($date, $dayAvailbilityOverriden['slots']);
            }

            if(!$dayAvailbilityOverriden && count($dayAvailbility) > 0){
                $dates[$date->format('Y-m-d')] = $this->generateDailySlots($date, $dayAvailbility);
            }
        }

        return $dates;
    }
    
    private function generateDailySlots(DateTime $date, array $timeRanges)
    {
        $daySlots = [];
        foreach($timeRanges as $timeRange){
            //check if its today
            if($date->format('Y-m-d') == (new DateTime('now'))->format('Y-m-d')){
                $startTime = new DateTime('now');
                $startTime->setTime($startTime->format('H')+1, 0); //Booking can happen at least 1 hour before the start time
                $startTime = DateTimeImmutable::createFromFormat('Y-m-d H:i:s', $date->format('Y-m-d').' '.$startTime->format('H:i:s'));
            } else {
                $startTime = DateTimeImmutable::createFromFormat('Y-m-d H:i:s', $date->format('Y-m-d').' '.$timeRange['start']);
            }
            $endTime = DateTimeImmutable::createFromFormat('Y-m-d H:i:s', $date->format('Y-m-d').' '.$timeRange['end']);
            $totalInterval = $this->duration+$this->buffer;
            $interval = new DateInterval("PT{$totalInterval}M");
            
            $timePeriod = new DatePeriod($startTime, $interval, $endTime, 2);
            
            foreach($timePeriod as $timeSlot){
                if($timeSlot->modify("+{$totalInterval} minute") > $endTime || $timeSlot >= $endTime){
                    break;
                }
                
                if(!$this->isBooked($timeSlot)){
                    $daySlots[] = $timeSlot->format('H:i:s').'-'.$timeSlot->modify("+{$this->duration} minute")->format('H:i:s');
                }
            }
        }
        return $daySlots;
    }
    
    private function isBooked(DateTimeImmutable $slot)
    {
        return Booking::isBooked($slot, $slot->modify("+{$this->duration} minute"));
    }
}