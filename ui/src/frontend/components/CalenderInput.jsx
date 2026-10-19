import { useEffect, useState } from "@wordpress/element";
import { __ } from "@wordpress/i18n";
import { Calendar } from "@/components/ui/calendar";
import { cn, convertTo12HourFormat, convertTo12HourTimeRangeFormat, getFormattedDate } from "@/lib/utils";
import { format } from "date-fns";
import { LuCalendarSearch, LuClock } from "react-icons/lu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { ImSpinner } from "react-icons/im";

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
  const [isLoading, setIsLoading] = useState(false);
  const [timeSlots, setTimeSlots] = useState({});
  const [error, setError] = useState(false);
  const [month, setMonth] = useState(new Date());

  useEffect(() => {
    fetchData();
  }, [month, bookingType]);

  const fetchData = async () => {
    setIsLoading(true);
    setError(false);
    try {
      const res = await fetch(
        `${soloBooking.rest_url}solo-booking/v1/bookings/slots?month=${
          month.getMonth() + 1
        }&year=${month.getFullYear()}&type=${bookingType}`
      );
      const response = await res.json();
      setTimeSlots(response?.data ?? {});
    } catch {
      setTimeSlots({});
      setError(true);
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
      <div className="space-y-4">
        <Popover>
          <PopoverTrigger asChild>
            <button
              variant={"outline"}
              className={cn(
                "w-full flex justify-start items-center px-4 py-1 border rounded",
                !value && "text-muted-foreground"
              )}
            >
              <LuCalendarSearch className="mr-2 h-4 w-4" />
              {value ? format(new Date(value + "T00:00:00"), "PPP") : <span>{__("Pick a date", "solo-booking")}</span>}
            </button>
          </PopoverTrigger>
          <PopoverContent className="relative w-auto p-0">
            {isLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-white z-10">
                <ImSpinner className="animate-spin h-10 w-10 m-auto" />
              </div>
            )}
            <Calendar
              mode="single"
              selected={value ? new Date(value + "T00:00:00") : undefined}
              onSelect={(date) => handleChange(date, "date")}
              onMonthChange={setMonth}
              disabled={[
                {
                  before: new Date(),
                },
                (day) => isDisabled(day),
              ]}
            />
            {error && (
              <div className="px-3 py-2 text-sm text-red-600">
                {__("Couldn't load available times — please try again.", "solo-booking")}
              </div>
            )}
          </PopoverContent>
        </Popover>

        {value && (
          <>
            <div className="pt-2 text-black font-bold text-lg">
              {__("Time", "solo-booking")}
            </div>
            <Popover>
              <PopoverTrigger asChild>
                <button
                  variant={"outline"}
                  className={cn(
                    "w-full flex justify-start items-center px-4 py-1 border rounded",
                    !value && "text-muted-foreground"
                  )}
                >
                  <LuClock className="mr-2 h-4 w-4" />
                  {time_value ? convertTo12HourTimeRangeFormat(time_value) : <span>{__("Pick a time slot", "solo-booking")}</span>}
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 max-h-[300px] overflow-y-auto">
                <div className="flex flex-col gap-2 z-0">
                  {end_time && time_value?.indexOf("-") == -1 && (
                    <button className="px-3 py-1 rounded border bg-black text-white">
                      {convertTo12HourFormat(time_value)}-
                      {convertTo12HourFormat(end_time)}
                    </button>
                  )}
                  {timeSlots?.[value]?.length ? (
                    timeSlots[value].map((item) => (
                      <button
                        key={item}
                        disabled={item === time_value}
                        onClick={() => handleChange(item, "time")}
                        className="px-3 py-1 rounded border disabled:bg-black disabled:text-white"
                      >
                        {convertTo12HourTimeRangeFormat(item)}
                      </button>
                    ))
                  ) : (
                    <div className="px-3 py-2 text-sm text-gray-500">{__("No times available this day.", "solo-booking")}</div>
                  )}
                </div>
              </PopoverContent>
            </Popover>
          </>
        )}
      </div>
    </div>
  );
};

export default CalenderInput;
