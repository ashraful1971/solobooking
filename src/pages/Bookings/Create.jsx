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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import useForm from "@/hooks/useForm";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import useFetchBookingTypes from "@/hooks/useFetchBookingTypes";
import CalenderInput from "@/components/CalenderInput";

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
    post("bookings", { successCallback: () => {
      successCallback();
      setIsOpen(false);
    }});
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
              {/* Input field start */}
              <div className="sb-space-y-2">
                <label
                  className="sb-text-black sb-font-bold sb-text-lg"
                  htmlFor="name"
                >
                  Name
                </label>
                <Input
                  className="sb-border-gray-300"
                  type="text"
                  name="name"
                  value={inputs?.name}
                  id="name"
                  placeholder="Enter the name"
                  onChange={(e) => handleChange(e.target.name, e.target.value)}
                />
              </div>
              {/* Input field end */}
             
              {/* Input field start */}
              <div className="sb-space-y-2">
                <label
                  className="sb-text-black sb-font-bold sb-text-lg"
                  htmlFor="name"
                >
                  Phone
                </label>
                <Input
                  className="sb-border-gray-300"
                  type="text"
                  name="phone"
                  value={inputs?.phone}
                  id="phone"
                  placeholder="Enter the phone"
                  onChange={(e) => handleChange(e.target.name, e.target.value)}
                />
              </div>
              {/* Input field end */}

              {/* Input field start */}
              <div className="sb-space-y-2">
                <label
                  className="sb-text-black sb-font-bold sb-text-lg"
                  htmlFor="name"
                >
                  Email
                </label>
                <Input
                  className="sb-border-gray-300"
                  type="email"
                  name="email"
                  value={inputs?.email}
                  id="email"
                  placeholder="Enter the email"
                  onChange={(e) => handleChange(e.target.name, e.target.value)}
                />
              </div>
              {/* Input field end */}

              {/* Input field start */}
              <div className="sb-space-y-2">
                <label
                  className="sb-text-black sb-font-bold sb-text-lg"
                  htmlFor="description"
                >
                  Description
                </label>
                <Textarea
                  className="sb-border-gray-300"
                  type="text"
                  name="description"
                  value={inputs?.description}
                  id="description"
                  placeholder="Enter the description"
                  onChange={(e) => handleChange(e.target.name, e.target.value)}
                />
              </div>
              {/* Input field end */}

              {/* Input field start */}
              <div className="sb-space-y-2">
                <label
                  className="sb-text-black sb-font-bold sb-text-lg"
                  htmlFor="description"
                >
                  Booking Type
                </label>
                <Select
                  className="sb-border-gray-300"
                  name="booking_type_id"
                  value={inputs?.booking_type_id}
                  id="booking_type_id"
                  onValueChange={(value) => handleChange('booking_type_id', value)}
                >
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    {bookingTypes.map((option, i) => (
                      <SelectItem key={i} value={option?.id}>
                        {option?.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {/* Input field end */}

              {/* Input field start */}
              {inputs?.booking_type_id && (
                <div className="sb-space-y-2">
                  <label
                    className="sb-text-black sb-font-bold sb-text-lg"
                    htmlFor="date"
                  >
                    Date & Time
                  </label>
                  <CalenderInput
                    name="date"
                    time_name="start_time"
                    value={inputs?.date}
                    time_value={inputs?.start_time}
                    bookingType={inputs?.booking_type_id}
                    onChange={handleChange}
                  />
                </div>
              )}
              {/* Input field end */}

              {/* Input field start */}
              <div className="sb-space-y-2">
                <label
                  className="sb-text-black sb-font-bold sb-text-lg"
                  htmlFor="status"
                >
                  Status
                </label>
                <Select
                  className="sb-border-gray-300"
                  name="status"
                  value={inputs?.status}
                  id="status"
                  onValueChange={(value) => handleChange('status', value)}
                >
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {/* Input field end */}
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
