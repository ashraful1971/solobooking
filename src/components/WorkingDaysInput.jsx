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
} from "@/lib/utils";
import { PlusIcon, TrashIcon } from "@radix-ui/react-icons";

const defaultSlots = [
  {
    start: "09:00:00",
    end: "21:00:00",
  },
];

const WorkingDaysInput = ({ label, name, value, onChange, minuteInterval = 15 }) => {
  let valueData = value;
  if (valueData && typeof valueData === "string") {
    valueData = JSON.parse(valueData);
  }

  const [availability, setAvailability] = useState(
    valueData
      ? valueData
      : {
          saturday: defaultSlots,
          sunday: defaultSlots,
          monday: defaultSlots,
          tuesday: defaultSlots,
          wednesday: defaultSlots,
          thursday: defaultSlots,
          friday: defaultSlots,
        }
  );

  const timeSlots =  generateTimeSlots("00:00:00", "23:59:59", minuteInterval);

  useEffect(() => {
    onChange(name, availability);
  }, [availability]);

  const handleChange = (day, index, type, value) => {
    const changedData = availability[day];
    changedData[index] = {
      start: type === "start" ? value : changedData[index]?.start,
      end: type === "end" ? value : changedData[index]?.end,
    };
    setAvailability({
      ...availability,
      [day]: changedData,
    });
  };

  const addSlot = (day) => {
    setAvailability({
      ...availability,
      [day]: [...availability[day], ...defaultSlots],
    });
  };

  const removeSlot = (day, i) => {
    setAvailability({
      ...availability,
      [day]: availability[day]?.filter((item, index) => i !== index),
    });
  };

  const toggleDay = (day, status) => {
    setAvailability({
      ...availability,
      [day]: status ? defaultSlots : [],
    });
  };

  return (
    <div className="sb-space-y-2">
      <label className="sb-text-black sb-font-bold sb-text-lg" htmlFor={name}>
        {label}
      </label>
      <div className="sb-space-y-3">
        {Object.keys(availability).map((day) => (
          <div className="sb-flex sb-gap-5">
            <div className="sb-w-24 sb-flex sb-gap-2 sb-text-gray-800 sb-font-medium sb-mt-2">
              <Switch
                checked={availability[day].length}
                onCheckedChange={(val) => toggleDay(day, val)}
              />{" "}
              {capitalizeFirstLetter(day)}
            </div>

            <div className="sb-space-y-2">
              {availability[day]?.map((slot, i) => (
                <div className="sb-flex sb-items-center sb-gap-4 sb-px-4">
                  <Select
                    value={slot?.start}
                    onValueChange={(val) => handleChange(day, i, "start", val)}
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
                    onValueChange={(val) => handleChange(day, i, "end", val)}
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
                        onClick={() => addSlot(day)}
                      >
                        <PlusIcon />
                      </button>
                    ) : (
                      <button
                        className="sb-flex sb-items-center sb-justify-center sb-text-black sb-text-lg sb-font-bold sb-size-9 sb-rounded hover:sb-bg-red-200 sb-transition-all"
                        onClick={() => removeSlot(day, i)}
                      >
                        <TrashIcon />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default WorkingDaysInput;
