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
        `${getBaseURL()}/wp-json/solo-booking/v1/booking_types`,
        {
          headers: {
            "Content-Type": "application/json",
            "X-WP-Nonce": soloBooking.nonce, // Access the nonce
          },
        }
      );

      const data = await res.json()

      setBookingTypes(data?.data?.results);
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
