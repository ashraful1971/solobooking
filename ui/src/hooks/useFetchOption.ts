import { useAppContext } from '@/context/AppContext';
import { useEffect, useState } from '@wordpress/element';

type Settings = Record<string, string>;

interface UseFetchOptionReturn {
  isLoading: boolean;
  settings: Settings;
  invalidateState: () => void;
}

const useFetchOption = (): UseFetchOptionReturn => {
  const [tick, setTick] = useState(0);
  const [settings, setSettings] = useState<Settings>({});
  const { isLoading, setIsLoading } = useAppContext();

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const res = await fetch(`${soloBooking.rest_url}solo-booking/v1/options`, {
          headers: {
            'Content-Type': 'application/json',
            'X-WP-Nonce': soloBooking.nonce,
          },
        });
        const json = await res.json();
        const obj: Settings = {};
        (json?.data ?? []).forEach((item: { name: string; value: string }) => {
          obj[item.name] = item.value;
        });
        setSettings(obj);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [tick]);

  return { isLoading, settings, invalidateState: () => setTick(t => t + 1) };
};

export default useFetchOption;
