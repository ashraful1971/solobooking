import { type BookingType } from '@/types/api';
import { useEffect, useState } from '@wordpress/element';

interface UseFetchBookingTypesReturn {
  isLoading: boolean;
  bookingTypes: BookingType[];
  invalidateState: () => void;
}

const useFetchBookingTypes = (): UseFetchBookingTypesReturn => {
  const [tick, setTick] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [bookingTypes, setBookingTypes] = useState<BookingType[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const res = await fetch(`${soloBooking.rest_url}solo-booking/v1/all_booking_types`);
        const json = await res.json();
        setBookingTypes(json?.data ?? []);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [tick]);

  return { isLoading, bookingTypes, invalidateState: () => setTick(t => t + 1) };
};

export default useFetchBookingTypes;
