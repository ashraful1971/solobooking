import { __ } from '@wordpress/i18n';
import Icon from '@/components/atoms/Icon';
import { formatMoney } from '@/lib/money';
import type { MoneyCount, PaymentMethodKey } from '@/types/api';
import { methodIcon, methodLabel } from '../lib/state';

interface MethodListProps {
	methods: Record< PaymentMethodKey, MoneyCount >;
	selected: PaymentMethodKey | '';
	onSelect: ( method: PaymentMethodKey ) => void;
}

const METHODS: PaymentMethodKey[] = [ 'stripe', 'cash' ];

// Reference: design-concepts/coast-v8/payments.js (renderSummary #methods).
const MethodList = ( { methods, selected, onSelect }: MethodListProps ) => (
	<div
		role="group"
		aria-label={ __( 'Filter received payments by method', 'solo-booking' ) }
		className="sb-pay-methods"
	>
		{ METHODS.map( method => {
			const amount = formatMoney( methods[ method ].amount );
			return (
				<button
					key={ method }
					type="button"
					data-method={ method }
					className="sb-pay-pick"
					aria-pressed={ selected === method }
					onClick={ () => onSelect( method ) }
				>
					<Icon name={ methodIcon( method ) } size={ 18 } />
					<span>{ methodLabel( method ) }</span>
					<b className="font-[610]">{ amount }</b>
					<Icon name="chevronRight" size={ 15 } className="sb-pay-chevron" />
				</button>
			);
		} ) }
	</div>
);

export default MethodList;
