import Loading from "@/components/Loading";
import PageContainer from "@/components/PageContainer";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formattedDate, getBaseURL } from "@/lib/utils";
import CreateRecord from "@/components/CreateRecord";
import { useEffect, useState } from "@wordpress/element";

const BookingTypes = () => {
  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      const res = await fetch(
        `${getBaseURL()}/wp-json/solo-booking/v1/booking_types`
      );
      setRecords(await res.json());
      setLoading(false);
    };

    fetchData();
  }, []);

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
    },
    {
      label: "Buffer Time (Minutes)",
      type: "text",
      name: "buffer_time",
      value: "",
      placeholder: "Enter the buffer time",
    },
  ];

  return (
    <PageContainer
      title={"Booking Types"}
      buttonComponent={
        <CreateRecord
          title="Add New Booking Type"
          description="Create a new booking type by providing required info..."
          resourceName="booking_types"
          fields={fields}
        />
      }
    >
      {loading ? (
        <Loading />
      ) : (
        <Table>
          {/* <TableCaption>A list of your recent invoices.</TableCaption> */}
          <TableHeader>
            <TableRow>
              <TableHead>#</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Duration</TableHead>
              <TableHead>Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {records?.length
              ? records?.map((record, i) => (
                  <TableRow key={record?.id}>
                    <TableCell>{i + 1}</TableCell>
                    <TableCell>{record?.name}</TableCell>
                    <TableCell>${record?.price}</TableCell>
                    <TableCell>{record?.duration}m</TableCell>
                    <TableCell>{formattedDate(record?.created_at)}</TableCell>
                  </TableRow>
                ))
              : "No data found"}
          </TableBody>
        </Table>
      )}
    </PageContainer>
  );
};

export default BookingTypes;
