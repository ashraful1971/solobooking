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
import { useContext, useEffect, useState } from "@wordpress/element";
import { useToast } from "@/components/ui/use-toast";
import { getBaseURL } from "@/lib/utils";
import InputField from "./InputField";
import AppContext from "@/context/AppContext";
import { ImSpinner10 } from "react-icons/im";

const UpdateRecord = ({
  activeRecord,
  setActiveRecord,
  title,
  description,
  resourceName,
  fields = [],
  successCallback,
}) => {
  const [isOpen, setIsOpen] = useState(activeRecord !== null);
  const [inputFields, setInputFields] = useState(fields);
  const [inputs, setInputs] = useState(activeRecord || {});

  const { toast } = useToast();

  const { isLoading, setIsLoading } = useContext(AppContext);

  useEffect(() => {
    setIsOpen(activeRecord !== null);
    setInputs(activeRecord || {});
  }, [activeRecord]);

  useEffect(() => {
    if (isOpen === false) {
      setActiveRecord(null);
    }
  }, [isOpen]);

  useEffect(() => {
    setInputFields(
      fields?.filter((field) => {
        if (field?.depends_on) {
          const dependentVal = inputs[field?.depends_on];
          if (field?.compare_type === "==") {
            return dependentVal === field?.compare_value;
          }
          if (field?.compare_type === "!=") {
            return dependentVal != field?.compare_value;
          }
          if (field?.compare_type === ">") {
            return dependentVal > field?.compare_value;
          }
          if (field?.compare_type === ">=") {
            return dependentVal >= field?.compare_value;
          }
          if (field?.compare_type === "<") {
            return dependentVal < field?.compare_value;
          }
          if (field?.compare_type === "<=") {
            return dependentVal <= field?.compare_value;
          }
          return false;
        } else {
          return true;
        }
      })
    );
  }, [inputs]);

  const handleChange = (name, value) => {
    setInputs({
      ...inputs,
      [name]: value,
    });
  };

  const handleSubmit = async () => {
    try {
      setIsLoading(true);
      const res = await fetch(
        `${getBaseURL()}/wp-json/solo-booking/v1/${resourceName}/${inputs?.id}`,
        {
          method: "PUT",
          body: JSON.stringify(inputs),
        }
      );
      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.message);
      }

      toast({
        title: "Success!",
        description: "Booking type updated!",
      });

      setIsOpen(false);
      setIsLoading(false);

      if (successCallback) {
        successCallback();
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Uh oh! Something went wrong.",
        description: error?.message || "There was a problem with your request.",
      });

      setIsLoading(false);
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      {/* <SheetTrigger asChild>
        <Button onClick={() => setIsOpen(!isOpen)}>
          <PlusIcon className="sb-mr-2" /> Add New
        </Button>
      </SheetTrigger> */}
      <SheetContent className="sb-py-16 sb-overflow-y-scroll">
        {isLoading && (
          <div className="sb-w-full sb-flex sb-items-center sb-justify-center sb-fixed sb-h-full sb-left-0 sb-right-0 sb-top-0 sb-bg-black/50 sb-z-50">
            <ImSpinner10 className="sb-relative sb-text-white sb-text-2xl sb-animate-spin sb-z-50" />
          </div>
        )}
        <SheetHeader>
          <SheetTitle>
            <div className="sb-text-2xl sb-font-bold">{title}</div>
          </SheetTitle>
          <SheetDescription className="sb-space-y-2">
            <div>{description}</div>
            <div className="sb-space-y-3">
              {inputFields?.length &&
                inputFields?.map((field) => (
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

export default UpdateRecord;
