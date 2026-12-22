import { useEffect, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import Icon from '@/components/atoms/Icon';

// Reference: design-concepts/coast-v8/payments.js (showPayment, data-do="copy").
const ReferenceCopy = ( { value }: { value: string } ) => {
	const [ state, setState ] = useState< 'idle' | 'copied' | 'failed' >( 'idle' );
	const timer = useRef( 0 );
	const field = useRef< HTMLInputElement >( null );
	const label = __( 'Copy payment reference', 'solo-booking' );

	useEffect( () => () => window.clearTimeout( timer.current ), [] );
	useEffect( () => {
		if ( state === 'failed' ) {
			field.current?.focus();
			field.current?.select();
		}
	}, [ state ] );

	if ( state === 'failed' ) {
		return (
			<input
				ref={ field }
				readOnly
				value={ value }
				aria-label={ label }
				className="w-[145px] min-w-0 rounded-field border border-line-field px-2 py-1 font-mono text-[13px]"
			/>
		);
	}
	return (
		<>
			<button
				type="button"
				data-copy-reference
				className="inline-flex min-h-8 cursor-pointer items-center gap-[6px] rounded-item px-[5px] font-mono text-[13px] font-[550] text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus max-wp:min-h-10"
				onClick={ async () => {
					try {
						await navigator.clipboard.writeText( value );
						setState( 'copied' );
						window.clearTimeout( timer.current );
						timer.current = window.setTimeout( () => setState( 'idle' ), 1600 );
					} catch {
						setState( 'failed' );
					}
				} }
			>
				{ state === 'copied' ? (
					__( 'Copied', 'solo-booking' )
				) : (
					<>
						<span className="sr-only">{ __( 'Copy', 'solo-booking' ) } </span>
						{ value }
					</>
				) }
				<Icon name={ state === 'copied' ? 'check' : 'copy' } size={ 15 } />
			</button>
			<span className="sr-only" role="status">
				{ state === 'copied' ? __( 'Payment reference copied', 'solo-booking' ) : '' }
			</span>
		</>
	);
};

export default ReferenceCopy;
