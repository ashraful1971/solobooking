import { useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import Icon from '@/components/atoms/Icon';
import IconButton from '@/components/atoms/IconButton';
import Skeleton from '@/components/atoms/Skeleton';
import { ErrorState } from '@/components/molecules/StateViews';
import { formatDate } from '@/lib/format';
import { rangesText } from '../lib/hours';
import type { DateEntry } from '../lib/exceptions';
import type { PendingException } from '../lib/draft';
import { fieldId } from '../types';
import { useOpener } from '../hooks/useOpener';
import AddDateDialog from './AddDateDialog';

interface DateExceptionsProps {
	entries: DateEntry[];
	today: string;
	isPending: boolean;
	error: Error | null;
	onRetry: () => void;
	errors: Record< string, string >;
	onAdd: ( entry: Omit< PendingException, 'tempId' > ) => void;
	onRemove: ( entry: DateEntry ) => void;
}

const entryTitle = ( entry: DateEntry ) =>
	entry.title ||
	( entry.type === 'open'
		? __( 'Custom hours', 'solo-booking' )
		: __( 'Time off', 'solo-booking' ) );

const entryDetail = ( entry: DateEntry ) => {
	const when = formatDate( entry.date, {
		weekday: 'short',
		year: 'numeric',
		month: 'short',
		day: 'numeric',
	} );
	const allDay = entry.start === 0 && entry.end >= 1440;
	const hours = allDay
		? __( 'all day', 'solo-booking' )
		: rangesText( [ [ entry.start, entry.end ] ] );
	return entry.type === 'open'
		? sprintf(
				/* translators: 1: date, 2: hours or "all day" */
				__( '%1$s · Open %2$s', 'solo-booking' ),
				when,
				hours,
		  )
		: sprintf(
				/* translators: 1: date, 2: hours or "all day" */
				__( '%1$s · Closed %2$s', 'solo-booking' ),
				when,
				hours,
		  );
};

// Reference: design-concepts/coast-v8/settings.js (availabilityView time-off, exceptionRow).
const DateExceptions = ( {
	entries,
	today,
	isPending,
	error,
	onRetry,
	errors,
	onAdd,
	onRemove,
}: DateExceptionsProps ) => {
	const [ adding, setAdding ] = useState( false );
	const opener = useOpener();
	const close = () => {
		setAdding( false );
		opener.restore();
	};

	const list = () => {
		if ( isPending ) {
			return (
				<div className="grid gap-3" aria-busy="true">
					<Skeleton height={ 49 } radius={ 10 } />
					<Skeleton height={ 49 } radius={ 10 } />
				</div>
			);
		}
		if ( error ) {
			return (
				<ErrorState
					title={ __( "Couldn't load your dates", 'solo-booking' ) }
					message={ error.message }
					onRetry={ onRetry }
				/>
			);
		}
		if ( entries.length === 0 ) {
			return (
				<div className="sb-settings-nothing">
					<Icon name="calendar" size={ 29 } />
					<b>{ __( 'Your regular hours apply every week', 'solo-booking' ) }</b>
					<p>{ __( 'Add a date for a holiday, a break or extra hours.', 'solo-booking' ) }</p>
				</div>
			);
		}
		return entries.map( entry => {
			const problem = errors[ `exception:${ entry.tempId }` ];
			const day = new Date( `${ entry.date }T00:00:00` );
			return (
				<div key={ entry.key } className="sb-settings-date">
					<span className="sb-settings-date-tile" aria-hidden="true">
						{ formatDate( day, { month: 'short' } ) }
						<b>{ day.getDate() }</b>
					</span>
					<span className="sb-settings-option-text">
						<b>{ entryTitle( entry ) }</b>
						<small>{ entryDetail( entry ) }</small>
						{ problem && (
							<small role="alert" className="sb-settings-invalid">
								{ problem }
							</small>
						) }
					</span>
					<IconButton
						icon="trash"
						variant="ghost"
						size="sm"
						label={ sprintf(
							/* translators: %s: the date entry's label or date */
							__( 'Remove %s', 'solo-booking' ),
							entry.title || formatDate( entry.date ),
						) }
						onClick={ () => onRemove( entry ) }
					/>
				</div>
			);
		} );
	};

	return (
		<>
			<div className="sb-settings-dates-intro">
				<p>
					{ __(
						'Time off blocks hours. Custom hours replace your usual schedule for that date.',
						'solo-booking',
					) }
				</p>
				<Button
					id={ fieldId( 'exceptions' ) }
					icon="plus"
					onClick={ () => {
						opener.remember();
						setAdding( true );
					} }
					disabled={ !! error }
				>
					{ __( 'Add date', 'solo-booking' ) }
				</Button>
			</div>
			<div className="sb-settings-dates">{ list() }</div>
			{ adding && (
				<AddDateDialog
					today={ today }
					entries={ entries }
					onClose={ close }
					onAdd={ entry => {
						onAdd( entry );
						close();
					} }
				/>
			) }
		</>
	);
};

export default DateExceptions;
