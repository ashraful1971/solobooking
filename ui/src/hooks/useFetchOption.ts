import { useAppContext } from '@/context/AppContext';
import { useEffect, useState } from '@wordpress/element';
import { api } from '@/lib/api';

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
        const result = await api.get<{ data: { name: string; value: string }[] }>('options');
        const obj: Settings = {};
        (result?.data ?? []).forEach(item => {
          obj[item.name] = item.value;
        });
        setSettings(obj);
      } catch {
        setSettings({});
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [tick]);

  return { isLoading, settings, invalidateState: () => setTick(t => t + 1) };
};

export default useFetchOption;
