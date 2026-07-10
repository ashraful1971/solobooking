import SelectInput from "@/components/SelectInput";
import useFetchBookingTypes from "../hooks/useFetchBookingTypes";
import useForm from "../hooks/useForm";
import CalenderInput from "./CalenderInput";
import TextInput from "@/components/TextInput";
import Button from "@/components/Button";
import { LuCreditCard } from "react-icons/lu";
import { MdMoney } from "react-icons/md";
import { useState } from "@wordpress/element";
import StripeCheckout from "./StripeCheckout";
import { depositCents, formatMoney } from "@/lib/money";
import { toast } from "@/components/ui/use-toast";

const BookingForm = () => {
  const [checkoutInfo, setCheckoutInfo] = useState();
  const { bookingTypes, invalidateState } = useFetchBookingTypes();

  const { data, setData, isLoading, post } = useForm({
    customer_tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });

  const handleChange = (name, value) => {
    setData(oldData => ({
      ...oldData,
      [name]: value,
    }));
  };

  const handleSumit = async (e) => {
    e.preventDefault();
    const res = await post("bookings/book", {
      successCallback: () => {
        invalidateState();
      },
      resetData: true,
      successToast: false,
    });

    if (!res?.data) {
      return;
    }

    if (res.data.client_secret) {
      setCheckoutInfo(res.data.client_secret);
      return;
    }

    // Cash / free booking confirmed — redirect if configured, else show the message.
    const redirect = window.soloBooking?.redirect_url;
    if (redirect) {
      window.location.href = redirect;
    } else {
      toast({
        title: "Booking confirmed",
        description: window.soloBooking?.success_message || "Thank you! Your booking is confirmed.",
      });
    }
  };

  const selectedBookingType = bookingTypes.find(
    (item) => item.id === data?.booking_type_id
  );

  const payableCents = selectedBookingType
    ? depositCents(
        Number(selectedBookingType.price),
        selectedBookingType.deposit_type,
        Number(selectedBookingType.deposit_amount)
      )
    : 0;

  return (
    <div className="flex justify-center items-start gap-5">
      {/* Left Section Start  */}
      <div className="basis-1/3 p-5 bg-white rounded border">
        <form
          onSubmit={handleSumit}
          method="post"
          className="flex flex-col space-y-4"
        >
          <SelectInput
            onChange={handleChange}
            label={"Service"}
            name={"booking_type_id"}
            options={bookingTypes}
            value={data?.booking_type_id}
          ></SelectInput>
          {data?.booking_type_id && (
            <CalenderInput
              onChange={handleChange}
              label={"Date"}
              bookingType={data?.booking_type_id}
              name={"date"}
              value={data?.date}
              time_name={"start_time"}
              time_value={data?.start_time}
            ></CalenderInput>
          )}
          <TextInput
            onChange={handleChange}
            label={"Name"}
            name={"name"}
            value={data?.name || ""}
          ></TextInput>
          <TextInput
            onChange={handleChange}
            label={"Phone"}
            name={"phone"}
            value={data?.phone || ""}
          ></TextInput>
          <TextInput
            onChange={handleChange}
            label={"Email"}
            name={"email"}
            value={data?.email || ""}
          ></TextInput>
          <TextInput
            type="textarea"
            onChange={handleChange}
            label={"Message"}
            name={"description"}
            value={data?.description || ""}
          ></TextInput>

          {selectedBookingType && payableCents > 0 && (
            <>
              <div className="space-y-2">
                <label
                  className="text-black font-bold text-lg"
                  htmlFor="name"
                >
                  Payment Method
                </label>
                <div className="flex justify-start gap-4">
                  <div
                    className={`cursor-pointer flex flex-col gap-2 justify-center items-center bg-white px-6 py-3 rounded-md border ${
                      data?.payment_method === "stripe" ? "border-black" : ""
                    }`}
                    onClick={() => handleChange("payment_method", "stripe")}
                  >
                    <LuCreditCard className="text-xl" />
                    <span className="text-xs font-medium">Card</span>
                  </div>
                  <div
                    className={`cursor-pointer flex flex-col gap-2 justify-center items-center bg-white px-6 py-3 rounded-md border ${
                      data?.payment_method === "cash" ? "border-black" : ""
                    }`}
                    onClick={() => handleChange("payment_method", "cash")}
                  >
                    <MdMoney className="text-xl" />
                    <span className="text-xs font-medium">Cash</span>
                  </div>
                </div>
              </div>
              <div className="text-sm">
                <div>
                  <strong>Total Price:</strong>{" "}
                  {selectedBookingType ? formatMoney(Number(selectedBookingType.price)) : ""}
                </div>
                <div>
                  <strong>Amount to be paid:</strong>{" "}
                  {selectedBookingType ? formatMoney(payableCents) : ""}
                </div>
              </div>
            </>
          )}

          <Button disabled={isLoading} loading={isLoading}>
            Book Now{" "}
            {selectedBookingType ? `(${formatMoney(payableCents)})` : ""}
          </Button>
        </form>
        {checkoutInfo && <StripeCheckout key={checkoutInfo} clientSecret={checkoutInfo} />}
      </div>
      {/* Left Section End  */}
    </div>
  );
};

export default BookingForm;
