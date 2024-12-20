import { formattedDate } from "@/lib/utils";
import Resource from "@/components/Resource";

const Payments = () => {
  const columns = [
    {
      name: "transaction_id",
      label: "Transaction ID",
    },
    {
      name: "method",
      label: "Payment Method",
      filter: (val) => <>{val}</>,
    },
    {
      name: "amount",
      label: "Amount",
      filter: (val) => <>${val}</>,
    },
    {
      name: "status",
      label: "Status",
      filter: (val) => <>{val}</>,
    },
    {
      name: "created_at",
      label: "Date",
      filter: (val) => formattedDate(val),
    },
  ];

  return (
    <Resource
        pageTitle={'Payments'}
        resource={'payments'}
        columns={columns}
        createComponent={null}
        updateComponent={null}
      />
  );
};

export default Payments;
