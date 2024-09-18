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

const UpdateSettingRecords = ({ title, description, resourceName, settings, fields = [], setFields, successCallback }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(fields !== null);
  const [inputFields, setInputFields] = useState(fields);
  const [inputs, setInputs] = useState(settings || {});

  const { toast } = useToast();

  useEffect(() => {
    setInputs(settings)
  }, [settings])
 
  useEffect(() => {
    setIsOpen(fields !== null)
  }, [fields])
  
  useEffect(() => {
    if(isOpen === false){
      setFields(null)
    }
  }, [isOpen])

  useEffect(() => {
    setInputFields(
      fields?.filter(field => {
        if(field?.depends_on){
          const dependentVal = inputs[field?.depends_on]
          if(field?.compare_type === '=='){
            return dependentVal === field?.compare_value
          }
          if(field?.compare_type === '!='){
            return dependentVal != field?.compare_value
          }
          if(field?.compare_type === '>'){
            return dependentVal > field?.compare_value
          }
          if(field?.compare_type === '>='){
            return dependentVal >= field?.compare_value
          }
          if(field?.compare_type === '<'){
            return dependentVal < field?.compare_value
          }
          if(field?.compare_type === '<='){
            return dependentVal <= field?.compare_value
          }
          return false
        } else {
          return true
        }
      })
    )
  }, [fields, inputs])

  const handleChange = (name, value) => {
    setInputs({
      ...inputs,
      [name]: value,
    });
  };

  const handleSubmit = async () => {
    try {
      setIsLoading(true)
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
      setIsLoading(false)

      if(successCallback){
        successCallback()
      }

    } catch (error) {
      toast({
        variant: "destructive",
        title: "Uh oh! Something went wrong.",
        description: error?.message || "There was a problem with your request.",
      });

      setIsLoading(false)
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button onClick={() => setIsOpen(!isOpen)}>
          <PlusIcon className="sb-mr-2" /> Add New
        </Button>
      </SheetTrigger>
      <SheetContent className="sb-py-16 sb-overflow-y-scroll lg:sb-max-w-[500px]">
        <SheetHeader>
          <SheetTitle>
            <div className="sb-text-xl sb-font-bold">
              {title}
            </div>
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
            <Button isLoading={isLoading} onClick={handleSubmit}>Save</Button>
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

export default UpdateSettingRecords;
