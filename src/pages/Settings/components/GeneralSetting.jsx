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
import { LuSettings } from "react-icons/lu";
import SettingCard from "./SettingCard";
import TextInput from "@/components/TextInput";
import MinuteInput from "@/components/MinuteInput";

const GeneralSetting = ({settings, resourceName, invalidateSettingState=null}) => {
  const [isOpen, setIsOpen] = useState(false);

  const { data: inputs, setData: setInputs, isLoading, post } = useForm(settings);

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
          icon={<LuSettings />}
          title={'General Settings'}
          description='You can update the buffer time, time interval etc from here.'
        />
      </SheetTrigger>
      <SheetContent className="sb-py-16 sb-overflow-y-scroll lg:sb-max-w-[500px]">
        <SheetHeader>
          <SheetTitle>
            <div className="sb-text-2xl sb-font-bold">General Settings</div>
          </SheetTitle>
          <SheetDescription className="sb-space-y-2">
            <div>
              You can update the buffer time, time interval etc from here.
            </div>
            <Separator />
            <div className="sb-space-y-8 sb-pt-4">
              <TextInput name="name" label="Name" value={inputs?.name} onChange={handleChange} />
              <MinuteInput name="time_interval" label="Time Interval" value={inputs?.time_interval} onChange={handleChange} />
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

export default GeneralSetting;
