import { __ } from '@wordpress/i18n';
import type { PaymentChoice as Method } from '../../types';
import Icon from '../atoms/Icon';

interface Props {
	methods: Method[];
	value: Method | '';
	onChange: ( method: Method ) => void;
}

export default function PaymentChoice( { methods, value, onChange }: Props ) {
	if ( methods.length < 2 ) {
		return null;
	}
	return (
		<fieldset>
			<legend>{ __( 'Payment', 'solo-booking' ) }</legend>
			<div className="methods">
				{ methods.map( method => (
					// eslint-disable-next-line jsx-a11y/label-has-associated-control -- the radio is nested in its label.
					<label key={ method }>
						<Icon name={ method === 'cash' ? 'cash' : 'card' } />
						{ method === 'cash'
							? __( 'Pay in person', 'solo-booking' )
							: __( 'Pay by card', 'solo-booking' ) }
						<input
							name="method"
							type="radio"
							value={ method }
							checked={ method === value }
							onChange={ () => onChange( method ) }
						/>
					</label>
				) ) }
			</div>
		</fieldset>
	);
}
