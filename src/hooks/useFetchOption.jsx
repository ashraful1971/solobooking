import AppContext from "@/context/AppContext";
import { getBaseURL } from "@/lib/utils";
import { useContext, useEffect, useState } from "@wordpress/element";

const useFetchOption = () => {
  const [settings, setSettings] = useState([]);

  const {isLoading, setIsLoading} = useContext(AppContext)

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
