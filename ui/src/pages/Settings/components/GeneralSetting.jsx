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
      <SheetContent className="py-16 overflow-y-scroll lg:max-w-[500px]">
        <SheetHeader>
          <SheetTitle>
            <div className="text-2xl font-bold">General Settings</div>
          </SheetTitle>
          <SheetDescription className="space-y-2">
            <div>
              You can update the buffer time, time interval etc from here.
            </div>
            <Separator />
            <div className="space-y-8 pt-4">
              <TextInput name="name" label="Name" value={inputs?.name} onChange={handleChange} />
              <MinuteInput name="time_interval" label="Time Interval" value={inputs?.time_interval} onChange={handleChange} />
            </div>
          </SheetDescription>
        </SheetHeader>
        <SheetFooter>
          <div className="w-full mt-8 flex justify-start gap-2">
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
