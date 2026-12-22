import { useEffect, useId, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import Icon, { type IconName } from '@/components/atoms/Icon';
import Dialog from '@/components/organisms/Dialog';

const COPIED_MS = 1800;

interface CopyFieldProps {
	value: string;
	label: string;
	copyLabel?: string;
	onCopied?: () => void;
	/** Select the text on mount (the copy failed elsewhere; the owner copies by hand). */
	selectOnMount?: boolean;
	/** `band`: input + Copy button. `row`: a contact row that copies on activation (label = "Copy email"). */
	variant?: 'band' | 'row';
	/** Leading icon of the `row` variant. */
	icon?: IconName;
}

// Reference: design-concepts/coast-v8/clients.css (#contact button) and clients.js (copyContact).
const CopyRow = ( {
	value,
	label,
	icon,
	onCopied,
}: Pick< CopyFieldProps, 'value' | 'label' | 'icon' | 'onCopied' > ) => {
	const reset = useRef( 0 );
	const input = useRef< HTMLInputElement >( null );
	const button = useRef< HTMLButtonElement >( null );
	const [ copied, setCopied ] = useState( false );
	const [ manual, setManual ] = useState( false );
	const fieldId = useId();

	useEffect( () => () => window.clearTimeout( reset.current ), [] );

	const copy = async () => {
		try {
			await navigator.clipboard.writeText( value );
			setCopied( true );
			window.clearTimeout( reset.current );
			reset.current = window.setTimeout( () => setCopied( false ), COPIED_MS );
			onCopied?.();
		} catch {
			setManual( true );
		}
	};

	return (
		<>
			<button
				ref={ button }
				type="button"
				onClick={ copy }
				aria-label={ `${ label }, ${ value }` }
				title={ label }
				data-copied={ copied || undefined }
				className="group grid min-h-[35px] w-full cursor-pointer grid-cols-[17px_1fr_17px] items-center gap-[10px] py-[5px] text-start text-body font-[460] text-contact hover:text-contact-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-copied:text-contact-hover"
			>
				{ icon ? <Icon name={ icon } size={ 17 } className="text-contact-icon" /> : <span /> }
				<span className="[overflow-wrap:anywhere]">{ value }</span>
				<Icon
					name={ copied ? 'check' : 'copy' }
					size={ 14 }
					className="justify-self-end text-contact-copy group-hover:text-accent"
				/>
			</button>
			<Dialog
				open={ manual }
				onOpenChange={ setManual }
				title={ label }
				onOpenAutoFocus={ event => {
					event.preventDefault();
					input.current?.focus();
					input.current?.select();
				} }
				onCloseAutoFocus={ event => {
					event.preventDefault();
					button.current?.focus();
				} }
			>
				<div className="grid gap-[7px]">
					<label htmlFor={ fieldId } className="text-ui font-[560]">
						{ __( 'Select and copy', 'solo-booking' ) }
					</label>
					<input
						id={ fieldId }
						ref={ input }
						readOnly
						value={ value }
						onFocus={ event => event.target.select() }
						className="h-[39px] rounded-field border border-line-search bg-surface px-3 text-body font-[450] text-ink focus:border-field-focus focus:shadow-focus-ring focus:outline-none"
					/>
				</div>
			</Dialog>
		</>
	);
};

// Reference: design-concepts/coast-v8/admin.css (.copy-band).
const CopyField = ( {
	value,
	label,
	copyLabel = __( 'Copy', 'solo-booking' ),
	onCopied,
	selectOnMount,
	variant = 'band',
	icon,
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

	if ( variant === 'row' ) {
		return <CopyRow value={ value } label={ label } icon={ icon } onCopied={ onCopied } />;
	}

	const copy = async () => {
		try {
			await navigator.clipboard.writeText( value );
			setState( 'copied' );
			window.clearTimeout( reset.current );
			reset.current = window.setTimeout( () => setState( 'idle' ), COPIED_MS );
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
