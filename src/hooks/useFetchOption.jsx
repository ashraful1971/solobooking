import { getBaseURL } from "@/lib/utils";
import { useEffect, useState } from "@wordpress/element";

const useFetchOption = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [settings, setSettings] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);

      const res = await fetch(
        `${getBaseURL()}/wp-json/solo-booking/v1/options`
      );

      const settingsArray = await res.json();
      const settingsObj = {};
      settingsArray?.forEach((item) => {
        settingsObj[item.key] = item.value;
      });

      setSettings(settingsObj || {});
      setIsLoading(false);
    };

    fetchData();
  }, []);

  return {
    isLoading,
    settings,
  };
};

export default useFetchOption;
