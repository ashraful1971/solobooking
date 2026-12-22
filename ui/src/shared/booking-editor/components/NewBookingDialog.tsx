import { __ } from '@wordpress/i18n';
import { useNavigate } from 'react-router';
import Button from '@/components/atoms/Button';
import Skeleton from '@/components/atoms/Skeleton';
import Notice from '@/components/molecules/Notice';
import { ErrorState } from '@/components/molecules/StateViews';
import Dialog from '@/components/organisms/Dialog';
import { useAllBookingTypes } from '@/hooks/useBookingTypes';
import { businessToday } from '@/lib/dates';
import type { Booking } from '@/types/api';
import BookingForm, { type BookingPrefill } from './BookingForm';

export interface NewBookingDialogProps {
	open: boolean;
	onClose: () => void;
	/** Contact, service and an optional date/time; notes are never prefilled. */
	prefill?: BookingPrefill;
	onCreated?: ( booking: Booking ) => void;
	onCloseAutoFocus?: ( event: Event ) => void;
}

// Reference: design-concepts/coast-v8/booking-editor.js (openBookingForm without a booking).
const NewBookingDialog = ( {
	open,
	onClose,
	prefill,
	onCreated,
	onCloseAutoFocus,
}: NewBookingDialogProps ) => {
	const services = useAllBookingTypes();
	const navigate = useNavigate();
	const active = ( services.data ?? [] ).filter( service => service.active !== false );

	const content = () => {
		if ( services.isPending ) {
			return (
				<div role="status" className="grid gap-3">
					<span className="sr-only">{ __( 'Loading services', 'solo-booking' ) }</span>
					<Skeleton height={ 39 } radius={ 9 } />
					<Skeleton height={ 80 } radius={ 9 } />
					<Skeleton height={ 39 } radius={ 9 } />
				</div>
			);
		}
		if ( services.isError ) {
			return (
				<ErrorState message={ services.error.message } onRetry={ () => void services.refetch() } />
			);
		}
		if ( active.length === 0 ) {
			return (
				<div className="grid justify-items-start gap-4">
					<Notice tone="warning">
						{ __( 'Make a service active before adding a booking.', 'solo-booking' ) }
					</Notice>
					<Button
						variant="primary"
						onClick={ () => {
							onClose();
							navigate( '/booking_types' );
						} }
					>
						{ __( 'Go to Services', 'solo-booking' ) }
					</Button>
				</div>
			);
		}
		return (
			<BookingForm
				services={ active }
				today={ businessToday( soloBooking.business_tz ) }
				prefill={ prefill }
				onCancel={ onClose }
				onSaved={ booking => {
					onCreated?.( booking );
					onClose();
				} }
			/>
		);
	};

	return (
		<Dialog
			open={ open }
			size="md"
			title={ __( 'New booking', 'solo-booking' ) }
			onOpenChange={ next => ! next && onClose() }
			onCloseAutoFocus={ onCloseAutoFocus }
			className="px-[26px] py-[23px] max-h-[91vh] max-wp:w-[min(94vw,530px)]"
		>
			{ open && content() }
		</Dialog>
	);
};

export default NewBookingDialog;
