import SelectInput from "@/components/SelectInput";
import useFetchBookingTypes from "../hooks/useFetchBookingTypes";
import useForm from "../hooks/useForm";
import CalenderInput from "./CalenderInput";
import TextInput from "@/components/TextInput";
import Button from "@/components/Button";
import { LuCreditCard } from "react-icons/lu";
import { MdMoney } from "react-icons/md";
import { useEffect, useState } from "@wordpress/element";
import StripeCheckout from "./StripeCheckout";
import { depositCents, formatMoney } from "@/lib/money";
import { prettyDate, convertTo12HourTimeRangeFormat } from "@/lib/utils";

const BookingForm = () => {
  const [checkoutInfo, setCheckoutInfo] = useState();
  const [confirmed, setConfirmed] = useState(null);
  const [formError, setFormError] = useState("");
  const { bookingTypes, isLoading: typesLoading, error: typesError } = useFetchBookingTypes();

  const { data, setData, isLoading, post } = useForm({
    customer_tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });

  // Refresh the public nonce on mount so a form served from a cached page
  // (where the localized nonce may be stale) still submits successfully.
  useEffect(() => {
    fetch(`${soloBooking.rest_url}solo-booking/v1/nonce`)
      .then((r) => r.json())
      .then((r) => {
        if (r?.data?.nonce) soloBooking.nonce = r.data.nonce;
      })
      .catch(() => {});
  }, []);

  const handleChange = (name, value) => {
    setFormError("");
    setData((oldData) => {
      const next = { ...oldData, [name]: value };
      // Changing the service invalidates a previously picked date/time.
      if (name === "booking_type_id") {
        delete next.date;
        delete next.start_time;
      }
      return next;
    });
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

  const priceCents = selectedBookingType ? Number(selectedBookingType.price) : 0;
  const timeZoneLabel = soloBooking?.business_tz;

  const validate = () => {
    if (!data?.booking_type_id) return "Please choose a service.";
    if (!data?.date || !data?.start_time) return "Please pick an available date and time.";
    if (!data?.name?.trim()) return "Please enter your name.";
    if (!data?.phone?.trim()) return "Please enter your phone number.";
    if (!data?.email?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return "Please enter a valid email address.";
    if (priceCents > 0 && payableCents > 0 && !data?.payment_method) return "Please choose a payment method.";
    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const problem = validate();
    if (problem) {
      setFormError(problem);
      return;
    }

    const res = await post("bookings/book", { successToast: false });
    if (!res?.data) return; // error already surfaced by the hook

    if (res.data.client_secret) {
      // Card path: open payment. Leave the form intact in case payment is abandoned.
      setCheckoutInfo(res.data.client_secret);
      return;
    }

    // Cash / free booking is confirmed immediately.
    showConfirmation();
  };

  // Shared by the cash/free path (immediately after submit) and the card path
  // (after StripeCheckout reports a successful payment) so every successful
  // booking, regardless of payment method, ends the same way.
  const showConfirmation = () => {
    const redirect = soloBooking?.redirect_url;
    if (redirect) {
      window.location.href = redirect;
      return;
    }
    setConfirmed({
      service: selectedBookingType?.name,
      date: data.date,
      time: data.start_time,
    });
  };

  const handleCardPaymentSuccess = () => {
    setCheckoutInfo(undefined);
    showConfirmation();
  };

  const reset = () => {
    setConfirmed(null);
    setCheckoutInfo(undefined);
    setData({ customer_tz: Intl.DateTimeFormat().resolvedOptions().timeZone });
  };

  if (confirmed) {
    return (
      <div className="flex justify-center items-start gap-5 px-4 sm:px-0">
        <div className="w-full sm:max-w-md md:basis-1/3 p-6 bg-white rounded border text-center space-y-3">
          <div className="mx-auto flex items-center justify-center w-12 h-12 rounded-full bg-green-100 text-green-600 text-2xl">✓</div>
          <h3 className="text-lg font-bold">You're booked!</h3>
          <p className="text-sm text-gray-600">
            {soloBooking?.success_message || "Thank you! Your booking is confirmed."}
          </p>
          {confirmed.service && (
            <p className="text-sm text-gray-800">
              <strong>{confirmed.service}</strong>
            </p>
          )}
          {confirmed.date && (
            <p className="text-sm text-gray-600">
              {prettyDate(confirmed.date)}
              {confirmed.time && <> &middot; {convertTo12HourTimeRangeFormat(confirmed.time)}</>}
            </p>
          )}
          <button type="button" className="text-sm underline text-gray-600" onClick={reset}>
            Book another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-center items-start gap-5 px-4 sm:px-0">
      <div className="w-full sm:max-w-md md:basis-1/3 p-5 bg-white rounded border">
        {typesError ? (
          <p className="text-sm text-red-600">Couldn't load services — please refresh to try again.</p>
        ) : !typesLoading && bookingTypes.length === 0 ? (
          <p className="text-sm text-gray-600">No services are available for booking right now.</p>
        ) : (
          <form onSubmit={handleSubmit} method="post" className="flex flex-col space-y-4" noValidate>
            <SelectInput
              onChange={handleChange}
              label={"Service"}
              name={"booking_type_id"}
              options={bookingTypes}
              value={data?.booking_type_id}
            ></SelectInput>
            {data?.booking_type_id && (
              <>
                <CalenderInput
                  onChange={handleChange}
                  label={"Date"}
                  bookingType={data?.booking_type_id}
                  name={"date"}
                  value={data?.date}
                  time_name={"start_time"}
                  time_value={data?.start_time}
                ></CalenderInput>
                {timeZoneLabel && (
                  <p className="text-xs text-gray-500">All times are shown in {timeZoneLabel}.</p>
                )}
              </>
            )}
            <TextInput onChange={handleChange} label={"Name"} name={"name"} value={data?.name || ""} maxLength={150}></TextInput>
            <TextInput onChange={handleChange} label={"Phone"} name={"phone"} value={data?.phone || ""} maxLength={30}></TextInput>
            <TextInput onChange={handleChange} type="email" label={"Email"} name={"email"} value={data?.email || ""} maxLength={254}></TextInput>
            <TextInput
              type="textarea"
              onChange={handleChange}
              label={"Message"}
              name={"description"}
              value={data?.description || ""}
            ></TextInput>

            {selectedBookingType && payableCents > 0 && (
              <div className="space-y-2">
                <label className="text-black font-bold text-lg" htmlFor="payment_method">
                  Payment Method
                </label>
                <div className="flex justify-start gap-4" role="radiogroup" aria-label="Payment Method">
                  {[
                    { key: "stripe", icon: <LuCreditCard className="text-xl" />, label: "Card" },
                    { key: "cash", icon: <MdMoney className="text-xl" />, label: "Cash" },
                  ].map((opt) => (
                    <div
                      key={opt.key}
                      role="radio"
                      tabIndex={0}
                      aria-checked={data?.payment_method === opt.key}
                      className={`cursor-pointer flex flex-col gap-2 justify-center items-center bg-white px-6 py-3 rounded-md border focus:outline focus:outline-2 focus:outline-black ${
                        data?.payment_method === opt.key ? "border-black" : ""
                      }`}
                      onClick={() => handleChange("payment_method", opt.key)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleChange("payment_method", opt.key);
                        }
                      }}
                    >
                      {opt.icon}
                      <span className="text-xs font-medium">{opt.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {priceCents > 0 && (
              <div className="text-sm">
                <div>
                  <strong>Total:</strong> {formatMoney(priceCents)}
                </div>
                {payableCents > 0 && payableCents < priceCents && (
                  <div>
                    <strong>Due now:</strong> {formatMoney(payableCents)}{" "}
                    <span className="text-gray-500">(deposit)</span>
                  </div>
                )}
              </div>
            )}

            {formError && <p className="text-sm text-red-600">{formError}</p>}

            <Button disabled={isLoading} loading={isLoading}>
              {payableCents > 0 ? `Book Now (${formatMoney(payableCents)})` : "Book Now"}
            </Button>
          </form>
        )}
        {checkoutInfo && (
          <StripeCheckout key={checkoutInfo} clientSecret={checkoutInfo} onSuccess={handleCardPaymentSuccess} />
        )}
      </div>
    </div>
  );
};

export default BookingForm;
