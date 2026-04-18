import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Pencil2Icon, TrashIcon } from '@radix-ui/react-icons';
import ConfirmationDialog from '@/components/ConfirmationDialog';
import { useContext, useEffect, useState } from '@wordpress/element';
import AppContext from '@/context/AppContext';
import PageContainer from './PageContainer';
import useForm from '@/hooks/useForm';
import type { PaginatedResponse } from '@/types/api';

export interface Column {
  name: string;
  label: string;
  filter?: (val: unknown) => React.ReactNode;
}

interface ResourceProps {
  pageTitle: string;
  resource: string;
  columns: Column[];
  createComponent: ((successCallback: () => void) => React.ReactNode) | null;
  updateComponent: ((
    activeRecord: Record<string, unknown> | null,
    setActiveRecord: (record: Record<string, unknown> | null) => void,
    successCallback: () => void,
  ) => React.ReactNode) | null;
}

const Resource = ({
  pageTitle,
  resource,
  columns,
  createComponent,
  updateComponent,
}: ResourceProps) => {
  const [activeRecord, setActiveRecord] = useState<Record<string, unknown> | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const { data, get, destroy } = useForm<PaginatedResponse<Record<string, unknown>> | null>();

  const ctx = useContext(AppContext);
  const isLoading = ctx?.isLoading ?? false;

  useEffect(() => {
    fetchData();
  }, [currentPage]);

  const fetchData = () => {
    get(`${resource}?page=${currentPage}`);
  };

  const deleteData = (id: number) => {
    destroy(`${resource}/${id}`, { successCallback: fetchData });
  };

  const pageLinks = () => {
    if (!data) return null;
    const lastPage = Math.ceil(data.total / data.limit);
    return Array.from({ length: lastPage }, (_, i) => i + 1).map(i => (
      <button
        key={i}
        onClick={() => setCurrentPage(i)}
        disabled={currentPage === i}
        className={`${currentPage === i ? 'bg-zinc-100' : ''} px-3 py-1 rounded border`}
      >
        {i}
      </button>
    ));
  };

  return (
    <PageContainer
      title={pageTitle}
      buttonComponent={createComponent !== null && createComponent(fetchData)}
    >
      <div className="bg-white px-4 rounded shadow-[0_0_50px_0_rgba(0,0,0,0.05)]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>#</TableHead>
              {columns.map(col => <TableHead key={col.name}>{col.label}</TableHead>)}
              <TableHead>Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && [1, 2, 3, 4, 5].map(i => (
              <TableRow key={i}>
                <TableCell><Skeleton className="h-4 w-full" /></TableCell>
                {columns.map(col => (
                  <TableCell key={col.name}><Skeleton className="h-4 w-full" /></TableCell>
                ))}
                <TableCell><Skeleton className="h-4 w-full" /></TableCell>
              </TableRow>
            ))}
            {!isLoading && (data?.results?.length
              ? data.results.map((record, i) => (
                  <TableRow key={record.id as number}>
                    <TableCell>{data.limit * (currentPage - 1) + i + 1}</TableCell>
                    {columns.map(col => (
                      <TableCell key={col.name}>
                        {col.filter ? col.filter(record[col.name]) : String(record[col.name] ?? '')}
                      </TableCell>
                    ))}
                    <TableCell className="space-x-2">
                      {updateComponent !== null && (
                        <button
                          onClick={() => setActiveRecord(record)}
                          className="p-1 text-xs rounded bg-green-500 text-white"
                        >
                          <Pencil2Icon />
                        </button>
                      )}
                      <ConfirmationDialog
                        title="Are you absolutely sure?"
                        description="This action cannot be undone."
                        actionCallback={() => deleteData(record.id as number)}
                      >
                        <button className="p-1 text-xs rounded bg-red-500 text-white">
                          <TrashIcon />
                        </button>
                      </ConfirmationDialog>
                    </TableCell>
                  </TableRow>
                ))
              : <div className="p-4">No data found</div>
            )}
          </TableBody>
        </Table>
      </div>

      {data?.last_page !== false && (data?.last_page ?? 0) > 1 && (
        <div className="flex items-center justify-end gap-2 mt-6">
          Pages {pageLinks()}
        </div>
      )}

      {updateComponent !== null && updateComponent(activeRecord, setActiveRecord, fetchData)}
    </PageContainer>
  );
};

export default Resource;
