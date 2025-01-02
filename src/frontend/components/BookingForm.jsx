import SelectInput from "@/components/SelectInput";
import useFetchBookingTypes from "../hooks/useFetchBookingTypes";
import useForm from "../hooks/useForm";
import CalenderInput from "./CalenderInput";
import TextInput from "@/components/TextInput";
import Button from "@/components/Button";
import { LuCreditCard } from "react-icons/lu";
import { MdMoney } from "react-icons/md";
import { ImPaypal } from "react-icons/im";
import { useState } from "@wordpress/element";
import StripeCheckout from "./StripeCheckout";
import { format, parse } from "date-fns";

const BookingForm = () => {
  const [checkoutInfo, setCheckoutInfo] = useState();
  const { bookingTypes, invalidateState } = useFetchBookingTypes();

  const { data, setData, isLoading, post } = useForm();

  const handleChange = (name, value) => {
    setData({
      ...data,
      [name]: value,
    });
  };

  const handleSumit = async (e) => {
    e.preventDefault();
    const res = await post("bookings/book", {
      successCallback: () => {
        setData({});
        invalidateState();
      },
      resetData: true,
      successToast: !(payableAmount > 0),
    });

    if (res && typeof res === "string") {
      setCheckoutInfo(res);
    }
  };

  const selectedBookingType = bookingTypes.find(
    (item) => item.id === data?.booking_type_id
  );

  const payableAmount = parseFloat(
    selectedBookingType?.deposit_type === "fixed"
      ? selectedBookingType.price
      : (selectedBookingType?.price / 100) * selectedBookingType?.deposit_amount
  );

  return (
    <div className="sb-flex sb-justify-center sb-items-start sb-gap-5">
      {/* Left Section Start  */}
      <div className="sb-basis-1/3 sb-p-5 sb-bg-white sb-rounded sb-border">
        <form
          onSubmit={handleSumit}
          method="post"
          className="sb-flex sb-flex-col sb-space-y-4"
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

          {selectedBookingType && payableAmount > 0 && (
            <>
              <div className="sb-space-y-2">
                <label
                  className="sb-text-black sb-font-bold sb-text-lg"
                  htmlFor="name"
                >
                  Payment Method
                </label>
                <div className="sb-flex sb-justify-start sb-gap-4">
                  <div
                    className={`sb-cursor-pointer sb-flex sb-flex-col sb-gap-2 sb-justify-center sb-items-center sb-bg-white sb-px-6 sb-py-3 sb-rounded-md sb-border ${
                      data?.payment_method === "card" ? "sb-border-black" : ""
                    }`}
                    onClick={() => handleChange("payment_method", "card")}
                  >
                    <LuCreditCard className="sb-text-xl" />
                    <span className="sb-text-xs sb-font-medium">Card</span>
                  </div>
                  <div
                    className={`sb-cursor-pointer sb-flex sb-flex-col sb-gap-2 sb-justify-center sb-items-center sb-bg-white sb-px-6 sb-py-3 sb-rounded-md sb-border ${
                      data?.payment_method === "paypal" ? "sb-border-black" : ""
                    }`}
                    onClick={() => handleChange("payment_method", "paypal")}
                  >
                    <ImPaypal className="sb-text-xl" />
                    <span className="sb-text-xs sb-font-medium">Paypal</span>
                  </div>
                  <div
                    className={`sb-cursor-pointer sb-flex sb-flex-col sb-gap-2 sb-justify-center sb-items-center sb-bg-white sb-px-6 sb-py-3 sb-rounded-md sb-border ${
                      data?.payment_method === "cash" ? "sb-border-black" : ""
                    }`}
                    onClick={() => handleChange("payment_method", "cash")}
                  >
                    <MdMoney className="sb-text-xl" />
                    <span className="sb-text-xs sb-font-medium">Cash</span>
                  </div>
                </div>
              </div>
              <div className="text-sm">
                <div>
                  <strong>Total Price:</strong>{" "}
                  {selectedBookingType ? `$${selectedBookingType.price}` : ""}
                </div>
                <div>
                  <strong>Amount to be paid:</strong>{" "}
                  {selectedBookingType ? `$${payableAmount?.toFixed(2)}` : ""}
                </div>
              </div>
            </>
          )}

          <Button disabled={isLoading} loading={isLoading}>
            Book Now{" "}
            {selectedBookingType ? `($${payableAmount?.toFixed(2)})` : ""}
          </Button>
        </form>
        {checkoutInfo && <StripeCheckout clientSecret={checkoutInfo} />}
      </div>
      {/* Left Section End  */}
    </div>
  );
};

export default BookingForm;
