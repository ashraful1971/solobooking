import { getBaseURL } from "@/lib/utils";
import { useEffect, useState } from "@wordpress/element";

const useFetchBookingTypes = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [bookingTypes, setBookingTypes] = useState([]);

  useState(() => {
    const fetchData = async () => {
      setIsLoading(true);

      const res = await fetch(
        `${getBaseURL()}/wp-json/solo-booking/v1/booking_types`
      );

      const data = await res.json()

      setBookingTypes(data?.items);
      setIsLoading(false);
    };

    fetchData()
  }, []);

  return {
    isLoading,
    bookingTypes,
  };
};

export default useFetchBookingTypes;
