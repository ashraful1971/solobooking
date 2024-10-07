import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import WorkingDaysInput from "./WorkingDaysInput";
import MinuteInput from "./MinuteInput";
import CustomAvailabilityInput from "./CustomAvailabilityInput";

const InputField = ({field, value, onChange }) => {
    let input = null;
    if (field?.type === "text") {
      input = (
        <Input
          className="sb-border-gray-300"
          type="text"
          name={field?.name}
          value={value ?? field?.value}
          id={field?.name}
          placeholder={field?.placeholder}
          onChange={(e) => onChange(field?.name, e.target.value)}
        />
      );
    }
  
    if (field?.type === "textarea") {
      input = (
        <Textarea
          className="sb-border-gray-300"
          name={field?.name}
          value={value ?? field?.value}
          id={field?.name}
          placeholder={field?.placeholder}
          onChange={(e) => onChange(field?.name, e.target.value)}
        />
      );
    }
  
    if (field?.type === "select") {
      input = (
        <Select
          className="sb-border-gray-300"
          name={field?.name}
          value={value ?? field?.value}
          id={field?.name}
          onValueChange={(value) => onChange(field?.name, value)}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Select" />
          </SelectTrigger>
          <SelectContent>
            {field?.options?.map((option, i) => (
              <SelectItem key={i} value={option?.name}>
                {option?.value}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    }

    if (field?.type === "working_days") {
      input = (
        <WorkingDaysInput
          name={field?.name}
          value={value ?? field?.value}
          minuteInterval={field?.interval || 15}
          onChange={(data) => onChange(field?.name, data)}
        />
      );
    }
    
    if (field?.type === "custom_availability") {
      input = (
        <CustomAvailabilityInput
          name={field?.name}
          value={value ?? field?.value}
          minuteInterval={field?.interval || 15}
          onChange={(data) => onChange(field?.name, data)}
        />
      );
    }
    
    if (field?.type === "minute") {
      input = (
        <MinuteInput
          name={field?.name}
          value={value ?? field?.value}
          onChange={(data) => onChange(field?.name, data)}
        />
      );
    }
  
    return (
      <div className="sb-space-y-2">
        <label className="sb-text-black sb-font-bold sb-text-lg" htmlFor={field?.name}>
          {field?.label}
        </label>
        {input}
      </div>
    );
  };


  export default InputField