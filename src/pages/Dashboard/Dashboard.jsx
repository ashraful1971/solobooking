import PageContainer from "@/components/PageContainer";
import DashCard from "@/pages/Dashboard/components/DashCard";
import { useEffect } from "@wordpress/element";
import DashChart from "./components/DashChart";
import UpcomingBooking from "./components/UpcomingBookings.jsx";

const Dashboard = () => {
  return (
    <PageContainer title={"Dashboard"}>
      <div className="sb-space-y-6">
        <div className="sb-grid sb-grid-cols-4 sb-gap-5">
          <DashCard title={"Total Bookings"} number={46} />
          <DashCard title={"Approved Bookings"} number={13} />
          <DashCard title={"Pending Bookings"} number={23} />
          <DashCard title={"Estimated Revenue"} number={"$340"} />
        </div>

        <div className="sb-flex sb-gap-5">
          <DashChart />
          <UpcomingBooking />
        </div>
      </div>
    </PageContainer>
  );
};

export default Dashboard;
