import { useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';

interface CopyFieldProps {
	value: string;
	label: string;
	copyLabel?: string;
	onCopied?: () => void;
}

// Reference: design-concepts/coast-v8/admin.css (.copy-band).
const CopyField = ( {
	value,
	label,
	copyLabel = __( 'Copy', 'solo-booking' ),
	onCopied,
}: CopyFieldProps ) => {
	const input = useRef< HTMLInputElement >( null );
	const [ state, setState ] = useState< 'idle' | 'copied' | 'failed' >( 'idle' );

	const copy = async () => {
		try {
			await navigator.clipboard.writeText( value );
			setState( 'copied' );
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
					{ __( 'Press Ctrl+C or ⌘C to copy the selected link.', 'solo-booking' ) }
				</p>
			) }
		</div>
	);
};

export default CopyField;
