import { toast } from "@/components/ui/use-toast";
import AppContext from "@/context/AppContext";
import { getBaseURL } from "@/lib/utils";
import { useContext, useEffect, useState } from "@wordpress/element";

const useForm = (initialData) => {
  const [data, setData] = useState(initialData || {});
  const [errors, setErrors] = useState({});

  const { isLoading, setIsLoading } = useContext(AppContext);

  const get = async (endpoint, options = {}) => {
    try {
      setIsLoading(true);

      const res = await fetch(
        `${soloBooking?.rest_url}solo-booking/v1/${endpoint}`,
        {
          headers: {
            "Content-Type": "application/json",
            "X-WP-Nonce": soloBooking.nonce, // Access the nonce
          },
        }
      );

      const data = await res.json();

      setData(data?.data);

      if (options?.successCallback) {
        options?.successCallback();
      }
    } catch (error) {
      setErrors(error);
    }

    setIsLoading(false);
  };

  const post = async (endpoint, options = {}) => {
    try {
      setIsLoading(true);
      const res = await fetch(
        `${soloBooking?.rest_url}solo-booking/v1/${endpoint}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-WP-Nonce": soloBooking.nonce, // Access the nonce
          },
          body: JSON.stringify(data),
        }
      );
      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.message);
      }

      if (options?.successCallback) {
        options?.successCallback();
      }

      setIsLoading(false);

      toast({
        title: "Success!",
        description: result?.message || "Action was successfull!",
      });
    } catch (error) {
      setErrors(error);

      toast({
        variant: "destructive",
        title: "Uh oh! Something went wrong.",
        description: error?.message || "There was a problem with your request.",
      });

      setIsLoading(false);
    }
  };

  const put = async (endpoint, options = {}) => {
    try {
      setIsLoading(true);
      const res = await fetch(
        `${soloBooking?.rest_url}solo-booking/v1/${endpoint}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "X-WP-Nonce": soloBooking.nonce, // Access the nonce
          },
          body: JSON.stringify(data),
        }
      );
      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.message);
      }

      if (options?.successCallback) {
        options?.successCallback();
      }

      setIsLoading(false);

      toast({
        title: "Success!",
        description: result?.message || "Action was successfull!",
      });
    } catch (error) {
      setErrors(error);

      toast({
        variant: "destructive",
        title: "Uh oh! Something went wrong.",
        description: error?.message || "There was a problem with your request.",
      });

      setIsLoading(false);
    }
  };

  const destroy = async (endpoint, options = {}) => {
    try {
      setIsLoading(true);
      const res = await fetch(
        `${soloBooking?.rest_url}solo-booking/v1/${endpoint}`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            "X-WP-Nonce": soloBooking.nonce, // Access the nonce
          },
        }
      );
      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.message);
      }

      if (options?.successCallback) {
        options?.successCallback();
      }

      setIsLoading(false);

      toast({
        title: "Success!",
        description: result?.message || "Action was successfull!",
      });
    } catch (error) {
      setErrors(error);

      toast({
        variant: "destructive",
        title: "Uh oh! Something went wrong.",
        description: error?.message || "There was a problem with your request.",
      });

      setIsLoading(false);
    }
  };

  return {
    isLoading,
    data,
    errors,
    setData,
    get,
    post,
    put,
    destroy,
  };
};

export default useForm;
