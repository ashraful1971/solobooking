import { Button } from "@/components/ui/button"
import {
    Table,
    TableBody,
    TableCaption,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { CalendarIcon, DashboardIcon, GearIcon, ListBulletIcon, PlusIcon, TextAlignMiddleIcon } from "@radix-ui/react-icons";

const Dashboard = () => {
    return (
        <div className="sb-ml-0 sb-m-5">
            <div className="sb-mb-3">
                <button className="sb-inline-flex sb-rounded-full sb-items-center sb-justify-between sb-space-x-2 sb-px-4 sb-py-2 sb-bg-transparent hover:sb-bg-white/50 sb-transition-all"><DashboardIcon /> <span>Dashboard</span></button>
                <button className="sb-inline-flex sb-rounded-full sb-items-center sb-justify-between sb-space-x-2 sb-px-4 sb-py-2 sb-bg-white hover:sb-bg-white/50 sb-transition-all"><ListBulletIcon /> <span>Booking Types</span></button>
                <button className="sb-inline-flex sb-rounded-full sb-items-center sb-justify-between sb-space-x-2 sb-px-4 sb-py-2 sb-bg-transparent hover:sb-bg-white/50 sb-transition-all"><CalendarIcon /> <span>Bookings</span></button>
                <button className="sb-inline-flex sb-rounded-full sb-items-center sb-justify-between sb-space-x-2 sb-px-4 sb-py-2 sb-bg-transparent hover:sb-bg-white/50 sb-transition-all"><GearIcon /> <span>Settings</span></button>
            </div>
            <div className="sb-bg-white sb-rounded sb-p-8">
                <div className="sb-flex sb-justify-between sb-items-center sb-pb-6">
                    <h1 className="sb-text-2xl sb-font-bold">Appointments</h1>
                    <Button><PlusIcon className="sb-mr-2" /> Add New</Button>
                </div>

                <Table>
                    {/* <TableCaption>A list of your recent invoices.</TableCaption> */}
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-[100px]">Invoice</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Method</TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        <TableRow>
                            <TableCell className="font-medium">INV001</TableCell>
                            <TableCell>Paid</TableCell>
                            <TableCell>Credit Card</TableCell>
                            <TableCell className="text-right">$250.00</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell className="font-medium">INV001</TableCell>
                            <TableCell>Paid</TableCell>
                            <TableCell>Credit Card</TableCell>
                            <TableCell className="text-right">$250.00</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell className="font-medium">INV001</TableCell>
                            <TableCell>Paid</TableCell>
                            <TableCell>Credit Card</TableCell>
                            <TableCell className="text-right">$250.00</TableCell>
                        </TableRow>
                    </TableBody>
                </Table>

            </div>
        </div>
    );
};

export default Dashboard
