import { toast } from '@/components/ui/use-toast';
import { useAppContext } from '@/context/AppContext';
import { useState } from '@wordpress/element';

interface FormOptions {
  successCallback?: () => void;
}

interface UseFormReturn<T> {
  isLoading: boolean;
  data: T;
  errors: Error | null;
  setData: (data: T | ((prev: T) => T)) => void;
  get: (endpoint: string, options?: FormOptions) => Promise<void>;
  post: (endpoint: string, options?: FormOptions) => Promise<unknown>;
  put: (endpoint: string, options?: FormOptions) => Promise<unknown>;
  destroy: (endpoint: string, options?: FormOptions) => Promise<unknown>;
}

const API_BASE = () => `${soloBooking.rest_url}solo-booking/v1/`;

const authHeaders = (): HeadersInit => ({
  'Content-Type': 'application/json',
  'X-WP-Nonce': soloBooking.nonce,
});

function useForm<T = Record<string, unknown>>(initialData?: T): UseFormReturn<T> {
  const [data, setData] = useState<T>((initialData ?? {}) as T);
  const [errors, setErrors] = useState<Error | null>(null);
  const { isLoading, setIsLoading } = useAppContext();

  const get = async (endpoint: string, options: FormOptions = {}): Promise<void> => {
    try {
      setIsLoading(true);
      const res = await fetch(API_BASE() + endpoint, { headers: authHeaders() });
      const json = await res.json();
      setData(json?.data);
      options.successCallback?.();
    } catch (error) {
      setErrors(error instanceof Error ? error : new Error(String(error)));
    } finally {
      setIsLoading(false);
    }
  };

  const post = async (endpoint: string, options: FormOptions = {}): Promise<unknown> => {
    try {
      setIsLoading(true);
      const res = await fetch(API_BASE() + endpoint, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.message);
      options.successCallback?.();
      toast({ title: 'Success!', description: result?.message ?? 'Action was successful!' });
      return result;
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      setErrors(err);
      toast({ variant: 'destructive', title: 'Something went wrong.', description: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  const put = async (endpoint: string, options: FormOptions = {}): Promise<unknown> => {
    try {
      setIsLoading(true);
      const res = await fetch(API_BASE() + endpoint, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.message);
      options.successCallback?.();
      toast({ title: 'Success!', description: result?.message ?? 'Action was successful!' });
      return result;
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      setErrors(err);
      toast({ variant: 'destructive', title: 'Something went wrong.', description: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  const destroy = async (endpoint: string, options: FormOptions = {}): Promise<unknown> => {
    try {
      setIsLoading(true);
      const res = await fetch(API_BASE() + endpoint, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.message);
      options.successCallback?.();
      toast({ title: 'Success!', description: result?.message ?? 'Action was successful!' });
      return result;
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      setErrors(err);
      toast({ variant: 'destructive', title: 'Something went wrong.', description: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  return { isLoading, data, errors, setData, get, post, put, destroy };
}

export default useForm;
