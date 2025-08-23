import { useEffect, useState } from "@wordpress/element";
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
  const [month, setMonth] = useState(new Date());

  useEffect(() => {
    fetchData();
  }, [month, bookingType]);

  const fetchData = async () => {
    setIsLoading(true);

    const res = await fetch(
      `${soloBooking.rest_url}solo-booking/v1/bookings/slots/?month=${
        month.getMonth() + 1
      }&year=${month.getFullYear()}&type=${bookingType}`
    );

    const response = await res.json();

    setTimeSlots(response?.data);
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
      <div className="sb-space-y-4">
        <Popover>
          <PopoverTrigger asChild>
            <button
              variant={"outline"}
              className={cn(
                "sb-w-full sb-flex sb-justify-start sb-items-center sb-px-4 sb-py-1 sb-border sb-rounded",
                !value && "text-muted-foreground"
              )}
            >
              <LuCalendarSearch className="sb-mr-2 sb-h-4 sb-w-4" />
              {value ? format(value, "PPP") : <span>Pick a date</span>}
            </button>
          </PopoverTrigger>
          <PopoverContent className="sb-relative sb-w-auto sb-p-0">
            {isLoading && (
              <div className="sb-absolute sb-inset-0 sb-flex sb-items-center sb-justify-center sb-bg-black/50 sb-text-white sb-z-10">
                <ImSpinner className="sb-animate-spin sb-h-10 sb-w-10 sb-m-auto" />
              </div>
            )}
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
            />
          </PopoverContent>
        </Popover>

        {value && (
          <>
            <div className="sb-pt-2 sb-text-black sb-font-bold sb-text-lg">
              Time
            </div>
            <Popover>
              <PopoverTrigger asChild>
                <button
                  variant={"outline"}
                  className={cn(
                    "sb-w-full sb-flex sb-justify-start sb-items-center sb-px-4 sb-py-1 sb-border sb-rounded",
                    !value && "text-muted-foreground"
                  )}
                >
                  <LuClock className="sb-mr-2 sb-h-4 sb-w-4" />
                  {time_value ? convertTo12HourTimeRangeFormat(time_value) : <span>Pick a time slot</span>}
                </button>
              </PopoverTrigger>
              <PopoverContent className="sb-w-auto sb-p-0 sb-max-h-[300px] sb-overflow-y-auto">
                <div className="sb-flex sb-flex-col sb-gap-2 sb-z-0">
                  {end_time && time_value?.indexOf("-") == -1 && (
                    <button className="sb-px-3 sb-py-1 sb-rounded sb-border sb-bg-black sb-text-white">
                      {convertTo12HourFormat(time_value)}-
                      {convertTo12HourFormat(end_time)}
                    </button>
                  )}
                  {timeSlots ? (
                    timeSlots[value]?.map((item) => (
                      <button
                        disabled={item === time_value}
                        onClick={() => handleChange(item, "time")}
                        className="sb-px-3 sb-py-1 sb-rounded sb-border disabled:sb-bg-black disabled:sb-text-white"
                      >
                        {convertTo12HourTimeRangeFormat(item)}
                      </button>
                    ))
                  ) : (
                    <div>No slots avaialble</div>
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
