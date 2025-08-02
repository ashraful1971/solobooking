import PageContainer from "@/components/PageContainer";
import DashCard from "@/pages/Dashboard/components/DashCard";
import { useEffect } from "@wordpress/element";
import DashChart from "./components/DashChart";
import UpcomingBooking from "./components/UpcomingBookings.jsx";
import useForm from "@/hooks/useForm";
import { LuCalendarCheck, LuCalendarPlus, LuDollarSign } from "react-icons/lu";
import { ImCalendar } from "react-icons/im";

const Dashboard = () => {
  const { data, get, isLoading } = useForm();

  useEffect(() => {
    get('dashboard');
  }, []);

  return (
    <PageContainer title={"Dashboard"}>
      <div className="sb-space-y-6">
        <div className="sb-grid sb-grid-cols-4 sb-gap-5">
          <DashCard title={"Total Bookings"} description={'Total number of bookings'} icon={<ImCalendar />} number={isLoading ? '...' : data?.total_bookings} />
          <DashCard title={"Approved Bookings"} description={'Total number of approved bookings'} icon={<LuCalendarCheck />} number={isLoading ? '...' : data?.approved_bookings} />
          <DashCard title={"Pending Bookings"} description={'Total number of pending bookings'} icon={<LuCalendarPlus />} number={isLoading ? '...' : data?.pending_bookings} />
          <DashCard title={"Estimated Revenue"} description={'Total estimated revenue'} icon={<LuDollarSign />} number={isLoading ? '...' : '$'+data?.total_revenue} />
        </div>

        <div className="sb-flex sb-gap-5">
          {/* <DashChart /> */}
          <UpcomingBooking bookings={data?.upcoming_bookings} />
        </div>
      </div>
    </PageContainer>
  );
};

export default Dashboard;
