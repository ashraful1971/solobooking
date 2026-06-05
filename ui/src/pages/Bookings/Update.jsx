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
import useFetchBookingTypes from "@/hooks/useFetchBookingTypes";
import CalenderInput from "@/components/CalenderInput";

const Update = ({ activeRecord, setActiveRecord, successCallback }) => {
  const {
    data: inputs,
    setData: setInputs,
    put,
    isLoading,
  } = useForm(activeRecord);

  const { bookingTypes } = useFetchBookingTypes();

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
    put(`bookings/${activeRecord?.id}`, {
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
                  end_time={inputs?.end_time}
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
