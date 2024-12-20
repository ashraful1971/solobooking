import AppContext from "@/context/AppContext";
import { getBaseURL } from "@/lib/utils";
import { useContext, useEffect, useState } from "@wordpress/element";

const useFetchBookingTypes = () => {
  const [bookingTypes, setBookingTypes] = useState([]);

  const {isLoading, setIsLoading} = useContext(AppContext)

  useEffect(() => {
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
