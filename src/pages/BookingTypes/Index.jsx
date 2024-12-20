import { formattedDate } from "@/lib/utils";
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
    <Resource
        pageTitle={'Booking Types'}
        resource={'booking_types'}
        columns={columns}
        createComponent={(successCallback) => <Create successCallback={successCallback} />}
        updateComponent={(activeRecord, setActiveRecord, successCallback) => <Update activeRecord={activeRecord} setActiveRecord={setActiveRecord} successCallback={successCallback} />}
      />
  );
};

export default BookingTypes;
