import { __, sprintf } from '@wordpress/i18n';
import Skeleton from '@/components/atoms/Skeleton';
import Dialog from '@/components/organisms/Dialog';
import { formatCurrency, formatDate, formatDuration } from '@/lib/format';
import { useHoursPreview } from '../api';
import { clockToMinutes, rangesText, type Range } from '../lib/hours';
import { hoursLabel, storedDaysLabel } from '../lib/options';
import { businessToday } from '@/lib/dates';
import { previewDates } from '../lib/preview';
import { availabilityTab } from '../lib/routes';
import { timezoneLabel } from '../lib/timezones';
import type { SectionId } from '../registry';
import type { DateEntry } from '../lib/exceptions';
import type { Draft, RedirectMode } from '../lib/draft';
import type { SettingsValues } from '../lib/values';
import Outcome from './Outcome';
import { ProfileTop, Ticket, sampleWhen, usePreviewServices } from './PreviewParts';

interface ClientPreviewDialogProps {
	section: SectionId;
	part?: string;
	values: SettingsValues;
	draft: Draft;
	entries: DateEntry[];
	redirectMode: RedirectMode;
	cardReady: boolean;
	onClose: () => void;
}

const toRanges = ( windows: { start: string; end: string }[] = [] ): Range[] =>
	windows.map( window => [
		clockToMinutes( window.start ) ?? 0,
		clockToMinutes( window.end ) ?? 0,
	] );

const HoursPreview = ( {
	values,
	draft,
	dates,
}: {
	values: SettingsValues;
	draft: Draft;
	dates: string[];
} ) => {
	const preview = useHoursPreview( {
		availability: values.availability,
		creates: draft.creates,
		deletes: draft.deletes,
		dates,
	} );
	return (
		<>
			<h4>
				{ sprintf(
					/* translators: %s: business time zone */
					__( 'Business hours · %s', 'solo-booking' ),
					timezoneLabel( values.business_timezone ).replace( / \/ /g, '/' ),
				) }
			</h4>
			{ preview.isError && <p role="alert">{ preview.error.message }</p> }
			{ dates.map( date => (
				<div key={ date } className="sb-settings-preview-line">
					<b>{ formatDate( date, { weekday: 'short', month: 'short', day: 'numeric' } ) }</b>
					<span>
						{ preview.data ? (
							rangesText( toRanges( preview.data[ date ] ) )
						) : (
							<Skeleton width={ 120 } height={ 12 } />
						) }
					</span>
				</div>
			) ) }
		</>
	);
};

// Reference: design-concepts/coast-v8/settings.js (preview) and settings-client-preview.png.
const ClientPreviewDialog = ( {
	section,
	part,
	values,
	draft,
	entries,
	redirectMode,
	cardReady,
	onClose,
}: ClientPreviewDialogProps ) => {
	const { services, isPending } = usePreviewServices();
	const business = values.business_name.trim() || values.name;
	const today = businessToday( values.business_timezone );
	const serviceRows = services.length ? (
		services.map( service => (
			<div key={ service.id } className="sb-settings-preview-line">
				<span>
					{ service.name }
					<small>{ formatDuration( service.duration ) }</small>
				</span>
				<b>
					{ service.price
						? formatCurrency( service.price, values.currency )
						: __( 'Free', 'solo-booking' ) }
				</b>
			</div>
		) )
	) : (
		<small>{ __( 'No public services yet.', 'solo-booking' ) }</small>
	);
	const serviceList = isPending ? <Skeleton height={ 40 } radius={ 10 } /> : serviceRows;
	const methods = [
		cardReady && { icon: 'card' as const, label: __( 'Card', 'solo-booking' ) },
		values.accept_cash && { icon: 'cash' as const, label: __( 'Cash', 'solo-booking' ) },
	].filter( ( method ): method is { icon: 'card' | 'cash'; label: string } => Boolean( method ) );
	const cutoff = Number( values.cancel_cutoff_hours ) || 0;
	const reminder = Number( values.reminder_hours ) || 0;

	const cancelText = () => {
		if ( ! values.allow_customer_cancel ) {
			return __( 'Contact us to cancel your appointment.', 'solo-booking' );
		}
		return cutoff
			? sprintf(
					/* translators: %s: e.g. "24 hours" */
					__( 'Cancel at least %s before your appointment.', 'solo-booking' ),
					hoursLabel( cutoff ),
			  )
			: __( 'Cancel any time before your appointment.', 'solo-booking' );
	};

	const body = () => {
		switch ( section ) {
			case 'profile':
				return (
					<>
						{ values.bio && <p>{ values.bio }</p> }
						<h4>{ __( 'Services', 'solo-booking' ) }</h4>
						{ serviceList }
					</>
				);
			case 'payments':
				return (
					<>
						<h4>{ __( 'Payment options', 'solo-booking' ) }</h4>
						{ methods.length ? (
							methods.map( method => (
								<Ticket key={ method.icon } icon={ method.icon } title={ method.label } />
							) )
						) : (
							<p>{ __( 'Paid services are unavailable.', 'solo-booking' ) }</p>
						) }
						{ serviceList }
					</>
				);
			case 'availability':
				return (
					<HoursPreview
						values={ values }
						draft={ draft }
						dates={ previewDates(
							today,
							entries.map( entry => entry.date ),
							availabilityTab( part ) === 'time-off',
						) }
					/>
				);
			case 'rules':
				return (
					<>
						<p>
							{ sprintf(
								/* translators: 1: e.g. "2 hours", 2: e.g. "30 days" */
								__( 'Book at least %1$s ahead and up to %2$s in advance.', 'solo-booking' ),
								hoursLabel( Number( values.min_notice ) || 0 ),
								storedDaysLabel( values.max_advance ),
							) }
						</p>
						<p>{ cancelText() }</p>
					</>
				);
			case 'notifications':
				return (
					<>
						<Ticket
							icon="calendar"
							title={ services[ 0 ]?.name ?? __( 'Consultation', 'solo-booking' ) }
							detail={ sampleWhen( today ) }
						/>
						<p>
							{ values.notif_new_booking
								? __( 'You’ll receive a confirmation email.', 'solo-booking' )
								: __( 'No confirmation email is scheduled.', 'solo-booking' ) }{ ' ' }
							{ reminder > 0 &&
								sprintf(
									/* translators: %s: e.g. "24 hours" */
									__( 'A reminder will arrive %s before your appointment.', 'solo-booking' ),
									hoursLabel( reminder ),
								) }
						</p>
					</>
				);
			default:
				return (
					<Outcome
						mode={ redirectMode }
						redirectUrl={ values.redirect_url }
						message={ values.success_message }
					/>
				);
		}
	};

	return (
		<Dialog
			open
			onOpenChange={ open => ! open && onClose() }
			// The opener gets focus back from the parent (hooks/useOpener).
			onCloseAutoFocus={ event => event.preventDefault() }
			title={ __( 'Client preview', 'solo-booking' ) }
			size="sm"
		>
			<div className="sb-settings-client-view">
				<ProfileTop business={ business } owner={ values.name } />
				{ body() }
				<small>{ values.reply_to_email || values.admin_email }</small>
			</div>
		</Dialog>
	);
};

export default ClientPreviewDialog;
