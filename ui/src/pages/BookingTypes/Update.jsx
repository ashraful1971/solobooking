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
import { useEffect } from "@wordpress/element";
import { ImSpinner10 } from "react-icons/im";
import useForm from "@/hooks/useForm";
import TextInput from "@/components/TextInput";
import SelectInput from "@/components/SelectInput";

const Update = ({ activeRecord, setActiveRecord, successCallback }) => {
  const {
    data: inputs,
    setData: setInputs,
    put,
    isLoading,
  } = useForm(activeRecord);

  useEffect(() => {
    setInputs(activeRecord || {});
  }, [activeRecord]);

  const handleChange = (name, value) => {
    setInputs({
      ...inputs,
      [name]: value,
    });
  };

  const handleSubmit = async () => {
    put(`booking_types/${activeRecord?.id}`, {
      successCallback: successCallback,
    });
  };

  return (
    <Sheet open={activeRecord?.id} onOpenChange={setActiveRecord}>
      <SheetContent className="py-16 overflow-y-scroll">
        {isLoading && (
          <div className="w-full flex items-center justify-center fixed h-full left-0 right-0 top-0 bg-black/50 z-50">
            <ImSpinner10 className="relative text-white text-2xl animate-spin z-50" />
          </div>
        )}
        <SheetHeader>
          <SheetTitle>
            <div className="text-2xl font-bold">Update Booking Type</div>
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

export default Update;
