import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Pencil2Icon, TrashIcon } from "@radix-ui/react-icons";
import ConfirmationDialog from "@/components/ConfirmationDialog";
import { useContext, useEffect, useState } from "@wordpress/element";
import AppContext from "@/context/AppContext";
import PageContainer from "./PageContainer";
import useForm from "@/hooks/useForm";

const Resource = ({
  pageTitle,
  resource,
  columns,
  createComponent,
  updateComponent,
}) => {
  const [activeRecord, setActiveRecord] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  const { data, setData, get, destroy } = useForm();

  const { isLoading, setIsLoading } = useContext(AppContext);

  useEffect(() => {
    fetchData();
  }, [currentPage]);

  const fetchData = async () => {
    get(`${resource}?page=${currentPage}`);
  };

  const deleteData = async (id) => {
    destroy(`${resource}/${id}`, { successCallback: fetchData });
  };

  const pageLinks = () => {
    if (!data) return null;

    const lastPage = Math.ceil(data.total / data.limit);
    const items = [];

    for (let i = 1; i <= lastPage; i++) {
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
      buttonComponent={createComponent !== null && createComponent(fetchData)}
    >
      <div className="sb-bg-white sb-px-4 sb-rounded sb-shadow-[0_0_50px_0_rgba(0,0,0,0.05)]">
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
            (data?.results?.length
              ? data?.results?.map((record, i) => (
                  <TableRow key={record?.id}>
                    <TableCell>
                      {data?.limit * (currentPage - 1) + i + 1}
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
                      {updateComponent !== null && (
                        <button
                          onClick={() => setActiveRecord(record)}
                          className="sb-p-1 sb-text-xs sb-rounded sb-bg-green-500 sb-text-white"
                        >
                          <Pencil2Icon />
                        </button>
                      )}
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
              : <div className="sb-p-4">No data found</div>)}
        </TableBody>
      </Table>
      </div>

      {data?.last_page !== false && data?.last_page > 1 && (
        <div className="sb-flex sb-items-center sb-justify-end sb-gap-2 sb-mt-6">
          Pages {pageLinks()}
        </div>
      )}

      {updateComponent !== null &&
        updateComponent(activeRecord, setActiveRecord, fetchData)}
    </PageContainer>
  );
};

export default Resource;
