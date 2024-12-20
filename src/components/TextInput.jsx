import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";

const TextInput = ({ label, name, value, placeholder, type="text", onChange }) => {
  if(type === 'textarea') {
    return (
      <div className="sb-space-y-2">
        <label className="sb-text-black sb-font-bold sb-text-lg" htmlFor="name">
          {label}
        </label>
        <Textarea
          className="sb-border-gray-300"
          type={type}
          name={name}
          value={value}
          id={name}
          placeholder={placeholder || `Enter ${name}`}
          onChange={(e) => onChange(e.target.name, e.target.value)}
        />
      </div>
    );
  }

  return (
    <div className="sb-space-y-2">
      <label className="sb-text-black sb-font-bold sb-text-lg" htmlFor="name">
        {label}
      </label>
      <Input
        className="sb-border-gray-300"
        type={type}
        name={name}
        value={value}
        id={name}
        placeholder={placeholder || `Enter ${name}`}
        onChange={(e) => onChange(e.target.name, e.target.value)}
      />
    </div>
  );
};

export default TextInput;
