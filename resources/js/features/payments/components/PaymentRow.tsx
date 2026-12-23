import { __ } from '@wordpress/i18n';
import Avatar from '@/components/atoms/Avatar';
import Badge from '@/components/atoms/Badge';
import Icon from '@/components/atoms/Icon';
import { formatMoney } from '@/lib/money';
import type { PaymentRow as Row } from '@/types/api';
import { dateTime, relativeDay } from '../lib/dates';
import { methodIcon, methodLabel, stateLabel, stateTone } from '../lib/state';

export const clientName = ( payment: Row ): string =>
	payment.booking?.name ?? __( 'Booking removed', 'solo-booking' );

export const serviceName = ( payment: Row ): string =>
	payment.booking?.service ?? __( 'Service removed', 'solo-booking' );

export const StateBadge = ( { payment, className }: { payment: Row; className?: string } ) => (
	<Badge tone={ stateTone( payment.state ) } className={ className }>
		{ stateLabel( payment.state ) }
	</Badge>
);

interface PaymentRowProps {
	payment: Row;
	today: string;
	onOpen: ( payment: Row, from: HTMLElement ) => void;
}

// Reference: design-concepts/coast-v8/payments.js (paymentRow).
const PaymentRow = ( { payment, today, onOpen }: PaymentRowProps ) => (
	<li>
		<button
			type="button"
			data-payment={ payment.id }
			className="sb-pay-grid sb-pay-row"
			onClick={ event => onOpen( payment, event.currentTarget ) }
		>
			<span className="sb-pay-client">
				<span aria-hidden="true" className="sb-pay-avatar contents">
					<Avatar
						name={ clientName( payment ) }
						seed={ ( payment.booking?.email ?? clientName( payment ) ).toLowerCase() }
					/>
				</span>
				<span>
					<b>{ clientName( payment ) }</b>
					<small>{ serviceName( payment ) }</small>
				</span>
			</span>
			<span className="sb-pay-date" title={ dateTime( payment.occurred_local ) }>
				{ relativeDay( payment.occurred_local.slice( 0, 10 ), today ) }
			</span>
			<span className="sb-pay-method">
				<Icon name={ methodIcon( payment.method ) } size={ 16 } />
				{ methodLabel( payment.method ) }
			</span>
			<StateBadge
				payment={ payment }
				className="justify-self-start max-[1250px]:gap-1 max-[1250px]:px-[7px] max-[530px]:text-[11px]"
			/>
			<span className="sb-pay-money">
				{ formatMoney( payment.amount ) }
				{ payment.is_deposit && <small>{ __( 'Deposit', 'solo-booking' ) }</small> }
			</span>
			<Icon name="chevronRight" size={ 15 } className="sb-pay-chevron" />
		</button>
	</li>
);

export default PaymentRow;
