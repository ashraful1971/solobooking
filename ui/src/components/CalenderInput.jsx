import { useEffect, useState } from "@wordpress/element";
import { __ } from "@wordpress/i18n";
import { Calendar } from "./ui/calendar";
import { convertTo12HourFormat, convertTo12HourTimeRangeFormat, getFormattedDate } from "@/lib/utils";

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
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchData();
  }, [month, bookingType]);

  const fetchData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `${soloBooking.rest_url}solo-booking/v1/bookings/slots?month=${month.getMonth() + 1}&year=${month.getFullYear()}&type=${bookingType}`,
        { headers: { "X-WP-Nonce": soloBooking.nonce } }
      );
      const payload = await res.json();
      setTimeSlots(payload?.data ?? {});
    } catch {
      setTimeSlots({});
      setError(__("Couldn't load available times — try again.", "solo-booking"));
    } finally {
      setIsLoading(false);
    }
  };

  const isDisabled = (day) => {
    return !timeSlots?.[getFormattedDate(day)]?.length;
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

        {error && <p className="text-sm text-red-600">{error}</p>}
        {isLoading && <p className="text-sm text-gray-500">{__("Loading times…", "solo-booking")}</p>}

        <div className="mt-4 flex flex-wrap gap-3 z-0">
          {end_time && time_value?.indexOf("-") == -1 && (
            <button className="px-3 py-1 rounded border bg-black text-white">
              {convertTo12HourFormat(time_value)} - {convertTo12HourFormat(end_time)}
            </button>
          )}
          {timeSlots &&
            timeSlots[value]?.map((item) => (
              <button
                key={item}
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
