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

const Create = ({successCallback}) => {
  const [isOpen, setIsOpen] = useState(false);

  const {data:inputs, setData:setInputs, post, isLoading} = useForm({});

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
    post('booking_types', {successCallback: successCallback})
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
            <div className="sb-text-2xl sb-font-bold">Add New Booking Type</div>
          </SheetTitle>
          <SheetDescription className="sb-space-y-2">
            <div>Create a new booking type by providing required info...</div>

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
                  htmlFor="price"
                >
                  Price ($)
                </label>
                <Input
                  className="sb-border-gray-300"
                  type="text"
                  name="price"
                  value={inputs?.price}
                  id="price"
                  placeholder="Enter the price"
                  onChange={(e) => handleChange(e.target.name, e.target.value)}
                />
              </div>
              {/* Input field end */}

              {/* Input field start */}
              <div className="sb-space-y-2">
                <label
                  className="sb-text-black sb-font-bold sb-text-lg"
                  htmlFor="duration"
                >
                  Duration (Minutes)
                </label>
                <Input
                  className="sb-border-gray-300"
                  type="number"
                  name="duration"
                  value={inputs?.duration}
                  id="duration"
                  placeholder="Enter the duration"
                  onChange={(e) => handleChange(e.target.name, e.target.value)}
                />
              </div>
              {/* Input field end */}

              {/* Input field start */}
              <div className="sb-space-y-2">
                <label
                  className="sb-text-black sb-font-bold sb-text-lg"
                  htmlFor="buffer_time"
                >
                  Buffer Time (Minutes)
                </label>
                <Input
                  className="sb-border-gray-300"
                  type="number"
                  name="buffer_time"
                  value={inputs?.buffer_time}
                  id="buffer_time"
                  placeholder="Enter the buffer time"
                  onChange={(e) => handleChange(e.target.name, e.target.value)}
                />
              </div>
              {/* Input field end */}

              {/* Input field start */}
              <div className="sb-space-y-2">
                <label
                  className="sb-text-black sb-font-bold sb-text-lg"
                  htmlFor="deposit_type"
                >
                  Deposit Type
                </label>
                <Select
                  className="sb-border-gray-300"
                  name="deposit_type"
                  value={inputs?.deposit_type}
                  id="deposit_type"
                  onValueChange={(value) => handleChange('deposit_type', value)}
                >
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fixed">Fixed</SelectItem>
                    <SelectItem value="percent">Percent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {/* Input field end */}

              {/* Input field start */}
              <div className="sb-space-y-2">
                <label
                  className="sb-text-black sb-font-bold sb-text-lg"
                  htmlFor="deposit_amount"
                >
                  Deposit Amount
                </label>
                <Input
                  className="sb-border-gray-300"
                  type="text"
                  name="deposit_amount"
                  value={inputs?.deposit_amount}
                  id="deposit_amount"
                  placeholder="Enter the deposit amount"
                  onChange={(e) => handleChange(e.target.name, e.target.value)}
                />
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
