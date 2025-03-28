import { getBaseURL } from "@/lib/utils";
import { useEffect, useState } from "@wordpress/element";

const useFetchBookingTypes = () => {
  const [state, setState] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [bookingTypes, setBookingTypes] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);

      const res = await fetch(
        `${soloBooking?.rest_url}solo-booking/v1/booking_types`
      );

      const data = await res.json()

      setBookingTypes(data?.items);
      setIsLoading(false);
    };

    fetchData()
  }, [state]);

  const invalidateState = () => {
    setState(!state);
  }

  return {
    isLoading,
    bookingTypes,
    invalidateState
  };
};

export default useFetchBookingTypes;
