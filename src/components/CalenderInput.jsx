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
    <div className="sb-space-y-2">
      <label className="sb-text-black sb-font-bold sb-text-lg" htmlFor={name}>
        {label}
      </label>
      <div>
        <Calendar
          mode="single"
          selected={new Date(value)}
          onSelect={(date) => handleChange(date, "date")}
          onMonthChange={setMonth}
          disabled={[
            {
              before: new Date(),
            },
            (day) => isDisabled(day),
          ]}
          className="sb-rounded-md sb-border sb-shadow"
        />

        <div className="sb-mt-4 sb-flex sb-flex-wrap sb-gap-3 sb-z-0">
          {end_time && time_value?.indexOf("-") == -1 && (
            <button className="sb-px-3 sb-py-1 sb-rounded sb-border sb-bg-black sb-text-white">
              {convertTo12HourFormat(time_value)} - {convertTo12HourFormat(end_time)}
            </button>
          )}
          {timeSlots &&
            timeSlots[value]?.map((item) => (
              <button
                disabled={item === time_value}
                onClick={() => handleChange(item, "time")}
                className="sb-px-3 sb-py-1 sb-rounded sb-border disabled:sb-bg-black disabled:sb-text-white"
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
