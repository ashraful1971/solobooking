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
import { Skeleton } from "@/components/ui/skeleton";
import { Pencil2Icon, TrashIcon } from "@radix-ui/react-icons";
import UpdateRecord from "@/components/UpdateRecord";
import ConfirmationDialog from "@/components/ConfirmationDialog";

const BookingTypes = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [records, setRecords] = useState([]);
  const [activeRecord, setActiveRecord] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);

    const res = await fetch(
      `${getBaseURL()}/wp-json/solo-booking/v1/booking_types`
    );

    setRecords(await res.json());
    setIsLoading(false);
  };

  const deleteData = async (id) => {
    setIsLoading(true);

    const res = await fetch(
      `${getBaseURL()}/wp-json/solo-booking/v1/booking_types/${id}`,
      {
        method: 'DELETE'
      }
    );
    
    fetchData()
  }

  const handleUpdatePopup = (record) => {
    setActiveRecord(record);
  };

  const updateCallback = () => {
    fetchData();
  };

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
      <Table>
        {/* <TableCaption>A list of your recent invoices.</TableCaption> */}
        <TableHeader>
          <TableRow>
            <TableHead>#</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Price</TableHead>
            <TableHead>Duration</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && (
            <>
              {[1, 2, 3, 4, 5].map((item) => (
                <TableRow>
                  <TableCell>
                    <Skeleton className="sb-h-4 sb-w-full" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="sb-h-4 sb-w-full" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="sb-h-4 sb-w-full" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="sb-h-4 sb-w-full" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="sb-h-4 sb-w-full" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="sb-h-4 sb-w-full" />
                  </TableCell>
                </TableRow>
              ))}
            </>
          )}
          {!isLoading &&
            (records?.length
              ? records?.map((record, i) => (
                  <TableRow key={record?.id}>
                    <TableCell>{i + 1}</TableCell>
                    <TableCell>{record?.name}</TableCell>
                    <TableCell>${record?.price}</TableCell>
                    <TableCell>{record?.duration}m</TableCell>
                    <TableCell>{formattedDate(record?.created_at)}</TableCell>
                    <TableCell className="sb-space-x-2">
                      <button
                        onClick={() => handleUpdatePopup(record)}
                        className="sb-p-1 sb-text-xs sb-rounded sb-bg-green-500 sb-text-white"
                      >
                        <Pencil2Icon />
                      </button>
                      <ConfirmationDialog
                        title="Are you absolutely sure?"
                        description="This action cannot be undone. This will permanently delete your account and remove your data from our servers."
                        actionCallback={() => deleteData(record?.id)}
                      >
                        <button className="sb-p-1 sb-text-xs sb-rounded sb-bg-red-500 sb-text-white">
                          <TrashIcon />
                        </button>
                      </ConfirmationDialog>
                    </TableCell>
                  </TableRow>
                ))
              : "No data found")}
        </TableBody>
      </Table>
      <UpdateRecord
        activeRecord={activeRecord}
        setActiveRecord={setActiveRecord}
        title="Update Booking Type"
        description="Update booking type by providing required info..."
        resourceName="booking_types"
        fields={fields}
        successCallback={updateCallback}
      />
    </PageContainer>
  );
};

export default BookingTypes;
