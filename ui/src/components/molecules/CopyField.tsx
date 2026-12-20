import { useEffect, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';

interface CopyFieldProps {
	value: string;
	label: string;
	copyLabel?: string;
	onCopied?: () => void;
	/** Select the text on mount (the copy failed elsewhere; the owner copies by hand). */
	selectOnMount?: boolean;
}

// Reference: design-concepts/coast-v8/admin.css (.copy-band).
const CopyField = ( {
	value,
	label,
	copyLabel = __( 'Copy', 'solo-booking' ),
	onCopied,
	selectOnMount,
}: CopyFieldProps ) => {
	const input = useRef< HTMLInputElement >( null );
	const reset = useRef( 0 );
	const [ state, setState ] = useState< 'idle' | 'copied' | 'failed' >( 'idle' );

	useEffect( () => {
		if ( selectOnMount ) {
			input.current?.focus();
			input.current?.select();
			setState( 'failed' );
		}
	}, [ selectOnMount ] );

	useEffect( () => () => window.clearTimeout( reset.current ), [] );

	const copy = async () => {
		try {
			await navigator.clipboard.writeText( value );
			setState( 'copied' );
			window.clearTimeout( reset.current );
			reset.current = window.setTimeout( () => setState( 'idle' ), 1800 );
			onCopied?.();
		} catch {
			input.current?.select();
			setState( 'failed' );
		}
	};

	return (
		<div>
			<div className="flex items-center gap-1 rounded-control border border-line-copy bg-surface-sunken p-1">
				<input
					ref={ input }
					readOnly
					value={ value }
					aria-label={ label }
					onFocus={ event => event.target.select() }
					className="min-w-0 flex-1 bg-transparent px-2 text-ui font-[460] text-code focus:outline-none"
				/>
				<Button
					size="sm"
					icon={ state === 'copied' ? 'check' : 'copy' }
					onClick={ copy }
					className="h-8 rounded-item px-[11px]"
				>
					{ state === 'copied' ? __( 'Copied', 'solo-booking' ) : copyLabel }
				</Button>
			</div>
			{ state === 'failed' && (
				<p role="status" className="mt-1 text-meta text-muted">
					{ __( 'Text selected. Use your device’s Copy command.', 'solo-booking' ) }
				</p>
			) }
		</div>
	);
};

export default CopyField;
