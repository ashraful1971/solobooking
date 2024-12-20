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
      <SheetContent className="sb-py-16 sb-overflow-y-scroll">
        {isLoading && (
          <div className="sb-w-full sb-flex sb-items-center sb-justify-center sb-fixed sb-h-full sb-left-0 sb-right-0 sb-top-0 sb-bg-black/50 sb-z-50">
            <ImSpinner10 className="sb-relative sb-text-white sb-text-2xl sb-animate-spin sb-z-50" />
          </div>
        )}
        <SheetHeader>
          <SheetTitle>
            <div className="sb-text-2xl sb-font-bold">Update Booking Type</div>
          </SheetTitle>
          <SheetDescription className="sb-space-y-2">
            <div>Create a new booking type by providing required info...</div>

            <div className="sb-space-y-3">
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
          <div className="sb-w-full sb-mt-4 sb-flex sb-justify-start sb-gap-2">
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
