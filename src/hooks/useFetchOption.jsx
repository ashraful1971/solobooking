import AppContext from "@/context/AppContext";
import { getBaseURL } from "@/lib/utils";
import { useContext, useEffect, useState } from "@wordpress/element";

const useFetchOption = () => {
  const [settings, setSettings] = useState([]);
  const [state, setState] = useState(true);

  const {isLoading, setIsLoading} = useContext(AppContext)

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);

      const res = await fetch(
        `${getBaseURL()}/wp-json/solo-booking/v1/options`,
        {
          headers: {
            "Content-Type": "application/json",
            "X-WP-Nonce": soloBooking.nonce, // Access the nonce
          },
        }
      );

      const settingsArray = await res.json();
      const settingsObj = {};
      settingsArray?.data?.forEach((item) => {
        settingsObj[item.name] = item.value;
      });

      setSettings(settingsObj || {});
      setIsLoading(false);
    };

    fetchData();
  }, [state]);

  const invalidateState = () => {
    setState(!state);
  }

  return {
    isLoading,
    settings,
    invalidateState
  };
};

export default useFetchOption;
