import { toast } from "@/components/ui/use-toast";
import { getBaseURL } from "@/lib/utils";
import { useState } from "@wordpress/element";

const useForm = (initialData) => {
  const [isLoading, setIsLoading] = useState();
  const [data, setData] = useState(initialData || {});
  const [errors, setErrors] = useState({});
  

  const get = async (endpoint, options = {}) => {
    try {
      setIsLoading(true);

      const res = await fetch(
        `${soloBooking?.rest_url}solo-booking/v1/${endpoint}`
      );

      const data = await res.json();

      setData(data);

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
      
      if (options?.resetData) {
        setData({});
      }

      setIsLoading(false);

      if(options?.successToast !== false) {
        toast({
          title: "Success!",
          description: result?.message || "Action was successfull!",
          variant: "success",
        });
      }

      return result;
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

      return result;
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

      return result;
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
    destroy
  };
};

export default useForm;
