import { __, sprintf } from '@wordpress/i18n';
import Avatar from '@/components/atoms/Avatar';
import Button from '@/components/atoms/Button';
import Icon from '@/components/atoms/Icon';
import Panel from '@/components/atoms/Panel';
import SectionHeading from '@/components/molecules/SectionHeading';
import { formatMoney } from '@/lib/money';
import type { PaymentRow, PaymentSummary } from '@/types/api';
import { dayAndTime } from '../lib/dates';

interface CashToCollectProps {
	cash: PaymentSummary[ 'cash_to_collect' ];
	today: string;
	onOpen: ( payment: PaymentRow, from: HTMLElement ) => void;
	onViewAll: () => void;
}

// Reference: design-concepts/coast-v8/payments.js (renderSummary #cash-list).
const CashToCollect = ( { cash, today, onOpen, onViewAll }: CashToCollectProps ) => (
	<Panel
		as="aside"
		aria-label={ __( 'Pending cash payments', 'solo-booking' ) }
		className="pb-[3px]"
	>
		<SectionHeading
			tone="attention"
			icon="hourglass"
			title={ __( 'Cash to collect', 'solo-booking' ) }
			actions={
				<strong className="text-[16px] font-[620] tracking-[-0.02em] tabular-nums">
					{ formatMoney( cash.amount ) }
				</strong>
			}
		/>
		{ cash.items.length === 0 ? (
			<p className="flex items-center gap-2 py-5 text-[13px]">
				<Icon name="check" size={ 16 } className="text-accent" />
				{ __( 'No cash to collect for this period', 'solo-booking' ) }
			</p>
		) : (
			<ul className="sb-pay-cash pt-[3px]">
				{ cash.items.map( payment => (
					<li key={ payment.id }>
						<button
							type="button"
							className="sb-pay-pick"
							data-payment={ payment.id }
							onClick={ event => onOpen( payment, event.currentTarget ) }
						>
							<Avatar
								name={ payment.booking?.name ?? '' }
								seed={ ( payment.booking?.email ?? '' ).toLowerCase() }
							/>
							<span className="sb-pay-client">
								<span>
									<b>{ payment.booking?.name }</b>
									<small>
										{ payment.booking && dayAndTime( payment.booking.start_local, today ) }
									</small>
								</span>
							</span>
							<span className="font-[580]">{ formatMoney( payment.amount ) }</span>
							<Icon name="chevronRight" size={ 15 } className="sb-pay-chevron" />
						</button>
					</li>
				) ) }
			</ul>
		) }
		{ cash.count > cash.items.length && (
			<Button
				variant="plain"
				trailingIcon="arrowRight"
				className="mt-[10px] mb-[13px]"
				onClick={ onViewAll }
			>
				{ sprintf(
					/* translators: %d: number of cash payments to collect */
					__( 'View all %d cash payments', 'solo-booking' ),
					cash.count,
				) }
			</Button>
		) }
	</Panel>
);

export default CashToCollect;
