import { formattedDate } from "@/lib/utils";
import ResourceView from "@/components/ResourceView";

const BookingTypes = () => {
  const fields = [
    {
      label: "Name",
      type: "text",
      name: "name",
      value: "",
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
      label: "Price ($)",
      type: "text",
      name: "price",
      value: "",
      placeholder: "Enter the price",
    },
    {
      label: "Duration (Minutes)",
      type: "text",
      name: "duration",
      value: "",
      placeholder: "Enter the duration",
    },
    {
      label: "Deposit Type",
      type: "select",
      name: "deposit_type",
      value: "fixed",
      depends_on: "price",
      compare_type: ">",
      compare_value: 0,
      options: [
        {
          value: "fixed",
          label: "Fixed",
        },
        {
          value: "percent",
          label: "Percent",
        },
      ],
    },
    {
      label: "Deposit Amount ($)",
      type: "text",
      name: "deposit_amount",
      value: "",
      placeholder: "Enter the deposit amount",
      depends_on: "price",
      compare_type: ">",
      compare_value: 0,
    },
    {
      label: "Buffer Time (Minutes)",
      type: "text",
      name: "buffer_time",
      value: "",
      placeholder: "Enter the buffer time",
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
      pageTitle={"Booking Types"}
      columns={columns}
      resourceName={"booking_types"}
      fields={fields}
      createPopupTitle={"Add New Booking Type"}
      createPopupDescription={
        "Create a new booking type by providing required info..."
      }
      updatePopupTitle={"Update Booking Type"}
      updatePopupDescription={
        "Update booking type by providing required info..."
      }
    />
  );
};

export default BookingTypes;
