import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetFooter,
  SheetClose,
} from "@/components/ui/sheet";
import { PlusIcon } from "@radix-ui/react-icons";
import { useEffect, useState } from "@wordpress/element";
import { ImSpinner10 } from "react-icons/im";
import useForm from "@/hooks/useForm";
import SelectInput from "@/components/SelectInput";
import TextInput from "@/components/TextInput";

const Create = ({ successCallback }) => {
  const [isOpen, setIsOpen] = useState(false);

  const { data: inputs, setData: setInputs, post, isLoading } = useForm({});

  useEffect(() => {
    setInputs({});
  }, [isOpen]);

  const handleChange = (name, value) => {
    setInputs({
      ...inputs,
      [name]: value,
    });
  };

  const handleSubmit = async () => {
    post("booking_types", { successCallback: successCallback });
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button onClick={() => setIsOpen(!isOpen)}>
          <PlusIcon className="mr-2" /> Add New
        </Button>
      </SheetTrigger>
      <SheetContent className="py-16 overflow-y-scroll">
        {isLoading && (
          <div className="w-full flex items-center justify-center fixed h-full left-0 right-0 top-0 bg-black/50 z-50">
            <ImSpinner10 className="relative text-white text-2xl animate-spin z-50" />
          </div>
        )}
        <SheetHeader>
          <SheetTitle>
            <div className="text-2xl font-bold">Add New Booking Type</div>
          </SheetTitle>
          <SheetDescription className="space-y-2">
            <div>Create a new booking type by providing required info...</div>

            <div className="space-y-3">
              <TextInput
                label={"Name"}
                name="name"
                value={inputs?.name}
                onChange={handleChange}
              />
              <TextInput
                label={"Description"}
                name="description"
                value={inputs?.description}
                onChange={handleChange}
                type="textarea"
              />
              <TextInput
                label={"Price ($)"}
                name="price"
                value={inputs?.price}
                onChange={handleChange}
              />
              <TextInput
                label={"Duration (Minutes)"}
                name="duration"
                value={inputs?.duration}
                onChange={handleChange}
              />
              <TextInput
                label={"Buffer Time (Minutes)"}
                name="buffer_time"
                value={inputs?.buffer_time}
                onChange={handleChange}
              />
              <SelectInput
                label={"Deposit Type"}
                name="deposit_type"
                value={inputs?.deposit_type}
                onChange={handleChange}
                options={[
                  { name: "Fixed", id: "fixed" },
                  { name: "Percent", id: "percent" },
                ]}
              />
              <TextInput
                label={"Deposit Amount"}
                name="deposit_amount"
                value={inputs?.deposit_amount}
                onChange={handleChange}
              />
            </div>
          </SheetDescription>
        </SheetHeader>
        <SheetFooter>
          <div className="w-full mt-4 flex justify-start gap-2">
            <Button isLoading={isLoading} onClick={handleSubmit}>
              Save
            </Button>
            <SheetClose>
              <Button variant="secondary">Cancel</Button>
            </SheetClose>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};

export default Create;
