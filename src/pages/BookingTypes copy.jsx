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
  const [data, setData] = useState([]);
  const [activeRecord, setActiveRecord] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    fetchData();
  }, [currentPage]);

  const fetchData = async () => {
    setIsLoading(true);

    const res = await fetch(
      `${getBaseURL()}/wp-json/solo-booking/v1/booking_types?page=${currentPage}`
    );

    setData(await res.json());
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

  const successCallback = () => {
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

  const pageLinks = () => {
    const items = []
    for(let i=1; i <= data?.last_page; i++){
      items.push((<button key={i} onClick={() => setCurrentPage(i)} disabled={currentPage === i} className={`${currentPage === i ? 'sb-bg-zinc-100' : ''} sb-px-3 sb-py-1 sb-rounded sb-border`}>{i}</button>))
    }
    return items
  }

  return (
    <PageContainer
      title={"Booking Types"}
      buttonComponent={
        <CreateRecord
          title="Add New Booking Type"
          description="Create a new booking type by providing required info..."
          resourceName="booking_types"
          fields={fields}
          successCallback={successCallback}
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
              {[1, 2, 3, 4, 5].map((item, i) => (
                <TableRow key={i}>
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
            (data?.items?.length
              ? data?.items?.map((record, i) => (
                  <TableRow key={record?.id}>
                    <TableCell>{(data?.per_page * (currentPage-1)) + i + 1}</TableCell>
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
      {data?.last_page && data?.last_page > 1 && <div className="sb-flex sb-items-center sb-justify-end sb-gap-2 sb-mt-6">Pages {pageLinks()}</div>}
      <UpdateRecord
        activeRecord={activeRecord}
        setActiveRecord={setActiveRecord}
        title="Update Booking Type"
        description="Update booking type by providing required info..."
        resourceName="booking_types"
        fields={fields}
        successCallback={successCallback}
      />
    </PageContainer>
  );
};

export default BookingTypes;
