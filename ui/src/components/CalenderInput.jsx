import { useContext, useEffect, useState } from "@wordpress/element";
import { Calendar } from "./ui/calendar";
import { convertTo12HourFormat, convertTo12HourTimeRangeFormat, getBaseURL, getFormattedDate } from "@/lib/utils";
import AppContext from "@/context/AppContext";

const CalenderInput = ({
  label,
  name,
  time_name,
  value,
  time_value,
  end_time = null,
  bookingType,
  onChange,
}) => {
  const [timeSlots, setTimeSlots] = useState({});
  const [month, setMonth] = useState(new Date());

  const { isLoading, setIsLoading } = useContext(AppContext);

  useEffect(() => {
    fetchData();
  }, [month, bookingType]);

  const fetchData = async () => {
    setIsLoading(true);

    const res = await fetch(
      `${getBaseURL()}/wp-json/solo-booking/v1/bookings/slots/?month=${month.getMonth() + 1}&year=${month.getFullYear()}&type=${bookingType}`
    );

    const timeSlots = await res.json();

    setTimeSlots(timeSlots?.data);
    setIsLoading(false);
  };

  const isDisabled = (day) => {
    return !timeSlots[getFormattedDate(day)]?.length ? true : false;
  };

  const handleChange = (value, type = "date") => {
    if (type === "date") {
      onChange(name, getFormattedDate(value));
    } else {
      onChange(time_name, value);
    }
  };

  return (
    <div className="space-y-2">
      <label className="text-black font-bold text-lg" htmlFor={name}>
        {label}
      </label>
      <div>
        <Calendar
          mode="single"
          selected={value ? new Date(value + 'T00:00:00') : undefined}
          onSelect={(date) => handleChange(date, "date")}
          onMonthChange={setMonth}
          disabled={[
            {
              before: new Date(),
            },
            (day) => isDisabled(day),
          ]}
          className="rounded-md border shadow"
        />

        <div className="mt-4 flex flex-wrap gap-3 z-0">
          {end_time && time_value?.indexOf("-") == -1 && (
            <button className="px-3 py-1 rounded border bg-black text-white">
              {convertTo12HourFormat(time_value)} - {convertTo12HourFormat(end_time)}
            </button>
          )}
          {timeSlots &&
            timeSlots[value]?.map((item) => (
              <button
                disabled={item === time_value}
                onClick={() => handleChange(item, "time")}
                className="px-3 py-1 rounded border disabled:bg-black disabled:text-white"
              >
                {convertTo12HourTimeRangeFormat(item)}
              </button>
            ))}
        </div>
      </div>
    </div>
  );
};

export default CalenderInput;
