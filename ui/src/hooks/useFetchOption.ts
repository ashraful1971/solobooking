import { useEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { api } from '@/lib/api';

type Settings = Record< string, string >;

interface UseFetchOptionReturn {
	isLoading: boolean;
	error: string | null;
	settings: Settings;
	hasStripeSecret: boolean;
	invalidateState: () => void;
}

const useFetchOption = (): UseFetchOptionReturn => {
	const [ tick, setTick ] = useState( 0 );
	const [ settings, setSettings ] = useState< Settings >( {} );
	const [ hasStripeSecret, setHasStripeSecret ] = useState( false );
	const [ error, setError ] = useState< string | null >( null );
	const [ isLoading, setIsLoading ] = useState( true );

	useEffect( () => {
		const fetchData = async () => {
			setIsLoading( true );
			setError( null );
			try {
				const result = await api.get< {
					data: { name: string; value: string }[];
					has_stripe_secret?: boolean;
				} >( 'options' );
				const obj: Settings = {};
				( result?.data ?? [] ).forEach( item => {
					obj[ item.name ] = item.value;
				} );
				setSettings( obj );
				setHasStripeSecret( Boolean( result?.has_stripe_secret ) );
			} catch ( e ) {
				setError(
					e instanceof Error ? e.message : __( 'Could not load settings.', 'solo-booking' ),
				);
			} finally {
				setIsLoading( false );
			}
		};

		fetchData();
	}, [ tick ] );

	return {
		isLoading,
		error,
		settings,
		hasStripeSecret,
		invalidateState: () => setTick( t => t + 1 ),
	};
};

export default useFetchOption;
