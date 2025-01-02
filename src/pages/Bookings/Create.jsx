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
import useFetchBookingTypes from "@/hooks/useFetchBookingTypes";
import CalenderInput from "@/components/CalenderInput";
import TextInput from "@/components/TextInput";
import SelectInput from "@/components/SelectInput";

const Create = ({ successCallback }) => {
  const [isOpen, setIsOpen] = useState(false);

  const { data: inputs, setData: setInputs, post, isLoading } = useForm({});
  const { bookingTypes } = useFetchBookingTypes();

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
    post("bookings", {
      successCallback: () => {
        successCallback();
        setIsOpen(false);
      },
    });
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button onClick={() => setIsOpen(!isOpen)}>
          <PlusIcon className="sb-mr-2" /> Add New
        </Button>
      </SheetTrigger>
      <SheetContent className="sb-py-16 sb-overflow-y-scroll">
        {isLoading && (
          <div className="sb-w-full sb-flex sb-items-center sb-justify-center sb-fixed sb-h-full sb-left-0 sb-right-0 sb-top-0 sb-bg-black/50 sb-z-50">
            <ImSpinner10 className="sb-relative sb-text-white sb-text-2xl sb-animate-spin sb-z-50" />
          </div>
        )}
        <SheetHeader>
          <SheetTitle>
            <div className="sb-text-2xl sb-font-bold">Add New Booking</div>
          </SheetTitle>
          <SheetDescription className="sb-space-y-2">
            <div>Create a new booking by providing required info...</div>

            <div className="sb-space-y-3">
              <TextInput
                label={"Name"}
                name="name"
                value={inputs?.name}
                onChange={handleChange}
              />
              <TextInput
                label={"Phone"}
                name="phone"
                value={inputs?.phone}
                onChange={handleChange}
              />
              <TextInput
                label={"Email"}
                name="email"
                type="email"
                value={inputs?.email}
                onChange={handleChange}
              />
              <TextInput
                label={"Description"}
                name="description"
                type="textarea"
                value={inputs?.description}
                onChange={handleChange}
              />
              <SelectInput
                label={"Booking Type"}
                name="booking_type_id"
                value={inputs?.booking_type_id}
                options={bookingTypes}
                onChange={handleChange}
              />

              {inputs?.booking_type_id && (
                <CalenderInput
                  label={"Date & Time"}
                  name="date"
                  time_name="start_time"
                  value={inputs?.date}
                  time_value={inputs?.start_time}
                  bookingType={inputs?.booking_type_id}
                  onChange={handleChange}
                />
              )}

              <SelectInput
                label={"Status"}
                name="status"
                value={inputs?.status}
                options={[
                  { id: "pending", name: "Pending" },
                  { id: "approved", name: "Approved" },
                  { id: "cancelled", name: "Cancelled" },
                ]}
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

export default Create;
