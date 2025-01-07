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
import { useState } from "@wordpress/element";
import { Separator } from "@/components/ui/separator";
import useForm from "@/hooks/useForm";
import { LuCalendarClock, LuSettings } from "react-icons/lu";
import SettingCard from "./SettingCard";
import TextInput from "@/components/TextInput";
import WorkingDaysInput from "@/components/WorkingDaysInput";
import CustomAvailabilityInput from "@/components/CustomAvailabilityInput";

const AvailabilitySetting = ({ settings, resourceName, invalidateSettingState=null }) => {
  const [isOpen, setIsOpen] = useState(false);

  const {
    data: inputs,
    setData: setInputs,
    isLoading,
    post,
  } = useForm(settings);

  const handleChange = (name, value) => {
    setInputs({
      ...inputs,
      [name]: value,
    });
  };

  const handleSubmit = () => {
    post(resourceName, {
      successCallback: invalidateSettingState ? invalidateSettingState : null
    });
  };

  return (
    <Sheet onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <SettingCard
          onClick={() => setIsOpen(true)}
          icon={<LuCalendarClock />}
          title={"Availability Setting"}
          description="You can update the availability from here."
        />
      </SheetTrigger>
      <SheetContent className="sb-py-16 sb-overflow-y-scroll lg:sb-max-w-[500px]">
        <SheetHeader>
          <SheetTitle>
            <div className="sb-text-2xl sb-font-bold">Availability Setting</div>
          </SheetTitle>
          <SheetDescription className="sb-space-y-2">
            <div>You can update the availability from here.</div>
            <Separator />
            <div className="sb-space-y-8 sb-pt-4">
              <TextInput
                name="name"
                label="Name"
                value={inputs?.name}
                onChange={handleChange}
              />
              <WorkingDaysInput
                label={"Availability"}
                name={"availability"}
                value={inputs?.availability}
                minuteInterval={inputs?.time_interval || 15}
                onChange={handleChange}
              />
              <CustomAvailabilityInput
                label={"Custom Availability"}
                name={"custom_availability"}
                value={inputs?.custom_availability}
                minuteInterval={inputs?.time_interval || 15}
                onChange={handleChange}
              />
            </div>
          </SheetDescription>
        </SheetHeader>
        <SheetFooter>
          <div className="sb-w-full sb-mt-8 sb-flex sb-justify-start sb-gap-2">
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

export default AvailabilitySetting;
