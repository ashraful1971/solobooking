import { useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import Icon from '@/components/atoms/Icon';
import { toast } from '@/components/ui/use-toast';
import { formatDuration } from '@/lib/format';
import {
	DEFAULT_DAY,
	addRange,
	copyHours,
	scheduleError,
	weekdayPreset,
	weeklyTotal,
	type DayKey,
	type Range,
	type WeeklyHours as Week,
} from '../lib/hours';
import { timezoneLabel } from '../lib/timezones';
import { hoursSlotId } from '../lib/validation';
import { useOpener } from '../hooks/useOpener';
import DayRow from './DayRow';
import CopyHoursDialog from './CopyHoursDialog';

interface WeeklyHoursProps {
	week: Week;
	order: readonly DayKey[];
	timezone: string;
	onChange: ( week: Week ) => void;
	onZone: () => void;
	/** Hours of a day switched off, restored when it is switched on again during this visit. */
	memory: Map< DayKey, Range[] >;
}

const focusSoon = ( id: string ) =>
	window.requestAnimationFrame( () => document.getElementById( id )?.focus() );

// Reference: design-concepts/coast-v8/settings.js (availabilityView weekly, slotRow, copyDay).
const WeeklyHours = ( { week, order, timezone, onChange, onZone, memory }: WeeklyHoursProps ) => {
	const [ copying, setCopying ] = useState< DayKey | null >( null );
	const opener = useOpener();
	const closeCopy = () => {
		setCopying( null );
		opener.restore();
	};
	const error = scheduleError( week, order );

	const setDay = ( day: DayKey, ranges: Range[] ) => onChange( { ...week, [ day ]: ranges } );

	// Like V8 checkHours: fix the current problem before adding or copying.
	const blockedByError = () => {
		if ( ! error ) {
			return false;
		}
		const control = document.getElementById( hoursSlotId( error ) );
		control?.focus();
		control?.scrollIntoView( { block: 'center' } );
		return true;
	};

	const total = error
		? __( 'Check hours', 'solo-booking' )
		: sprintf(
				/* translators: %s: total weekly working time, e.g. "40h" */
				__( '%s per week', 'solo-booking' ),
				formatDuration( weeklyTotal( week ) ),
		  );
	const allClosed = order.every( day => week[ day ].length === 0 );

	return (
		<>
			<div className="sb-settings-zone">
				<button type="button" className="sb-settings-plain" onClick={ onZone }>
					<Icon name="globe" size={ 15 } />
					{ timezoneLabel( timezone ).replace( / \/ /g, '/' ) }
					<Icon name="edit" size={ 14 } />
					<span className="sr-only">{ __( 'Change time zone', 'solo-booking' ) }</span>
				</button>
				<span>{ total }</span>
			</div>
			{ allClosed && (
				<div className="sb-settings-preset">
					<span>
						{ __( 'Choose a day below or start with a weekday schedule.', 'solo-booking' ) }
					</span>
					<Button
						size="sm"
						onClick={ () => {
							onChange( weekdayPreset() );
							focusSoon( `day-${ order.includes( 'monday' ) ? 'monday' : order[ 0 ] }` );
						} }
					>
						{ __( 'Mon–Fri, 9 AM – 5 PM', 'solo-booking' ) }
					</Button>
				</div>
			) }
			<div className="sb-settings-days">
				{ order.map( day => (
					<DayRow
						key={ day }
						day={ day }
						ranges={ week[ day ] }
						error={ error?.day === day ? error : null }
						onToggle={ on => {
							if ( ! on ) {
								memory.set( day, week[ day ] );
							}
							setDay( day, on ? memory.get( day ) ?? [ [ ...DEFAULT_DAY ] ] : [] );
						} }
						onChange={ ( index, edge, minutes ) =>
							setDay(
								day,
								week[ day ].map( ( range, i ) => {
									if ( i !== index ) {
										return range;
									}
									return edge === 0 ? [ minutes, range[ 1 ] ] : [ range[ 0 ], minutes ];
								} ),
							)
						}
						onAdd={ () => {
							if ( blockedByError() ) {
								return;
							}
							const next = addRange( week[ day ] );
							if ( ! next ) {
								toast( { title: __( 'Make room for another time range first', 'solo-booking' ) } );
								return;
							}
							setDay( day, next );
							focusSoon( hoursSlotId( { day, index: next.length - 1, edge: 'start' } ) );
						} }
						onRemove={ index =>
							setDay(
								day,
								week[ day ].filter( ( _, i ) => i !== index ),
							)
						}
						onCopy={ () => {
							if ( ! blockedByError() ) {
								opener.remember();
								setCopying( day );
							}
						} }
					/>
				) ) }
			</div>
			{ copying && (
				<CopyHoursDialog
					day={ copying }
					ranges={ week[ copying ] }
					order={ order }
					onClose={ closeCopy }
					onCopy={ days => {
						onChange( copyHours( week, copying, days ) );
						closeCopy();
						toast( { title: __( 'Hours copied to your draft', 'solo-booking' ) } );
					} }
				/>
			) }
		</>
	);
};

export default WeeklyHours;
