import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const UpcomingBooking = ({ title, number }) => {
  return (
    <Card className="sb-grow">
      <CardHeader>
        <CardTitle className="sb-text-lg sb-font-bold">Upcoming Bookings</CardTitle>
        <CardDescription>These are the upcoming appointments</CardDescription>
      </CardHeader>
      <CardContent>
        <p>Card Content</p>
      </CardContent>
    </Card>
  );
};

export default UpcomingBooking;
