import { toast } from '@/components/ui/use-toast';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

interface FormOptions {
	successCallback?: () => void;
	resetData?: boolean;
	successToast?: boolean;
}

interface UseFormReturn< T > {
	isLoading: boolean;
	data: T;
	errors: Error | null;
	setData: ( data: T | ( ( prev: T ) => T ) ) => void;
	post: ( endpoint: string, options?: FormOptions ) => Promise< unknown >;
}

function useForm< T = Record< string, unknown > >( initialData?: T ): UseFormReturn< T > {
	const [ isLoading, setIsLoading ] = useState( false );
	const [ data, setData ] = useState< T >( ( initialData ?? {} ) as T );
	const [ errors, setErrors ] = useState< Error | null >( null );

	const post = async ( endpoint: string, options: FormOptions = {} ): Promise< unknown > => {
		try {
			setIsLoading( true );
			const res = await fetch( `${ soloBooking.rest_url }solo-booking/v1/${ endpoint }`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'X-SB-Nonce': ( window as any ).soloBooking?.nonce ?? '',
				},
				body: JSON.stringify( data ),
			} );
			const result = await res.json();
			if ( ! res.ok ) {
				throw new Error( result.message );
			}

			options.successCallback?.();
			if ( options.resetData ) {
				setData( ( initialData ?? {} ) as T );
			}

			if ( options.successToast !== false ) {
				toast( {
					title: __( 'Success!', 'solo-booking' ),
					description: result?.message ?? __( 'Action was successful!', 'solo-booking' ),
				} );
			}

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

	return { isLoading, data, errors, setData, post };
}

export default useForm;
