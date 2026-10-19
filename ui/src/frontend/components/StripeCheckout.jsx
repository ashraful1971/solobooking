import { loadStripe } from "@stripe/stripe-js";
import {
  useStripe,
  useElements,
  PaymentElement,
  Elements,
} from "@stripe/react-stripe-js";
import { DrawerPopup } from "@/components/DrawerPopup";
import Button from "@/components/Button";
import { toast } from "@/components/ui/use-toast";
import { useState } from "@wordpress/element";
import { __ } from "@wordpress/i18n";

const stripePromise = loadStripe(soloBooking?.stripe_key);

const StripeCheckout = ({ clientSecret, onSuccess }) => {
  const [isOpen, setIsOpen] = useState(clientSecret);

  const options = {
    clientSecret: clientSecret,
  };

  return (
    <Elements stripe={stripePromise} options={options}>
      <DrawerPopup isOpen={isOpen} onOpenChange={setIsOpen}>
        <CheckoutForm
          successCallback={() => {
            setIsOpen(false);
            onSuccess?.();
          }}
        />
      </DrawerPopup>
    </Elements>
  );
};

const CheckoutForm = ({successCallback}) => {
  const [isLoading, setIsLoading] = useState(false);
  const stripe = useStripe();
  const elements = useElements();

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsLoading(true);

    const result = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: soloBooking?.redirect_url,
      },
      redirect: "if_required",
    });

    if (result.error) {
      // Show error to your customer (for example, payment details incomplete)
      toast({
        variant: "destructive",
        title: __("Uh oh! Something went wrong.", "solo-booking"),
        description: result.error.message || __("There was a problem with your request.", "solo-booking"),
      });

    } else {
      successCallback()
      toast({
        variant: "success",
        title: __("Success.", "solo-booking"),
        description: __("Booking has been confirmed.", "solo-booking"),
      });
    }

    setIsLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement />
      <Button disabled={!stripe || isLoading} loading={isLoading}>{__("Submit", "solo-booking")}</Button>
    </form>
  );
};

export default StripeCheckout;
