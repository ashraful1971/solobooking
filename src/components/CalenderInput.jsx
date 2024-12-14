import { useEffect, useState } from "@wordpress/element";
import { Calendar } from "./ui/calendar";
import { generateTimeSlots, getBaseURL, getFormattedDate, getISODateString, isSameDate } from "@/lib/utils";

const CalenderInput = ({ name, time_name, value, data, dependsOn, onChange, getInput, inputs }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [timeSlots, setTimeSlots] = useState({})
  const [month, setMonth] = useState(new Date().getMonth()+1)

   useEffect(() => {
     fetchData();
   }, [month, inputs]);
 
   const fetchData = async () => {
     setIsLoading(true);
 
     const res = await fetch(
       `${getBaseURL()}/wp-json/solo-booking/v1/bookings/slots/?month=${month}&type=${getInput(dependsOn)}`
     );
 
     setTimeSlots(await res.json());
     setIsLoading(false);
   };

  const isDisabled = (day) => {
    return !timeSlots[getFormattedDate(day)]?.length ? true : false
  };

  const handleChange = (value, type = 'date') => {
    if(type === 'date'){
      onChange(name, getFormattedDate(value))
    } else {
      onChange(time_name, value)
    }

  }

  return !isLoading && timeSlots && (
    <div>
      <Calendar
        mode="single"
        selected={new Date(value)}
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
        {timeSlots && timeSlots[value]?.map(item => (
          <button disabled={item === getInput(time_name)} onClick={() => handleChange(item, 'time')} className="sb-px-3 sb-py-1 sb-rounded sb-border disabled:sb-bg-black disabled:sb-text-white">{ item }</button>
        ))}
      </div>
    </div>
  );
};

export default CalenderInput;
