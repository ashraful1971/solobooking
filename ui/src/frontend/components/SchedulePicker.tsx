import { useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { format } from 'date-fns';
import { DayPicker } from 'react-day-picker';
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu';
import useMonthlySlots from '../hooks/useMonthlySlots';
import { formatCalendarDay, getLocale } from '../lib/locale';
import {
	differsFromBusiness,
	displayTimeZone,
	formatDay,
	formatTime,
	formatTimeRange,
	slotTimes,
	timeDisplay,
	timeZoneLabel,
	businessTimeZone,
	customerTimeZone,
} from '../lib/timezone';
import { weekStartsOn } from '@/lib/week';
import { FieldError, labelClass } from './fields';
import Spinner from './Spinner';

interface Props {
	serviceId: string;
	date: string;
	startTime: string;
	error?: string;
	refreshKey?: number;
	onDateChange: ( date: string ) => void;
	onTimeChange: ( time: string ) => void;
}

const toIsoDate = ( day: Date ) => format( day, 'yyyy-MM-dd' );

const monthFormat = () =>
	new Intl.DateTimeFormat( getLocale(), { month: 'long', year: 'numeric' } );

export default function SchedulePicker( {
	serviceId,
	date,
	startTime,
	error,
	refreshKey,
	onDateChange,
	onTimeChange,
}: Props ) {
	const [ month, setMonth ] = useState( () => new Date() );
	const { slots, isLoading, hasError } = useMonthlySlots( serviceId, month, refreshKey );
	const hasSlots = ( day: Date ) => !! slots[ toIsoDate( day ) ]?.length;
	const daySlots = date ? slots[ date ] ?? [] : [];
	const zone = displayTimeZone();
	const selected = date ? new Date( `${ date }T00:00:00` ) : undefined;

	return (
		<div className="space-y-4">
			<fieldset className="space-y-1.5">
				<legend className={ labelClass }>{ __( 'Date', 'solo-booking' ) }</legend>
				<div className="relative rounded-lg border border-zinc-300 bg-white p-2 sm:p-3">
					<DayPicker
						mode="single"
						weekStartsOn={ weekStartsOn() }
						selected={ selected }
						onSelect={ day => day && onDateChange( toIsoDate( day ) ) }
						month={ month }
						onMonthChange={ setMonth }
						disabled={ day => ! hasSlots( day ) }
						modifiers={ { available: day => hasSlots( day ) && toIsoDate( day ) !== date } }
						modifiersClassNames={ { available: '[&>button]:bg-zinc-100 [&>button]:font-semibold' } }
						formatters={ {
							formatCaption: day => monthFormat().format( day ),
							formatWeekdayName: day =>
								new Intl.DateTimeFormat( getLocale(), { weekday: 'short' } ).format( day ),
						} }
						labels={ {
							labelPrevious: () => __( 'Previous month', 'solo-booking' ),
							labelNext: () => __( 'Next month', 'solo-booking' ),
							labelGrid: day => monthFormat().format( day ),
							labelDayButton: ( day, modifiers ) =>
								`${ new Intl.DateTimeFormat( getLocale(), { dateStyle: 'full' } ).format( day ) }${
									modifiers.disabled ? ` — ${ __( 'unavailable', 'solo-booking' ) }` : ''
								}`,
							labelWeekday: day =>
								new Intl.DateTimeFormat( getLocale(), { weekday: 'long' } ).format( day ),
						} }
						components={ {
							Chevron: ( { orientation } ) =>
								orientation === 'left' ? (
									<LuChevronLeft className="h-5 w-5" aria-hidden="true" />
								) : (
									<LuChevronRight className="h-5 w-5" aria-hidden="true" />
								),
						} }
						classNames={ {
							root: 'w-full',
							months: 'relative',
							month: 'space-y-2',
							month_caption: 'flex h-11 items-center justify-center text-base font-semibold',
							nav: 'absolute inset-x-0 top-0 flex h-11 items-center justify-between',
							button_previous:
								'z-10 flex h-11 w-11 items-center justify-center rounded-lg text-zinc-700 hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900',
							button_next:
								'z-10 flex h-11 w-11 items-center justify-center rounded-lg text-zinc-700 hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900',
							month_grid: 'w-full table-fixed border-collapse',
							weekday: 'h-9 text-center text-xs font-medium text-zinc-600',
							day: 'p-0.5 text-center',
							day_button:
								'flex h-11 w-full items-center justify-center rounded-full text-sm text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900',
							selected: '[&>button]:bg-zinc-900 [&>button]:text-white [&>button]:font-semibold',
							today: 'font-bold',
							disabled: '[&>button]:cursor-not-allowed [&>button]:text-zinc-400',
							outside: 'invisible',
							hidden: 'invisible',
						} }
					/>
					{ isLoading && (
						<div className="absolute inset-0 flex items-center justify-center rounded-lg bg-white/70 text-zinc-700">
							<Spinner className="h-7 w-7" />
							<span className="sr-only">{ __( 'Loading available dates', 'solo-booking' ) }</span>
						</div>
					) }
				</div>
				<div aria-live="polite">
					{ hasError && (
						<p className="text-sm font-medium text-red-700">
							{ __( "Couldn't load available times. Please try again.", 'solo-booking' ) }
						</p>
					) }
					{ ! hasError && ! isLoading && ! Object.values( slots ).some( s => s.length ) && (
						<p className="text-sm text-zinc-600">
							{ __( 'No times are available this month. Try the next month.', 'solo-booking' ) }
						</p>
					) }
				</div>
			</fieldset>

			<div
				role="group"
				aria-labelledby="sb-time-label"
				data-sb-field="start_time"
				tabIndex={ -1 }
				className="space-y-2 focus:outline-none"
			>
				<span id="sb-time-label" className={ labelClass }>
					{ date
						? sprintf(
								/* translators: %s: formatted date, e.g. "Monday, 14 December 2026" */
								__( 'Time on %s', 'solo-booking' ),
								formatCalendarDay( date ),
						  )
						: __( 'Time', 'solo-booking' ) }
				</span>
				{ ! date && (
					<p className="text-sm text-zinc-600">
						{ __( 'Select a date to see available times.', 'solo-booking' ) }
					</p>
				) }
				{ date && daySlots.length === 0 && (
					<p className="text-sm text-zinc-600">
						{ __( 'No times available this day.', 'solo-booking' ) }
					</p>
				) }
				{ daySlots.length > 0 && (
					<div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
						{ daySlots.map( slot => {
							const pressed = slot === startTime;
							return (
								<button
									key={ slot }
									type="button"
									aria-pressed={ pressed }
									onClick={ () => onTimeChange( slot ) }
									className={ `h-11 rounded-lg border px-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 ${
										pressed
											? 'border-zinc-900 bg-zinc-900 text-white'
											: 'border-zinc-300 bg-white text-zinc-900 hover:border-zinc-900'
									}` }
								>
									{ formatTime( slotTimes( date, slot ).start, zone ) }
								</button>
							);
						} ) }
					</div>
				) }
				<FieldError message={ error } />
				{ date && daySlots.length > 0 && <TimeZoneNote date={ date } slot={ daySlots[ 0 ] } /> }
				{ date && startTime && <SelectedSummary date={ date } slot={ startTime } /> }
			</div>
		</div>
	);
}

function TimeZoneNote( { date, slot }: { date: string; slot: string } ) {
	const label = timeZoneLabel( displayTimeZone(), slotTimes( date, slot ).start );
	return (
		<p className="text-sm text-zinc-600">
			{ timeDisplay() === 'customer'
				? sprintf(
						/* translators: %s: the customer's own timezone, e.g. "Central European Time (Berlin)" */
						__( 'Times are shown in your time zone: %s.', 'solo-booking' ),
						label,
				  )
				: sprintf(
						/* translators: %s: the business timezone, e.g. "Eastern Time (New York)" or "UTC" */
						__( 'Times are in %s.', 'solo-booking' ),
						label,
				  ) }
		</p>
	);
}

function SelectedSummary( { date, slot }: { date: string; slot: string } ) {
	const times = slotTimes( date, slot );
	const zone = displayTimeZone();
	const showsOtherZone = differsFromBusiness();
	const otherZone = timeDisplay() === 'customer' ? businessTimeZone() : customerTimeZone();

	return (
		<div className="rounded-lg bg-zinc-100 px-3 py-2 text-sm text-zinc-900" aria-live="polite">
			<p className="font-semibold">
				{ formatDay( times.start, zone ) }, { formatTimeRange( times, zone ) }
			</p>
			{ showsOtherZone && (
				<p className="text-zinc-700">
					{ timeDisplay() === 'customer'
						? sprintf(
								/* translators: 1: time range, 2: business timezone label */
								__( 'That is %1$s in %2$s (the business time zone).', 'solo-booking' ),
								formatTimeRange( times, otherZone ),
								timeZoneLabel( otherZone, times.start ),
						  )
						: sprintf(
								/* translators: 1: time range, 2: the customer's timezone label */
								__( 'That is %1$s in your time zone, %2$s.', 'solo-booking' ),
								formatTimeRange( times, otherZone ),
								timeZoneLabel( otherZone, times.start ),
						  ) }
				</p>
			) }
		</div>
	);
}
