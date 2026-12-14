import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Calendar } from '@/components/ui/calendar';
import { weekStartsOn } from '@/lib/week';
import { formatTimeRange } from '@/lib/format';
import { getFormattedDate } from '@/lib/utils';
import { useSlots } from '../api';

interface SlotPickerProps {
	bookingTypeId: number;
	date?: string;
	time?: string;
	onDateChange: ( date: string ) => void;
	onTimeChange: ( time: string ) => void;
}

const slotLabel = ( slot: string ): string => {
	const [ start, end ] = slot.split( '-' );
	return end ? formatTimeRange( start, end ) : slot;
};

const SlotPicker = ( {
	bookingTypeId,
	date,
	time,
	onDateChange,
	onTimeChange,
}: SlotPickerProps ) => {
	const [ month, setMonth ] = useState( new Date() );
	const { data: slots = {}, isFetching, isError } = useSlots( bookingTypeId, month );

	const daySlots = date ? slots[ date ] ?? [] : [];
	// The booking's own slot is occupied by itself, so it won't be offered; keep it visible.
	const chips =
		time && ! daySlots.includes( time ) && time.includes( '-' ) ? [ time, ...daySlots ] : daySlots;

	return (
		<div style={ { display: 'flex', flexDirection: 'column', gap: 8 } }>
			<Calendar
				mode="single"
				weekStartsOn={ weekStartsOn() }
				selected={ date ? new Date( `${ date }T00:00:00` ) : undefined }
				onSelect={ day => day && onDateChange( getFormattedDate( day ) ) }
				month={ month }
				onMonthChange={ setMonth }
				disabled={ [
					{ before: new Date() },
					day => ! slots[ getFormattedDate( day ) ]?.length && getFormattedDate( day ) !== date,
				] }
				className="rounded-md border shadow"
			/>

			{ isError && (
				<p role="alert" style={ { fontSize: 13, color: 'var(--sb-red)', margin: 0 } }>
					{ __( "Couldn't load available times. Try again in a moment.", 'solo-booking' ) }
				</p>
			) }
			{ isFetching && (
				<p style={ { fontSize: 13, color: 'var(--sb-muted)', margin: 0 } }>
					{ __( 'Loading times…', 'solo-booking' ) }
				</p>
			) }

			<div style={ { display: 'flex', flexWrap: 'wrap', gap: 8 } }>
				{ chips.map( slot => (
					<button
						key={ slot }
						type="button"
						aria-pressed={ slot === time }
						onClick={ () => onTimeChange( slot ) }
						className={ slot === time ? 'sb-btn sb-btn-primary' : 'sb-btn sb-btn-secondary' }
					>
						{ slotLabel( slot ) }
					</button>
				) ) }
			</div>
		</div>
	);
};

export default SlotPicker;
