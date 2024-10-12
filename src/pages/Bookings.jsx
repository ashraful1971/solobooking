import { formattedDate } from "@/lib/utils";
import ResourceView from "@/components/ResourceView";
import useFetchOption from "@/hooks/useFetchOption";
import { useState } from "@wordpress/element";
import useFetchBookingTypes from "@/hooks/useFetchBookingTypes";

const Bookings = () => {
  const { isLoading, setIsLoading } = useState(true);
  const { isLoading: loadingOptions, settings } = useFetchOption();
  const { isLoading: loadingBookingTypes, bookingTypes } = useFetchBookingTypes();

  const fields = [
    {
      label: "Booking Type",
      type: "select",
      name: "booking_type",
      value: "",
      options: bookingTypes?.map(item => ({value: item?.id, label: item?.name})),
      placeholder: "Enter the name",
    },
    {
      label: "Description",
      type: "textarea",
      name: "description",
      value: "",
      placeholder: "Write description",
    },
    {
      label: "Paid Amount ($)",
      type: "text",
      name: "paid_amount",
      value: "",
      placeholder: "Enter the paid amount",
    },
    {
      label: "Date & Time",
      type: "calender",
      name: "date",
      time_name: "time",
      value: "",
      placeholder: "Select the date",
      data: {
        workingDays: settings?.availability,
        customAvailabilities: settings?.custom_availability,
        bookingTypes: bookingTypes,
      },

      depends_on: "booking_type",
      compare_type: "!=",
      compare_value: undefined,
    },
    {
      label: "Start Time",
      type: "text",
      name: "start_time",
      value: "",
      placeholder: "Select the start time",
      depends_on: "date",
      compare_type: "!=",
      compare_value: "",
    },
    {
      label: "End Time",
      type: "text",
      name: "end_time",
      value: "",
      placeholder: "Select the end time",
      depends_on: "start_time",
      compare_type: "!=",
      compare_value: "",
    },
  ];

  const columns = [
    {
      name: "name",
      label: "Name",
    },
    {
      name: "price",
      label: "Price",
      filter: (val) => <>${val}</>,
    },
    {
      name: "duration",
      label: "Duration",
      filter: (val) => <>{val}m</>,
    },
    {
      name: "created_at",
      label: "Date",
      filter: (val) => formattedDate(val),
    },
  ];

  return (
    <ResourceView
      pageTitle={"Bookings"}
      columns={columns}
      resourceName={"bookings"}
      fields={fields}
      createPopupTitle={"Schedule New Booking"}
      createPopupDescription={
        "Schedule a new booking by providing required info..."
      }
      updatePopupTitle={"Update Booking"}
      updatePopupDescription={"Update booking by providing required info..."}
    />
  );
};

export default Bookings;
