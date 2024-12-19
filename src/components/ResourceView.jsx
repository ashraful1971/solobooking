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
import { getBaseURL } from "@/lib/utils";
import CreateRecord from "@/components/CreateRecord";
import { useContext, useEffect, useState } from "@wordpress/element";
import { Skeleton } from "@/components/ui/skeleton";
import { Pencil2Icon, TrashIcon } from "@radix-ui/react-icons";
import UpdateRecord from "@/components/UpdateRecord";
import ConfirmationDialog from "@/components/ConfirmationDialog";
import AppContext from "@/context/AppContext";

const ResourceView = ({
  pageTitle,
  columns = [],
  resourceName,
  fields,
  createPopupTitle,
  createPopupDescription,
  updatePopupTitle,
  updatePopupDescription,
}) => {
  const [data, setData] = useState([]);
  const [activeRecord, setActiveRecord] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  const { isLoading, setIsLoading } = useContext(AppContext);

  useEffect(() => {
    fetchData();
  }, [currentPage]);

  const fetchData = async () => {
    setIsLoading(true);

    const res = await fetch(
      `${getBaseURL()}/wp-json/solo-booking/v1/${resourceName}?page=${currentPage}`
    );

    setData(await res.json());
    setIsLoading(false);
  };

  const deleteData = async (id) => {
    setIsLoading(true);

    const res = await fetch(
      `${getBaseURL()}/wp-json/solo-booking/v1/${resourceName}/${id}`,
      {
        method: "DELETE",
      }
    );

    fetchData();
  };

  const handleUpdatePopup = (record) => {
    setActiveRecord(record);
  };

  const successCallback = () => {
    fetchData();
  };

  const pageLinks = () => {
    const items = [];
    for (let i = 1; i <= data?.last_page; i++) {
      items.push(
        <button
          key={i}
          onClick={() => setCurrentPage(i)}
          disabled={currentPage === i}
          className={`${
            currentPage === i ? "sb-bg-zinc-100" : ""
          } sb-px-3 sb-py-1 sb-rounded sb-border`}
        >
          {i}
        </button>
      );
    }
    return items;
  };

  return (
    <PageContainer
      title={pageTitle}
      buttonComponent={
        <CreateRecord
          title={createPopupTitle}
          description={createPopupDescription}
          resourceName={resourceName}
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
            {columns?.map((item) => (
              <TableHead key={item?.name}>{item?.label}</TableHead>
            ))}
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
                  {columns?.map((item) => (
                    <TableCell>
                      <Skeleton className="sb-h-4 sb-w-full" />
                    </TableCell>
                  ))}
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
                    <TableCell>
                      {data?.per_page * (currentPage - 1) + i + 1}
                    </TableCell>

                    {columns?.map((item) => {
                      if (item?.filter) {
                        return (
                          <TableCell>
                            {item?.filter(record[item?.name])}
                          </TableCell>
                        );
                      }

                      return <TableCell>{record[item?.name]}</TableCell>;
                    })}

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
      {data?.last_page && data?.last_page > 1 && (
        <div className="sb-flex sb-items-center sb-justify-end sb-gap-2 sb-mt-6">
          Pages {pageLinks()}
        </div>
      )}
      <UpdateRecord
        activeRecord={activeRecord}
        setActiveRecord={setActiveRecord}
        title={updatePopupTitle}
        description={updatePopupDescription}
        resourceName={resourceName}
        fields={fields}
        successCallback={successCallback}
      />
    </PageContainer>
  );
};

export default ResourceView;
