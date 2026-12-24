import { useEffect, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { useQueryClient } from '@tanstack/react-query';
import Avatar from '@/components/atoms/Avatar';
import Button from '@/components/atoms/Button';
import Dialog from '@/components/organisms/Dialog';
import { formatTime } from '@/lib/format';
import { shortDay } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { queryKeys } from '@/lib/queryKeys';
import { priceLabel, useMarkPaid } from '@/shared/booking-editor';
import type { PaymentRow } from '@/types/api';
import { receiptDate } from '../lib/dates';
import { dialogTitle, methodLongLabel, purposeLabel } from '../lib/state';
import { StateBadge } from './PaymentRow';
import MarkPaidConfirm from './MarkPaidConfirm';
import ReferenceCopy from './ReferenceCopy';

interface PaymentDialogProps {
	payment: PaymentRow | null;
	onClose: () => void;
	onViewBooking: ( payment: PaymentRow ) => void;
	onCloseAutoFocus?: ( event: Event ) => void;
}

const Row = ( { label, children }: { label: string; children: string } ) => (
	<>
		<dt>{ label }</dt>
		<dd>{ children }</dd>
	</>
);

// Reference: design-concepts/coast-v8/payments.js (showPayment) and payment-details.png.
const PaymentDialog = ( {
	payment,
	onClose,
	onViewBooking,
	onCloseAutoFocus,
}: PaymentDialogProps ) => {
	const [ step, setStep ] = useState< 'details' | 'confirm' >( 'details' );
	const [ error, setError ] = useState( '' );
	const body = useRef< HTMLDivElement >( null );
	const markPaid = useMarkPaid();
	const queryClient = useQueryClient();

	useEffect( () => {
		setStep( 'details' );
		setError( '' );
	}, [ payment?.id ] );

	useEffect( () => {
		body.current
			?.querySelector< HTMLElement >( step === 'confirm' ? '[data-autofocus]' : '[data-mark-paid]' )
			?.focus();
	}, [ step ] );

	const busy = markPaid.isPending;

	const details = ( current: PaymentRow, { booking } = current ) => (
		<div className="sb-pay-receipt">
			<div className="sb-pay-receipt-top">
				<p>{ dialogTitle( current.state ) }</p>
				<strong>{ formatMoney( current.amount, current.currency ) }</strong>
				<small>{ receiptDate( current.occurred_local ) }</small>
			</div>
			<div className="my-[18px] mt-[22px] flex items-center gap-3">
				<Avatar
					name={ booking.name }
					seed={ booking.email.toLowerCase() }
					className="size-11 text-[15px]"
				/>
				<div className="min-w-0 [overflow-wrap:anywhere]">
					<h3 className="text-[17px] font-[610] tracking-[-0.03em] max-[530px]:text-[14px]">
						{ booking.name }
					</h3>
					<small className="mt-[2px] block text-small text-muted max-[530px]:text-[11px]">
						{ booking.email }
					</small>
				</div>
				<StateBadge payment={ current } className="ms-auto" />
			</div>
			<dl>
				<Row label={ __( 'Service', 'solo-booking' ) }>{ booking.service }</Row>
				<Row label={ __( 'Appointment', 'solo-booking' ) }>
					{ `${ shortDay( booking.start_local.slice( 0, 10 ) ) } · ${ formatTime(
						booking.start_local.slice( 11, 16 ),
					) }` }
				</Row>
				<Row label={ __( 'Service price', 'solo-booking' ) }>
					{ priceLabel( booking.amount, current.currency ) }
				</Row>
				<Row label={ __( 'Payment type', 'solo-booking' ) }>
					{ purposeLabel( current.purpose ) }
				</Row>
				<Row label={ __( 'Method', 'solo-booking' ) }>{ methodLongLabel( current.method ) }</Row>
				{ booking.balance_due > 0 && (
					<Row label={ __( 'Remaining balance', 'solo-booking' ) }>
						{ formatMoney( booking.balance_due, current.currency ) }
					</Row>
				) }
				{ current.refunded_amount > 0 && (
					<Row label={ __( 'Refunded', 'solo-booking' ) }>
						{ formatMoney( current.refunded_amount, current.currency ) }
					</Row>
				) }
			</dl>
			<div className="flex items-center justify-between gap-3 py-[15px] text-[13px] text-muted">
				<span>
					{ current.transaction_id
						? __( 'Transaction ID', 'solo-booking' )
						: __( 'Payment reference', 'solo-booking' ) }
				</span>
				<ReferenceCopy key={ current.id } value={ current.reference } />
			</div>
			<div className="flex flex-wrap justify-end gap-[10px] border-t border-line pt-[18px] max-[530px]:[&>button]:flex-1 max-[530px]:[&>button]:px-[6px] max-[530px]:[&>button]:text-[12px]">
				<Button icon="calendar" onClick={ () => onViewBooking( current ) }>
					{ __( 'View booking', 'solo-booking' ) }
				</Button>
				{ current.can_mark_paid && (
					<Button
						variant="primary"
						icon="check"
						data-mark-paid
						onClick={ () => setStep( 'confirm' ) }
					>
						{ __( 'Mark as paid', 'solo-booking' ) }
					</Button>
				) }
			</div>
		</div>
	);

	const confirm = ( current: PaymentRow ) => (
		<MarkPaidConfirm
			payment={ current }
			busy={ busy }
			error={ error }
			onBack={ () => {
				setError( '' );
				setStep( 'details' );
			} }
			onConfirm={ () =>
				markPaid.mutate( current.booking.id, {
					onSuccess: onClose,
					onError: failure => {
						setError( failure.message );
						queryClient.invalidateQueries( { queryKey: queryKeys.payments } );
					},
				} )
			}
		/>
	);

	return (
		<Dialog
			open={ payment !== null }
			title={
				step === 'confirm'
					? __( 'Record cash payment?', 'solo-booking' )
					: __( 'Payment details', 'solo-booking' )
			}
			onOpenChange={ open => ! open && ! busy && onClose() }
			onCloseAutoFocus={ onCloseAutoFocus }
			className="max-h-[92vh] max-w-[470px] px-[25px] py-[23px]"
		>
			<div ref={ body } className="-mt-5">
				{ payment && ( step === 'confirm' ? confirm( payment ) : details( payment ) ) }
			</div>
		</Dialog>
	);
};

export default PaymentDialog;
