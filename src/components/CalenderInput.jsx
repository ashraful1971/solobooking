import { useEffect, useState } from "@wordpress/element";
import { Calendar } from "./ui/calendar";
import { generateTimeSlots, getISODateString, isSameDate } from "@/lib/utils";

const CalenderInput = ({ name, time_name, value, data, dependsOn, onChange, getInput }) => {
  const [timeSlots, setTimeSlots] = useState([])
  const workingDays = data?.workingDays ? JSON.parse(data?.workingDays) : {}
  const customAvailabilities = data?.customAvailabilities ? JSON.parse(data?.customAvailabilities) : []
  const bookingTypes = data?.bookingTypes

  useEffect(() => {
    if(value) {
      createTimeSlots(value)
    }
  }, [value])

  const createTimeSlots = (date) => {
    let timeRange = []
    const customDayRule = findCustomWorkingDay(date, customAvailabilities)

    if(customDayRule && customDayRule?.status === true){
        timeRange = customDayRule?.slots
    }

    else if(isWorkingDay(date, workingDays)){
      timeRange = getWorkingDaySlots(date, workingDays)
    }

    //todo: handle booked slots
    let slots = []
    const bookingType = bookingTypes?.find(item => item.id === getInput(dependsOn))
    timeRange.forEach(item => {
      slots = [...slots, ...generateTimeSlots(item.start, item.end, bookingType?.duration, bookingType?.buffer_time)]
    })

    setTimeSlots(slots)
    
  }

  const isDisabled = (day) => {
    const customDayRule = findCustomWorkingDay(day, customAvailabilities)

    if(customDayRule && customDayRule?.status === false){
        return true;
    }

    if(!isWorkingDay(day, workingDays)){
        return true;
    }
  };

  const isWorkingDay = (day, workingDays) => {
    const dayString = new Date(day)
      .toLocaleString("en-us", { weekday: "long" })
      .toLowerCase();
    return workingDays[dayString]?.length > 0
  };
  
  const getWorkingDaySlots = (day, workingDays) => {
    const dayString = new Date(day)
      .toLocaleString("en-us", { weekday: "long" })
      .toLowerCase();
    return workingDays[dayString]
  };

  const findCustomWorkingDay = (day, customDates) => {
    if(customDates?.length === 0){
        return false
    }
    return customDates.find(item => isSameDate(item?.date, day)) || false
  };

  const isBooked = (day, bookings) => {
    //is there any slot left to book on this day?
  };

  const handleChange = (value, type = 'date') => {
    if(type === 'date'){
      onChange(name, value)
    } else {
      onChange(time_name, value)
    }

  }

  return workingDays && (
    <div>
      <Calendar
        mode="single"
        selected={value}
        onSelect={date => handleChange(date, 'date')}
        disabled={[
          {
            before: new Date(),
          },
          (day) => isDisabled(day),
        ]}
        className="sb-rounded-md sb-border sb-shadow"
      />

      <div className="sb-mt-4 sb-flex sb-flex-wrap sb-gap-3">
        {timeSlots && timeSlots?.map(item => (
          <button disabled={item === getInput(time_name)} onClick={() => handleChange(item, 'time')} className="sb-px-3 sb-py-1 sb-rounded sb-border disabled:sb-bg-black disabled:sb-text-white">{ item }</button>
        ))}
      </div>
    </div>
  );
};

export default CalenderInput;
