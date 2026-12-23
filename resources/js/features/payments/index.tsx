import { __ } from '@wordpress/i18n';
import { useNavigate } from 'react-router';
import Button from '@/components/atoms/Button';
import PageMark from '@/components/atoms/PageMark';
import Panel from '@/components/atoms/Panel';
import { EmptyState } from '@/components/molecules/StateViews';
import PageLayout from '@/layout/PageLayout';
import { BookingDialog } from '@/shared/booking-editor';
import CustomRangeDialog from './components/CustomRangeDialog';
import PaymentDialog from './components/PaymentDialog';
import PaymentsList from './components/PaymentsList';
import PaymentsSide from './components/PaymentsSide';
import PeriodMenu from './components/PeriodMenu';
import { countText } from './lib/labels';
import { rangeLabel } from './lib/period';
import { usePaymentsScreen } from './usePaymentsScreen';
import './payments.css';

// Reference: design-concepts/coast-v8/payments.html, payments.js, payments.css.
const Payments = () => {
	const navigate = useNavigate();
	const {
		state,
		dispatch,
		search,
		list,
		summary,
		today,
		applied,
		exporting,
		exportCsv,
		selected,
		setSelected,
		bookingId,
		setBookingId,
		customOpen,
		setCustomOpen,
		periodTrigger,
		listHeading,
		fromSide,
		open,
		restoreFocus,
	} = usePaymentsScreen();
	const totals = summary.data;

	const body = () => {
		if ( totals && ! totals.has_any ) {
			return (
				<Panel>
					<EmptyState
						icon="card"
						title={ __( 'No payments yet', 'solo-booking' ) }
						description={ __(
							'Payments appear here when clients pay online or you record a cash payment.',
							'solo-booking',
						) }
						action={
							<>
								<Button onClick={ () => navigate( '/settings?tab=payments' ) }>
									{ __( 'Payment settings', 'solo-booking' ) }
								</Button>
								<Button variant="primary" onClick={ () => navigate( '/bookings' ) }>
									{ __( 'View bookings', 'solo-booking' ) }
								</Button>
							</>
						}
					/>
				</Panel>
			);
		}
		return (
			<div className="sb-payments">
				<PaymentsList
					list={ list }
					totals={ totals }
					state={ state }
					dispatch={ dispatch }
					search={ search }
					applied={ applied }
					today={ today }
					headingRef={ listHeading }
					onOpen={ open }
				/>
				<PaymentsSide
					summary={ summary }
					state={ state }
					today={ today }
					onFilter={ fromSide }
					onOpen={ open }
				/>
			</div>
		);
	};

	const range = totals ? rangeLabel( totals.period.start, totals.period.end ) : '';
	return (
		<PageLayout
			title={ __( 'Payments', 'solo-booking' ) }
			tile={ <PageMark name="payments" /> }
			summary={ totals ? `${ range } · ${ countText( totals.counts.all ) }` : undefined }
			preferenceRows="page"
			actions={
				<>
					<PeriodMenu
						ref={ periodTrigger }
						period={ state.period }
						onPreset={ key => dispatch( { type: 'period', period: { key } } ) }
						onCustom={ () => setCustomOpen( true ) }
					/>
					<Button
						variant="primary"
						icon="download"
						disabled={ ! list.data?.total }
						loading={ exporting }
						onClick={ exportCsv }
						className="max-[530px]:gap-[5px] max-[530px]:px-[9px] max-[530px]:text-[12px]"
					>
						{ __( 'Export CSV', 'solo-booking' ) }
					</Button>
				</>
			}
		>
			{ body() }
			<PaymentDialog
				payment={ selected }
				onClose={ () => setSelected( null ) }
				onViewBooking={ payment => {
					setSelected( null );
					setBookingId( payment.booking?.id ?? null );
				} }
				onCloseAutoFocus={ event => {
					if ( bookingId === null ) {
						restoreFocus( event );
					} else {
						event.preventDefault();
					}
				} }
			/>
			<BookingDialog
				bookingId={ bookingId }
				onClose={ () => setBookingId( null ) }
				onCloseAutoFocus={ restoreFocus }
			/>
			<CustomRangeDialog
				open={ customOpen }
				from={ state.period.key === 'custom' ? state.period.from : totals?.period.start ?? today }
				to={ state.period.key === 'custom' ? state.period.to : totals?.period.end ?? today }
				today={ today }
				onClose={ () => setCustomOpen( false ) }
				onApply={ ( from, to ) => {
					setCustomOpen( false );
					dispatch( { type: 'period', period: { key: 'custom', from, to } } );
				} }
				onCloseAutoFocus={ event => {
					event.preventDefault();
					periodTrigger.current?.focus();
				} }
			/>
		</PageLayout>
	);
};

export default Payments;
