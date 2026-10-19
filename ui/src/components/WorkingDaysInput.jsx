import { useEffect, useState } from "@wordpress/element";
import { __ } from "@wordpress/i18n";
import { Switch } from "./ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  compareTimeString,
  convertTo12HourFormat,
  generateTimeSlots,
} from "@/lib/utils";
import { PlusIcon, TrashIcon } from "@radix-ui/react-icons";

const DAYS = ["saturday", "sunday", "monday", "tuesday", "wednesday", "thursday", "friday"];

// Display labels only — DAYS itself stays untranslated since it's used as data keys.
const dayLabel = (day) => ({
  saturday: __("Saturday", "solo-booking"),
  sunday: __("Sunday", "solo-booking"),
  monday: __("Monday", "solo-booking"),
  tuesday: __("Tuesday", "solo-booking"),
  wednesday: __("Wednesday", "solo-booking"),
  thursday: __("Thursday", "solo-booking"),
  friday: __("Friday", "solo-booking"),
}[day]);

// Fresh objects every time — day rows must never share slot references.
const freshSlots = () => [{ start: "09:00:00", end: "21:00:00" }];

const defaultAvailability = () =>
  Object.fromEntries(DAYS.map((day) => [day, freshSlots()]));

const parseValue = (value) => {
  if (!value) return null;
  if (typeof value !== "string") return value;
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
};

const WorkingDaysInput = ({ label, name, value, onChange, minuteInterval = 15 }) => {
  const [availability, setAvailability] = useState(
    () => parseValue(value) ?? defaultAvailability()
  );

  const timeSlots = generateTimeSlots("00:00:00", "23:59:59", minuteInterval);

  useEffect(() => {
    onChange(name, availability);
  }, [availability]);

  const handleChange = (day, index, type, value) => {
    setAvailability((prev) => ({
      ...prev,
      [day]: prev[day].map((slot, i) =>
        i === index ? { ...slot, [type]: value } : slot
      ),
    }));
  };

  const addSlot = (day) => {
    setAvailability((prev) => ({
      ...prev,
      [day]: [...prev[day], ...freshSlots()],
    }));
  };

  const removeSlot = (day, i) => {
    setAvailability((prev) => ({
      ...prev,
      [day]: prev[day]?.filter((item, index) => i !== index),
    }));
  };

  const toggleDay = (day, status) => {
    setAvailability((prev) => ({
      ...prev,
      [day]: status ? freshSlots() : [],
    }));
  };

  return (
    <div className="space-y-2">
      <label className="text-black font-bold text-lg" htmlFor={name}>
        {label}
      </label>
      <div className="space-y-3">
        {Object.keys(availability).map((day) => (
          <div className="flex gap-5" key={day}>
            <div className="w-24 flex gap-2 text-gray-800 font-medium mt-2">
              <Switch
                checked={availability[day].length > 0}
                onCheckedChange={(val) => toggleDay(day, val)}
              />{" "}
              {dayLabel(day)}
            </div>

            <div className="space-y-2">
              {availability[day]?.map((slot, i) => (
                <div className="flex items-center gap-4 px-4" key={i}>
                  <Select
                    value={slot?.start}
                    onValueChange={(val) => handleChange(day, i, "start", val)}
                  >
                    <SelectTrigger className="w-[100px]">
                      <SelectValue placeholder={__("Start", "solo-booking")} />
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
                    <SelectTrigger className="w-[100px]">
                      <SelectValue placeholder={__("End", "solo-booking")} />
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
                        className="flex items-center justify-center text-black text-lg font-bold size-9 rounded hover:bg-slate-100 transition-all"
                        onClick={() => addSlot(day)}
                      >
                        <PlusIcon />
                      </button>
                    ) : (
                      <button
                        className="flex items-center justify-center text-black text-lg font-bold size-9 rounded hover:bg-red-200 transition-all"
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
