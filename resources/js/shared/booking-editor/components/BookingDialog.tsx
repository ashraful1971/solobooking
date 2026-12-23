import { useEffect, useRef, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import Skeleton from '@/components/atoms/Skeleton';
import Notice from '@/components/molecules/Notice';
import Dialog from '@/components/organisms/Dialog';
import { useAllBookingTypes } from '@/hooks/useBookingTypes';
import { businessToday } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import type { Booking } from '@/types/api';
import {
	useBooking,
	useCancelBooking,
	useDeleteBooking,
	useMarkPaid,
	useRecordBalance,
} from '../api';
import BookingDetails, { type DetailAction } from './BookingDetails';
import BookingForm from './BookingForm';
import ConfirmView from './ConfirmView';

export interface BookingChange {
	kind: 'created' | 'updated' | 'cancelled' | 'deleted' | 'paid';
	booking?: Booking;
}

export interface BookingDialogProps {
	/** null = closed. */
	bookingId: number | null;
	/** Shown while the fresh copy loads. */
	booking?: Booking;
	onClose: () => void;
	onChanged?: ( change: BookingChange ) => void;
	onCloseAutoFocus?: ( event: Event ) => void;
}

type View = 'details' | DetailAction;

const titles: Record< View, () => string > = {
	details: () => __( 'Booking details', 'solo-booking' ),
	edit: () => __( 'Edit booking', 'solo-booking' ),
	cancel: () => __( 'Cancel booking?', 'solo-booking' ),
	delete: () => __( 'Delete booking?', 'solo-booking' ),
	cash: () => __( 'Record cash payment?', 'solo-booking' ),
	balance: () => __( 'Record balance?', 'solo-booking' ),
};

const DetailsSkeleton = () => (
	<div role="status" className="mt-[22px] grid gap-4">
		<span className="sr-only">{ __( 'Loading booking', 'solo-booking' ) }</span>
		<div aria-hidden="true" className="flex items-center gap-3">
			<Skeleton width={ 44 } height={ 44 } radius="50%" />
			<div className="grid flex-1 gap-2">
				<Skeleton width="40%" height={ 14 } />
				<Skeleton width="60%" height={ 10 } />
			</div>
		</div>
		<Skeleton height={ 96 } radius={ 13 } />
		<Skeleton height={ 80 } radius={ 9 } />
	</div>
);

// One dialog whose content switches between details, edit and confirmations (V8 swaps the
// contents of a single <dialog>). Reference: design-concepts/coast-v8/booking-editor.js.
const BookingDialog = ( {
	bookingId,
	booking,
	onClose,
	onChanged,
	onCloseAutoFocus,
}: BookingDialogProps ) => {
	const [ view, setView ] = useState< View >( 'details' );
	const [ error, setError ] = useState( '' );
	const left = useRef< DetailAction | null >( null );
	const body = useRef< HTMLDivElement >( null );
	const detail = useBooking( bookingId, booking );
	const services = useAllBookingTypes();
	const cancel = useCancelBooking();
	const remove = useDeleteBooking();
	const markPaid = useMarkPaid();
	const recordBalance = useRecordBalance();
	const busy =
		cancel.isPending || remove.isPending || markPaid.isPending || recordBalance.isPending;
	const current = detail.data;

	useEffect( () => {
		setView( 'details' );
		setError( '' );
		left.current = null;
	}, [ bookingId ] );

	// Each view starts on its first control; Back lands on the action that left the details.
	useEffect( () => {
		const root = body.current;
		if ( ! root ) {
			return;
		}
		if ( view === 'details' ) {
			if ( left.current ) {
				root.querySelector< HTMLElement >( `[data-op="${ left.current }"]` )?.focus();
				left.current = null;
			}
			return;
		}
		root.querySelector< HTMLElement >( '[data-autofocus], select:not(:disabled), input' )?.focus();
	}, [ view ] );

	const go = ( next: View ) => {
		setError( '' );
		if ( next !== 'details' ) {
			left.current = next;
		}
		setView( next );
	};

	const finish = ( change: BookingChange ) => {
		onChanged?.( change );
		onClose();
	};

	const run = ( mutation: typeof cancel | typeof remove, kind: 'cancelled' | 'deleted' ) =>
		current &&
		mutation.mutate( current.id, {
			onSuccess: () => finish( { kind, booking: current } ),
			onError: failure => setError( failure.message ),
		} );

	const content = () => {
		if ( ! current ) {
			return detail.isError ? (
				<Notice tone="danger" live="assertive" className="mt-4">
					{ detail.error?.message ?? __( "We couldn't load this booking.", 'solo-booking' ) }
				</Notice>
			) : (
				<DetailsSkeleton />
			);
		}
		switch ( view ) {
			case 'edit':
				if ( services.isPending ) {
					return <DetailsSkeleton />;
				}
				return (
					<div className="mt-[18px]">
						<BookingForm
							services={ ( services.data ?? [] ).filter(
								service => service.id === current.booking_type_id,
							) }
							today={ businessToday( soloBooking.business_tz ) }
							booking={ current }
							onCancel={ () => go( 'details' ) }
							onSaved={ saved => finish( { kind: 'updated', booking: saved } ) }
						/>
					</div>
				);
			case 'cancel':
				return (
					<ConfirmView
						booking={ current }
						confirmLabel={ __( 'Cancel booking', 'solo-booking' ) }
						tone="danger"
						busy={ cancel.isPending }
						error={ error }
						onBack={ () => go( 'details' ) }
						onConfirm={ () => run( cancel, 'cancelled' ) }
					>
						{ __(
							'This frees up the time and keeps the booking in your records. No refund is issued.',
							'solo-booking',
						) }
					</ConfirmView>
				);
			case 'delete':
				return (
					<ConfirmView
						booking={ current }
						confirmLabel={ __( 'Delete booking', 'solo-booking' ) }
						tone="danger"
						busy={ remove.isPending }
						error={ error }
						onBack={ () => go( 'details' ) }
						onConfirm={ () => run( remove, 'deleted' ) }
					>
						{ __(
							'This permanently removes the booking. This action cannot be undone.',
							'solo-booking',
						) }
					</ConfirmView>
				);
			case 'cash':
				return (
					<ConfirmView
						booking={ current }
						confirmLabel={ __( 'Mark as paid', 'solo-booking' ) }
						tone="primary"
						busy={ markPaid.isPending }
						error={ error }
						onBack={ () => go( 'details' ) }
						onConfirm={ () =>
							markPaid.mutate( current.id, {
								onSuccess: paid => finish( { kind: 'paid', booking: paid } ),
								onError: failure => setError( failure.message ),
							} )
						}
					>
						{ sprintf(
							/* translators: %s: amount received in cash */
							__( 'Record %s received in cash?', 'solo-booking' ),
							formatMoney( current.payment?.amount ?? 0, current.currency ),
						) }
					</ConfirmView>
				);
			case 'balance':
				return (
					<ConfirmView
						booking={ current }
						confirmLabel={ __( 'Record balance', 'solo-booking' ) }
						tone="primary"
						busy={ recordBalance.isPending }
						error={ error }
						onBack={ () => go( 'details' ) }
						onConfirm={ () =>
							recordBalance.mutate( current.id, {
								onSuccess: paid => finish( { kind: 'paid', booking: paid } ),
								onError: failure => setError( failure.message ),
							} )
						}
					>
						{ sprintf(
							/* translators: %s: amount received in cash */
							__( 'Record %s received in cash?', 'solo-booking' ),
							formatMoney( current.balance_due ?? 0, current.currency ),
						) }
					</ConfirmView>
				);
			default:
				return <BookingDetails booking={ current } onAction={ go } />;
		}
	};

	return (
		<Dialog
			open={ bookingId !== null }
			size="md"
			title={ titles[ view ]() }
			onOpenChange={ open => ! open && ! busy && onClose() }
			onCloseAutoFocus={ onCloseAutoFocus }
			className="px-[26px] py-[23px] max-h-[91vh] max-wp:w-[min(94vw,530px)]"
		>
			<div ref={ body } className="-mt-5">
				<span className="sr-only" aria-live="polite">
					{ titles[ view ]() }
				</span>
				{ content() }
			</div>
		</Dialog>
	);
};

export default BookingDialog;
