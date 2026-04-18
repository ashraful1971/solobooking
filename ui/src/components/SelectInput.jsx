import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";

const SelectInput = ({ label, name, value, options, onChange }) => {
  return (
    <div className="space-y-2">
      <label className="text-black font-bold text-lg" htmlFor="name">
        {label}
      </label>
      <Select
        className="border-gray-300"
        name={name}
        value={value || null}
        id={name}
        onValueChange={(val) => onChange(name, val)}
      >
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="Select" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={null}>Select</SelectItem>
          {options?.map((option) => (
            <SelectItem key={option?.id} value={option?.id}>
              {option?.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};

export default SelectInput;
