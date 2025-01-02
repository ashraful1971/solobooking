import { useEffect, useState } from "@wordpress/element";
import { Switch } from "./ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  capitalizeFirstLetter,
  compareTimeString,
  convertTo12HourFormat,
  generateTimeSlots,
  getISODateString,
} from "@/lib/utils";
import { Input } from "./ui/input";
import { PlusIcon, TrashIcon } from "@radix-ui/react-icons";

const defaultSlots = [
  {
    start: "09:00:00",
    end: "21:00:00",
  },
];

const defaultAvailability = [
  {
    date: getISODateString(new Date()),
    status: true,
    slots: [{ ...defaultSlots[0] }],
  },
];

const CustomAvailabilityInput = ({ label, name, value, onChange, minuteInterval = 15 }) => {
  let valueData = value;
  if (valueData && typeof valueData === "string") {
    valueData = JSON.parse(valueData);
  }

  const [availability, setAvailability] = useState(
    valueData ? valueData : JSON.parse(JSON.stringify(defaultAvailability))
  );

  const timeSlots = generateTimeSlots("00:00:00", "23:59:59", minuteInterval);

  useEffect(() => {
    onChange(name, availability);
  }, [availability]);

  const handleSlotChange = (dateIndex, index, type, value) => {
    const data = availability;
    data[dateIndex]["slots"][index] = {
      ...data[dateIndex]["slots"][index],
      start: type === "start" ? value : data[dateIndex]["slots"][index]?.start,
      end: type === "end" ? value : data[dateIndex]["slots"][index]?.end,
    };

    setAvailability([...data]);
  };

  const handleDateChange = (dateIndex, date) => {
    const data = availability;
    data[dateIndex]["date"] = date;
    setAvailability([...data]);
  };

  const addAvailability = () => {
    setAvailability([
      ...availability,
      ...JSON.parse(JSON.stringify(defaultAvailability)),
    ]);
  };

  const removeAvailability = (dateIndex) => {
    setAvailability(availability?.filter((item, i) => i !== dateIndex));
  };

  const addSlot = (dateIndex) => {
    const data = availability;
    data[dateIndex] = {
      ...availability[dateIndex],
      slots: [...availability[dateIndex]["slots"], { ...defaultSlots[0] }],
    };

    setAvailability([...data]);
  };

  const removeSlot = (dateIndex, i) => {
    const data = availability;
    data[dateIndex] = {
      ...availability[dateIndex],
      slots: availability[dateIndex]["slots"]?.filter(
        (item, index) => index !== i
      ),
    };

    setAvailability([...data]);
  };

  const toggleDate = (dateIndex, status) => {
    const data = availability;
    data[dateIndex] = {
      ...data[dateIndex],
      status: status,
    };
    setAvailability([...data]);
  };

  return (
    <div className="sb-space-y-2">
      <label className="sb-text-black sb-font-bold sb-text-lg" htmlFor={name}>
        {label}
      </label>
      <div className="sb-space-y-5">
      {availability?.map((item, index) => (
        <div key={index}>
          <div className="sb-bg-white rounded sb-shadow-[0px_2px_20px_0px_rgba(0,0,0,0.1)]">
            <div className="sb-p-4">
              <div className="sb-w-full sb-flex sb-items-center sb-justify-between sb-gap-5 sb-text-gray-800 sb-font-medium sb-mt-2">
                <div className="sb-flex sb-items-center sb-gap-2">
                  <Switch
                    checked={item?.status}
                    onCheckedChange={(val) => toggleDate(index, val)}
                  />
                  <div
                    className={`sb-text-xs ${
                      item?.status === true
                        ? "sb-text-green-500"
                        : "sb-text-red-500"
                    }`}
                  >
                    {item.status === true ? "Available" : "Unavailable"}
                  </div>
                </div>

                <div className="grow sb-flex sb-items-center sb-gap-4">
                  <div className="sb-w-full sb-text-xs">Custom Date</div>
                  <Input
                    className="sb-border-gray-300 sb-w-auto"
                    type="date"
                    name="date"
                    value={item?.date}
                    onChange={(e) => handleDateChange(index, e.target.value)}
                  />
                </div>
              </div>

              {item.status === true && (
                <div className="sb-space-y-2 sb-mt-2">
                  {item?.slots?.map((slot, i) => (
                    <div className="sb-flex sb-items-center sb-gap-4">
                      <Select
                        value={slot?.start}
                        onValueChange={(val) =>
                          handleSlotChange(index, i, "start", val)
                        }
                      >
                        <SelectTrigger className="sb-w-[100px]">
                          <SelectValue placeholder="Start" />
                        </SelectTrigger>
                        <SelectContent>
                          {timeSlots?.map((timeSlot) => (
                            <SelectItem key={timeSlot} value={timeSlot}>
                              {convertTo12HourFormat(timeSlot)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <div>-</div>
                      <Select
                        value={
                          compareTimeString(slot?.end, slot?.start).greater()
                            ? slot?.end
                            : undefined
                        }
                        onValueChange={(val) =>
                          handleSlotChange(index, i, "end", val)
                        }
                      >
                        <SelectTrigger className="sb-w-[100px]">
                          <SelectValue placeholder="End" />
                        </SelectTrigger>
                        <SelectContent>
                          {timeSlots?.map(
                            (timeSlot) =>
                              compareTimeString(
                                timeSlot,
                                slot?.start
                              ).greater() && (
                                <SelectItem key={timeSlot} value={timeSlot}>
                                  {convertTo12HourFormat(timeSlot)}
                                </SelectItem>
                              )
                          )}
                          <SelectItem value="23:59:59">{convertTo12HourFormat('23:59:59')}</SelectItem>
                        </SelectContent>
                      </Select>
                      <div>
                        {i === 0 ? (
                          <button
                            className="sb-flex sb-items-center sb-justify-center sb-text-black sb-text-lg sb-font-bold sb-size-9 sb-rounded hover:sb-bg-slate-100 sb-transition-all"
                            onClick={() => addSlot(index)}
                          >
                            <PlusIcon />
                          </button>
                        ) : (
                          <button
                            className="sb-flex sb-items-center sb-justify-center sb-text-black sb-text-lg sb-font-bold sb-size-9 sb-rounded hover:sb-bg-red-200 sb-transition-all"
                            onClick={() => removeSlot(index, i)}
                          >
                            <TrashIcon />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              className="sb-flex sb-items-center sb-justify-center sb-gap-2 sb-bg-red-100 sb-w-full sb-text-red-700 sb-text-center sb-text-xs sb-font-bold sb-px-4 sb-py-2 sb-rounded-b"
              onClick={() => removeAvailability(index)}
            >
              <TrashIcon /> Remove
            </button>
          </div>
        </div>
      ))}
      <button
        onClick={addAvailability}
        className="sb-flex sb-items-center sb-justify-center sb-gap-2 sb-w-full sb-text-xs sb-font-bold sb-bg-green-100 sb-text-green-800 sb-px-4 sb-py-2 sb-rounded"
      >
        <PlusIcon/> Add
      </button>
    </div>
    </div>
  );
};

export default CustomAvailabilityInput;
