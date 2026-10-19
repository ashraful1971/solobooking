import { __, sprintf } from "@wordpress/i18n";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";

const TextInput = ({ label, name, value, placeholder, type = "text", maxLength, onChange }) => {
  if (type === "textarea") {
    return (
      <div className="space-y-2">
        <label className="text-black font-bold text-lg" htmlFor={name}>
          {label}
        </label>
        <Textarea
          className="border-gray-300"
          name={name}
          value={value}
          id={name}
          maxLength={maxLength}
          placeholder={
            placeholder ||
            sprintf(
              /* translators: %s: form field name, e.g. "name" */
              __("Enter %s", "solo-booking"),
              name
            )
          }
          onChange={(e) => onChange(e.target.name, e.target.value)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <label className="text-black font-bold text-lg" htmlFor={name}>
        {label}
      </label>
      <Input
        className="border-gray-300"
        type={type}
        name={name}
        value={value}
        id={name}
        maxLength={maxLength}
        placeholder={
            placeholder ||
            sprintf(
              /* translators: %s: form field name, e.g. "name" */
              __("Enter %s", "solo-booking"),
              name
            )
          }
        onChange={(e) => onChange(e.target.name, e.target.value)}
      />
    </div>
  );
};

export default TextInput;
