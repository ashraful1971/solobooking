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
import { LuCreditCard, LuSettings } from "react-icons/lu";
import SettingCard from "./SettingCard";
import TextInput from "@/components/TextInput";
import MinuteInput from "@/components/MinuteInput";

const PaymentSetting = ({settings, resourceName, invalidateSettingState=null}) => {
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
          icon={<LuCreditCard />}
          title={'Payment Settings'}
          description='You can update the payment info here.'
        />
      </SheetTrigger>
      <SheetContent className="py-16 overflow-y-scroll lg:max-w-[500px]">
        <SheetHeader>
          <SheetTitle>
            <div className="text-2xl font-bold">Payment Settings</div>
          </SheetTitle>
          <SheetDescription className="space-y-2">
            <div>
              You can update the payment info here.
            </div>
            <Separator />

            <div className="space-y-8 pt-4">
              <TextInput name="stripe_publishable_key" label="Stripe Publishable Key" placeholder="Enter stripe publishable key" value={inputs?.stripe_publishable_key} onChange={handleChange} />
              <TextInput name="stripe_secret_key" label="Stripe Secret Key" placeholder="Enter stripe secret key" value={inputs?.stripe_secret_key} onChange={handleChange} />
              <TextInput name="stripe_webhook_secret" label="Stripe Webhook Secret" placeholder="Enter stripe webhook secret" value={inputs?.stripe_webhook_secret} onChange={handleChange} />
              <TextInput name="redirect_url" label="Redirect URL" placeholder="Enter redirect url" value={inputs?.redirect_url} onChange={handleChange} />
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

export default PaymentSetting;
