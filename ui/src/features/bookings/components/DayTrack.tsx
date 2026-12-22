import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import Tooltip from '@/components/molecules/Tooltip';
import { formatWallDate, shortDay } from '@/lib/dates';
import type { ScheduleBooking } from '@/types/api';
import { blockTip, blocksFor, bookingCount, type Scale } from '../lib/timeline';

interface DayTrackProps {
	date: string;
	today: string;
	open: boolean;
	selected: boolean;
	bookings: ScheduleBooking[];
	scale: Scale;
	highlightId: number | null;
	onSelect: ( date: string ) => void;
	onHighlight: ( id: number | null ) => void;
}

// Reference: design-concepts/coast-v8/bookings.js (weekRow, #detail-tip).
const DayTrack = ( {
	date,
	today,
	open,
	selected,
	bookings,
	scale,
	highlightId,
	onSelect,
	onHighlight,
}: DayTrackProps ) => {
	const [ tip, setTip ] = useState< string | null >( null );
	let description = __( 'Closed', 'solo-booking' );
	if ( bookings.length > 0 ) {
		description = bookingCount( bookings.length );
	} else if ( open ) {
		description = __( 'No bookings', 'solo-booking' );
	}
	const label = `${ shortDay( date ) }, ${ description }`;
	const byId = new Map( bookings.map( booking => [ booking.id, booking ] ) );

	return (
		<Tooltip content={ tip ?? label }>
			<button
				type="button"
				data-date={ date }
				data-today={ date === today }
				data-closed={ ! open && bookings.length === 0 }
				aria-pressed={ selected }
				aria-label={ label }
				className="sb-bk-track"
				onClick={ () => onSelect( date ) }
				onPointerLeave={ () => {
					setTip( null );
					onHighlight( null );
				} }
			>
				<span className="sb-bk-track-day">
					{ formatWallDate( date, { weekday: 'short' } ) }
					<b>{ Number( date.slice( 8 ) ) }</b>
				</span>
				<span className="sb-bk-rail">
					{ blocksFor( bookings, scale ).map( block => {
						const booking = byId.get( block.id ) as ScheduleBooking;
						return (
							<i
								key={ `${ block.id }-${ block.kind }` }
								data-block={ block.id }
								data-kind={ block.kind }
								data-highlight={ highlightId === block.id }
								className="sb-bk-block"
								// eslint-disable-next-line react/forbid-dom-props -- dynamic block position
								style={
									{
										'--start': `${ block.start }%`,
										'--width': `${ block.width }%`,
									} as React.CSSProperties
								}
								onPointerEnter={ () => {
									setTip( blockTip( booking, block.kind ) );
									onHighlight( block.id );
								} }
								onPointerLeave={ () => {
									setTip( null );
									onHighlight( null );
								} }
							/>
						);
					} ) }
				</span>
				<span className="sb-bk-count">{ bookings.length || '–' }</span>
			</button>
		</Tooltip>
	);
};

export default DayTrack;
