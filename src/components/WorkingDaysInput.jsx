import { useEffect, useState } from "@wordpress/element";
import { Switch } from "./ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { capitalizeFirstLetter } from "@/lib/utils";

const defaultSlots = [
  {
    start: "09:00am",
    end: "09:00pm",
  },
];

const WorkingDaysInput = ({ value, onChange }) => {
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

  useEffect(() => {
    onChange(availability);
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
                    <SelectItem value="09:00am">09:00AM</SelectItem>
                    <SelectItem value="09:30am">09:30AM</SelectItem>
                    <SelectItem value="10:00am">10:00AM</SelectItem>
                  </SelectContent>
                </Select>
                <div>-</div>
                <Select
                  value={slot?.end}
                  onValueChange={(val) => handleChange(day, i, "end", val)}
                >
                  <SelectTrigger className="sb-w-[100px]">
                    <SelectValue placeholder="End" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="09:00pm">09:00PM</SelectItem>
                    <SelectItem value="09:30pm">09:30PM</SelectItem>
                    <SelectItem value="10:00pm">10:00PM</SelectItem>
                  </SelectContent>
                </Select>
                <div>
                  {i === 0 ? (
                    <button
                      className="sb-flex sb-items-center sb-justify-center sb-text-black sb-text-lg sb-font-bold sb-size-9 sb-rounded hover:sb-bg-slate-100 sb-transition-all"
                      onClick={() => addSlot(day)}
                    >
                      +
                    </button>
                  ) : (
                    <button
                      className="sb-flex sb-items-center sb-justify-center sb-text-black sb-text-lg sb-font-bold sb-size-9 sb-rounded hover:sb-bg-red-200 sb-transition-all"
                      onClick={() => removeSlot(day, i)}
                    >
                      -
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export default WorkingDaysInput;
