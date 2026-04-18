import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { convertTo12HourFormat } from "@/lib/utils";

const UpcomingBooking = ({ bookings }) => {
  return (
    <Card className="grow shadow-[0_0_50px_0_rgba(0,0,0,0.05)]">
      <CardHeader>
        <CardTitle className="text-lg font-bold">
          Upcoming Bookings
        </CardTitle>
        <CardDescription>These are the upcoming appointments</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {bookings?.length > 0 &&
          bookings?.map((booking) => (
            <div className="flex items-center p-4 bg-gray-50 rounded-lg border border-gray-200 mb-2">
              {/* Booking Info */}
              <div className="flex items-center flex-1 min-w-0">
                {/* Avatar/Initial */}
                <div className="flex items-center justify-center w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 font-semibold mr-3 flex-shrink-0">
                  {booking?.name?.charAt(0)}
                </div>

                {/* Main Content */}
                <div className="flex flex-col min-w-0 mr-4">
                  <div className="flex items-center">
                    <h3 className="text-sm font-medium text-gray-900 truncate">
                      {booking.name}
                    </h3>
                    {booking?.isNew && (
                      <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-green-100 text-green-800">
                        New
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 truncate">
                    {booking.service} • {convertTo12HourFormat(booking.start_time)} - {convertTo12HourFormat(booking.end_time)}
                  </p>
                </div>
              </div>

              {/* Time/Date */}
              <div className="flex flex-col items-end ml-4 flex-shrink-0">
                <span className="text-sm font-semibold text-gray-900">
                  {convertTo12HourFormat(booking.start_time)}
                </span>
                <span className="text-xs text-gray-500">
                  {booking.date}
                </span>
              </div>

              {/* Status Indicator */}
              <div
                className={`ml-4 w-2 h-2 rounded-full flex-shrink-0 ${
                  booking.status === "approved"
                    ? "bg-green-500"
                    : booking.status === "pending"
                    ? "bg-yellow-500"
                    : "bg-red-500"
                }`}
              ></div>
            </div>
          ))}
      </CardContent>
    </Card>
  );
};

export default UpcomingBooking;
