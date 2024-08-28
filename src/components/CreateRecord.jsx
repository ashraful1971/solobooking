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
import { useToast } from "@/components/ui/use-toast";
import { getBaseURL } from "@/lib/utils";
import InputField from "./InputField";

const CreateRecord = ({ title, description, resourceName, fields = [] }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [inputs, setInputs] = useState({});

  const { toast } = useToast();

  useEffect(() => {
    setInputs({})
  }, [isOpen])

  const handleChange = (name, value) => {
    setInputs({
      ...inputs,
      [name]: value,
    });
  };

  const handleSubmit = async () => {
    try {
      const res = await fetch(
        `${getBaseURL()}/wp-json/solo-booking/v1/${resourceName}`,
        {
          method: "POST",
          body: JSON.stringify(inputs),
        }
      );
      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.msg);
      }

      toast({
        title: "Success!",
        description: "New booking type added!",
      });
      setIsOpen(false);

    } catch (error) {
      toast({
        variant: "destructive",
        title: "Uh oh! Something went wrong.",
        description: error?.message || "There was a problem with your request.",
      });
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button onClick={() => setIsOpen(!isOpen)}>
          <PlusIcon className="sb-mr-2" /> Add New
        </Button>
      </SheetTrigger>
      <SheetContent className="sb-py-16 sb-overflow-y-scroll">
        <SheetHeader>
          <SheetTitle>
            <div className="sb-text-xl sb-font-bold">
              {title}
            </div>
          </SheetTitle>
          <SheetDescription className="sb-space-y-2">
            <div>{description}</div>
            <div className="sb-space-y-3">
              {fields?.length &&
                fields?.map((field) => (
                  <InputField
                    key={field?.name}
                    value={inputs[field?.name]}
                    field={field}
                    onChange={handleChange}
                  />
                ))}
            </div>
          </SheetDescription>
        </SheetHeader>
        <SheetFooter>
          <div className="sb-w-full sb-mt-4 sb-flex sb-justify-start sb-gap-2">
            <Button onClick={handleSubmit}>Save</Button>
            <SheetClose>
              <Button variant="secondary">
                Cancel
              </Button>
            </SheetClose>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};

export default CreateRecord;
