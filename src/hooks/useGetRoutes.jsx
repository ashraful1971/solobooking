import Payments from "@/pages/Payments/Index";
import Bookings from "@/pages/Bookings/Index";
import BookingTypes from "@/pages/BookingTypes/Index";
import Dashboard from "@/pages/Dashboard/Dashboard";
import Settings from "@/pages/Settings/Setttings";
import { CalendarIcon, DashboardIcon, GearIcon, ListBulletIcon } from "@radix-ui/react-icons";
import { MdOutlinePayment } from "react-icons/md";

const useGetRoutes = () => {
    return {
        dashboard: {
          name: "Dashboard",
          icon: <DashboardIcon />,
          page: <Dashboard />,
        },
        booking_types: {
          name: "Booking Types",
          icon: <ListBulletIcon />,
          page: <BookingTypes />,
        },
        bookings: {
          name: "Bookings",
          icon: <CalendarIcon />,
          page: <Bookings />,
        },
        payments: {
          name: "Payments",
          icon: <MdOutlinePayment />,
          page: <Payments />,
        },
        settings: {
          name: "Settings",
          icon: <GearIcon />,
          page: <Settings />,
        },
      };
}

export default useGetRoutes