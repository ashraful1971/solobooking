import { toast } from '@/components/ui/use-toast';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { api } from '@/lib/api';

interface FormOptions {
	successCallback?: () => void;
}

interface ApiResult {
	message?: string;
	data?: unknown;
}

interface UseFormReturn< T > {
	isLoading: boolean;
	data: T;
	errors: Error | null;
	setData: ( data: T | ( ( prev: T ) => T ) ) => void;
	get: ( endpoint: string, options?: FormOptions ) => Promise< void >;
	post: ( endpoint: string, options?: FormOptions ) => Promise< unknown >;
	put: ( endpoint: string, options?: FormOptions ) => Promise< unknown >;
	patch: ( endpoint: string, options?: FormOptions ) => Promise< unknown >;
	destroy: ( endpoint: string, options?: FormOptions ) => Promise< unknown >;
}

function useForm< T = Record< string, unknown > >( initialData?: T ): UseFormReturn< T > {
	const [ data, setData ] = useState< T >( ( initialData ?? {} ) as T );
	const [ errors, setErrors ] = useState< Error | null >( null );
	const [ isLoading, setIsLoading ] = useState( false );

	const get = async ( endpoint: string, options: FormOptions = {} ): Promise< void > => {
		try {
			setIsLoading( true );
			const result = await api.get< ApiResult >( endpoint );
			setData( result?.data as T );
			options.successCallback?.();
		} catch ( error ) {
			setErrors( error instanceof Error ? error : new Error( String( error ) ) );
		} finally {
			setIsLoading( false );
		}
	};

	const mutate = async (
		run: () => Promise< ApiResult >,
		options: FormOptions,
	): Promise< unknown > => {
		try {
			setIsLoading( true );
			const result = await run();
			options.successCallback?.();
			toast( {
				title: __( 'Success!', 'solo-booking' ),
				description: result?.message ?? __( 'Action was successful!', 'solo-booking' ),
			} );
			return result;
		} catch ( error ) {
			const err = error instanceof Error ? error : new Error( String( error ) );
			setErrors( err );
			toast( {
				variant: 'destructive',
				title: __( 'Something went wrong.', 'solo-booking' ),
				description: err.message,
			} );
		} finally {
			setIsLoading( false );
		}
	};

	const post = ( endpoint: string, options: FormOptions = {} ): Promise< unknown > =>
		mutate( () => api.post< ApiResult >( endpoint, data ), options );

	const put = ( endpoint: string, options: FormOptions = {} ): Promise< unknown > =>
		mutate( () => api.put< ApiResult >( endpoint, data ), options );

	const patch = ( endpoint: string, options: FormOptions = {} ): Promise< unknown > =>
		mutate( () => api.patch< ApiResult >( endpoint ), options );

	const destroy = ( endpoint: string, options: FormOptions = {} ): Promise< unknown > =>
		mutate( () => api.delete< ApiResult >( endpoint ), options );

	return { isLoading, data, errors, setData, get, post, put, patch, destroy };
}

export default useForm;
