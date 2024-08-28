import BookingTypes from "@/pages/BookingTypes/BookingTypes";
import Dashboard from "@/pages/Dashboard/Dashboard";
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
          page: <BookingTypes />,
        },
        settings: {
          name: "Settings",
          icon: <GearIcon />,
          page: <BookingTypes />,
        },
      };
}

export default useGetRoutes