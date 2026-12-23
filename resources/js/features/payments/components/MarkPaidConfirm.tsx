import { __, sprintf } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import Icon from '@/components/atoms/Icon';
import Notice from '@/components/molecules/Notice';
import { formatTime } from '@/lib/format';
import { shortDay } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import type { PaymentRow } from '@/types/api';

interface MarkPaidConfirmProps {
	payment: PaymentRow;
	busy: boolean;
	error: string;
	onBack: () => void;
	onConfirm: () => void;
}

// Reference: design-concepts/coast-v8/booking-editor.js (confirmCash).
const MarkPaidConfirm = ( {
	payment: { amount, currency, booking },
	busy,
	error,
	onBack,
	onConfirm,
}: MarkPaidConfirmProps ) => (
	<div className="grid">
		<p className="mt-[18px] mb-[23px] [overflow-wrap:anywhere]">
			<b className="font-[620]">{ booking.name }</b>
			{ ' · ' }
			{ shortDay( booking.start_local.slice( 0, 10 ) ) },{ ' ' }
			{ formatTime( booking.start_local.slice( 11, 16 ) ) }
		</p>
		<p className="text-body leading-[1.55] text-ink-soft">
			{ booking.status === 'pending'
				? sprintf(
						/* translators: %s: amount received in cash */
						__( 'Record %s received in cash and confirm this booking?', 'solo-booking' ),
						formatMoney( amount, currency ),
				  )
				: sprintf(
						/* translators: %s: amount received in cash */
						__( 'Record %s received in cash?', 'solo-booking' ),
						formatMoney( amount, currency ),
				  ) }
		</p>
		{ error && (
			<Notice tone="danger" live="assertive" className="mt-4">
				<span className="flex items-center gap-[10px]">
					<Icon name="alert" size={ 16 } className="flex-none" />
					{ error }
				</span>
			</Notice>
		) }
		<div className="mt-5 flex flex-wrap justify-end gap-[10px] border-t border-line pt-[18px] max-[530px]:[&>button]:flex-1">
			<Button data-autofocus onClick={ onBack } disabled={ busy }>
				{ __( 'Back', 'solo-booking' ) }
			</Button>
			<Button variant="primary" icon="check" loading={ busy } onClick={ onConfirm }>
				{ __( 'Mark as paid', 'solo-booking' ) }
			</Button>
		</div>
	</div>
);

export default MarkPaidConfirm;
