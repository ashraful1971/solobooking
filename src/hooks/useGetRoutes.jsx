import Bookings from "@/pages/Bookings";
import BookingTypes from "@/pages/BookingTypes";
import Dashboard from "@/pages/Dashboard/Dashboard";
import Settings from "@/pages/Settings/Setttings";
import { CalendarIcon, DashboardIcon, GearIcon, ListBulletIcon } from "@radix-ui/react-icons";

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
        settings: {
          name: "Settings",
          icon: <GearIcon />,
          page: <Settings />,
        },
      };
}

export default useGetRoutes