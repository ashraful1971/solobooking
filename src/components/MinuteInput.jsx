import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SelectGroup } from "@radix-ui/react-select";

const MinuteInput = ({ name, value, onChange, label }) => {
  const getOptions = () => {
    const intervals = [];
    for (let time = 5; time <= 60; time += 5) {
      intervals.push(time);
    }
    return intervals;
  };

  return (
    <div className="sb-space-y-2">
      <label className="sb-text-black sb-font-bold sb-text-lg" htmlFor={name}>
        {label}
      </label>
      <Select
        className="sb-border-gray-300"
        name={name}
        value={value}
        id={name}
        onValueChange={(newValue) => onChange(name, newValue)}
      >
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="Select" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup className="sb-overflow-y-auto sb-max-h-[10rem]">
            {getOptions()?.map((option) => (
              <SelectItem key={option} value={option.toString()}>
                {option}m
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  );
};

export default MinuteInput;
