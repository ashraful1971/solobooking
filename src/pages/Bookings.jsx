import { formattedDate } from "@/lib/utils";
import ResourceView from "@/components/ResourceView";

const Bookings = () => {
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
          name: "fixed",
          value: "Fixed",
        },
        {
          name: "percent",
          value: "Percent",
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
      pageTitle={"Bookings"}
      columns={columns}
      resourceName={"bookings"}
      fields={fields}
      createPopupTitle={"Schedule New Booking"}
      createPopupDescription={
        "Schedule a new booking by providing required info..."
      }
      updatePopupTitle={"Update Booking"}
      updatePopupDescription={
        "Update booking by providing required info..."
      }
    />
  );
};

export default Bookings;
