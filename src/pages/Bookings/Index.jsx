import { convertTo12HourFormat, prettyDate } from "@/lib/utils";
import Create from "./Create";
import Resource from "@/components/Resource";
import Update from "./Update";

const BookingTypes = () => {
  const columns = [
    {
      name: "name",
      label: "Name",
    },
    {
      name: "amount",
      label: "Price",
      filter: (val) => <>${val}</>,
    },
    {
      name: "paid_amount",
      label: "Paid",
      filter: (val) => <>${val}</>,
    },
    {
      name: "status",
      label: "Status",
      filter: (val) => <>{val}</>,
    },
    {
      name: "date",
      label: "Date",
      filter: (val) => prettyDate(val),
    },
    {
      name: "start_time",
      label: "Start Time",
      filter: (val) => <>{convertTo12HourFormat(val)}</>,
    },
    {
      name: "end_time",
      label: "End Time",
      filter: (val) => <>{convertTo12HourFormat(val)}</>,
    },
    {
      name: "created_at",
      label: "Booked At",
      filter: (val) => prettyDate(val),
    },
  ];

  return (
    <Resource
        pageTitle={'Bookings'}
        resource={'bookings'}
        columns={columns}
        createComponent={(successCallback) => <Create successCallback={successCallback} />}
        updateComponent={(activeRecord, setActiveRecord, successCallback) => <Update activeRecord={activeRecord} setActiveRecord={setActiveRecord} successCallback={successCallback} />}
      />
  );
};

export default BookingTypes;
