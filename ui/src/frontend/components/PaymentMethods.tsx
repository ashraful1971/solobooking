import { useRef } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import type { KeyboardEvent } from 'react';
import { LuBanknote, LuCreditCard } from 'react-icons/lu';
import type { PaymentChoice } from '../types';
import { FieldError, labelClass } from './fields';

interface Props {
	methods: PaymentChoice[];
	value: PaymentChoice | '';
	error?: string;
	onChange: ( method: PaymentChoice ) => void;
}

const OPTIONS: Record<
	PaymentChoice,
	{ label: () => string; hint: () => string; icon: JSX.Element }
> = {
	stripe: {
		label: () => __( 'Pay by card', 'solo-booking' ),
		hint: () => __( 'Secure online payment', 'solo-booking' ),
		icon: <LuCreditCard className="h-5 w-5" aria-hidden="true" />,
	},
	cash: {
		label: () => __( 'Pay at the appointment', 'solo-booking' ),
		hint: () => __( 'Nothing to pay online', 'solo-booking' ),
		icon: <LuBanknote className="h-5 w-5" aria-hidden="true" />,
	},
};

export default function PaymentMethods( { methods, value, error, onChange }: Props ) {
	const group = useRef< HTMLDivElement >( null );

	if ( methods.length === 0 ) {
		return null;
	}

	if ( methods.length === 1 ) {
		const only = OPTIONS[ methods[ 0 ] ];
		return (
			<p className="flex items-center gap-2 text-sm text-zinc-700">
				{ only.icon }
				<span>{ only.label() }</span>
			</p>
		);
	}

	const move = ( event: KeyboardEvent< HTMLButtonElement >, index: number ) => {
		const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ event.key ];
		if ( ! step ) {
			return;
		}
		event.preventDefault();
		const next = methods[ ( index + step + methods.length ) % methods.length ];
		onChange( next );
		group.current?.querySelector< HTMLButtonElement >( `[data-method="${ next }"]` )?.focus();
	};

	const focusable = value || methods[ 0 ];

	return (
		<div className="space-y-1.5">
			<span id="sb-payment-label" className={ labelClass }>
				{ __( 'Payment method', 'solo-booking' ) }
			</span>
			<div
				ref={ group }
				role="radiogroup"
				aria-labelledby="sb-payment-label"
				aria-invalid={ !! error }
				className="grid gap-2 sm:grid-cols-2"
			>
				{ methods.map( ( method, index ) => {
					const option = OPTIONS[ method ];
					const checked = value === method;
					return (
						<button
							key={ method }
							type="button"
							role="radio"
							aria-checked={ checked }
							data-method={ method }
							data-sb-field={ method === focusable ? 'payment_method' : undefined }
							tabIndex={ method === focusable ? 0 : -1 }
							onClick={ () => onChange( method ) }
							onKeyDown={ event => move( event, index ) }
							className={ `flex items-center gap-3 rounded-lg border px-3 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 ${
								checked
									? 'border-zinc-900 bg-zinc-900 text-white'
									: 'border-zinc-300 bg-white text-zinc-900 hover:border-zinc-500'
							}` }
						>
							{ option.icon }
							<span className="flex flex-col">
								<span className="text-sm font-semibold">{ option.label() }</span>
								<span className={ `text-xs ${ checked ? 'text-zinc-200' : 'text-zinc-600' }` }>
									{ option.hint() }
								</span>
							</span>
						</button>
					);
				} ) }
			</div>
			<FieldError message={ error } />
		</div>
	);
}
