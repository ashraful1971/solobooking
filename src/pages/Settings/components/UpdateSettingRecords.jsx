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
import InputField from "../../../components/InputField";
import { Separator } from "@/components/ui/separator";

const UpdateSettingRecords = ({
  resourceName,
  settings,
  activeSheet = {},
  setActiveSheet,
  successCallback,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(activeSheet);
  const [inputFields, setInputFields] = useState(activeSheet?.fields);
  const [inputs, setInputs] = useState(settings || {});

  const { toast } = useToast();

  useEffect(() => {
    setInputs(settings);
  }, [settings]);

  useEffect(() => {
    setIsOpen(activeSheet !== null);
  }, [activeSheet]);

  useEffect(() => {
    if (isOpen === false) {
      setActiveSheet(null);
    }
  }, [isOpen]);

  useEffect(() => {
    setInputFields(
      activeSheet?.fields?.filter((field) => {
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
  }, [activeSheet, inputs]);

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
        `${getBaseURL()}/wp-json/solo-booking/v1/${resourceName}`,
        {
          method: "POST",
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
      <SheetContent className="sb-py-16 sb-overflow-y-scroll lg:sb-max-w-[500px]">
        <SheetHeader>
          <SheetTitle>
            <div className="sb-text-2xl sb-font-bold">{activeSheet?.title}</div>
          </SheetTitle>
          <SheetDescription className="sb-space-y-2">
            <div>{activeSheet?.description}</div>
            <Separator />
            <div className="sb-space-y-8 sb-pt-4">
              {inputFields?.length > 0 &&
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
          {inputFields?.length > 0 && (
            <div className="sb-w-full sb-mt-8 sb-flex sb-justify-start sb-gap-2">
              <Button isLoading={isLoading} onClick={handleSubmit}>
                Save
              </Button>
              <SheetClose>
                <Button variant="secondary">Cancel</Button>
              </SheetClose>
            </div>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};

export default UpdateSettingRecords;
