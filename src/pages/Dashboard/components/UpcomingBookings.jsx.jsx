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
    <Card className="sb-grow sb-shadow-[0_0_50px_0_rgba(0,0,0,0.05)]">
      <CardHeader>
        <CardTitle className="sb-text-lg sb-font-bold">
          Upcoming Bookings
        </CardTitle>
        <CardDescription>These are the upcoming appointments</CardDescription>
      </CardHeader>
      <CardContent className="sb-space-y-4">
        {bookings?.length > 0 &&
          bookings?.map((booking) => (
            <div className="sb-flex sb-items-center sb-p-4 sb-bg-gray-50 sb-rounded-lg sb-border sb-border-gray-200 sb-mb-2">
              {/* Booking Info */}
              <div className="sb-flex sb-items-center sb-flex-1 sb-min-w-0">
                {/* Avatar/Initial */}
                <div className="sb-flex sb-items-center sb-justify-center sb-w-10 sb-h-10 sb-rounded-full sb-bg-indigo-100 sb-text-indigo-600 sb-font-semibold sb-mr-3 sb-flex-shrink-0">
                  {booking?.name?.charAt(0)}
                </div>

                {/* Main Content */}
                <div className="sb-flex sb-flex-col sb-min-w-0 sb-mr-4">
                  <div className="sb-flex sb-items-center">
                    <h3 className="sb-text-sm sb-font-medium sb-text-gray-900 sb-truncate">
                      {booking.name}
                    </h3>
                    {booking?.isNew && (
                      <span className="sb-ml-2 sb-px-2 sb-py-0.5 sb-text-xs sb-rounded-full sb-bg-green-100 sb-text-green-800">
                        New
                      </span>
                    )}
                  </div>
                  <p className="sb-text-xs sb-text-gray-500 sb-truncate">
                    {booking.service} • {convertTo12HourFormat(booking.start_time)} - {convertTo12HourFormat(booking.end_time)}
                  </p>
                </div>
              </div>

              {/* Time/Date */}
              <div className="sb-flex sb-flex-col sb-items-end sb-ml-4 sb-flex-shrink-0">
                <span className="sb-text-sm sb-font-semibold sb-text-gray-900">
                  {convertTo12HourFormat(booking.start_time)}
                </span>
                <span className="sb-text-xs sb-text-gray-500">
                  {booking.date}
                </span>
              </div>

              {/* Status Indicator */}
              <div
                className={`sb-ml-4 sb-w-2 sb-h-2 sb-rounded-full sb-flex-shrink-0 ${
                  booking.status === "approved"
                    ? "sb-bg-green-500"
                    : booking.status === "pending"
                    ? "sb-bg-yellow-500"
                    : "sb-bg-red-500"
                }`}
              ></div>
            </div>
          ))}
      </CardContent>
    </Card>
  );
};

export default UpcomingBooking;
