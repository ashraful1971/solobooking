import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";

const SelectInput = ({ label, name, value, options, onChange }) => {
  return (
    <div className="sb-space-y-2">
      <label className="sb-text-black sb-font-bold sb-text-lg" htmlFor="name">
        {label}
      </label>
      <Select
        className="sb-border-gray-300"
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
