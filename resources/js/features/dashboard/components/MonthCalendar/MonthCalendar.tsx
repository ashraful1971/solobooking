import { useEffect, useRef } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import Icon from '@/components/atoms/Icon';
import IconButton from '@/components/atoms/IconButton';
import Button from '@/components/atoms/Button';
import Panel from '@/components/atoms/Panel';
import Tooltip from '@/components/atoms/Tooltip';
import SectionHeading from '@/components/molecules/SectionHeading';
import Notice from '@/components/molecules/Notice';
import { formatDate, formatTime, siteLocale } from '@/lib/format';
import { useReducedMotion } from '@/lib/motion';
import { weekStartsOn } from '@/lib/week';
import { cn } from '@/lib/utils';
import type { CalendarData, HoursWindow } from '../../types';
import { monthGrid } from '../../lib/calendarGrid';
import { move, slide } from '../../lib/animate';
import { noonOf } from '../../lib/time';
import { addDays } from '@/lib/dates';

const monthTitle = ( month: string ) =>
	new Intl.DateTimeFormat( siteLocale(), { month: 'long', year: 'numeric' } ).format(
		noonOf( `${ month }-01` ),
	);

const weekdayLabels = ( weekStart: number ) =>
	Array.from( { length: 7 }, ( _, index ) =>
		new Intl.DateTimeFormat( siteLocale(), { weekday: 'short' } )
			.format( noonOf( addDays( '2026-01-04', ( weekStart + index ) % 7 ) ) )
			.slice( 0, 2 ),
	);

const dayHint = ( count: number, closed: boolean ): string => {
	if ( count > 0 ) {
		return sprintf(
			/* translators: %d: number of bookings on a day */
			_n( '%d booking', '%d bookings', count, 'solo-booking' ),
			count,
		);
	}
	return closed ? __( 'Closed', 'solo-booking' ) : __( 'No bookings', 'solo-booking' );
};

export const hoursLabel = ( hours: HoursWindow[] ): string => {
	if ( hours.length === 0 ) {
		return __( 'Closed', 'solo-booking' );
	}
	const time = ( value: string ) =>
		value === '24:00' ? __( 'Midnight', 'solo-booking' ) : formatTime( value );
	return hours.map( window => `${ time( window.start ) } – ${ time( window.end ) }` ).join( ', ' );
};

interface MonthCalendarProps {
	month: string;
	selected: string;
	today: string;
	calendar?: CalendarData;
	selectedHours?: HoursWindow[];
	failed: boolean;
	direction: number;
	onRetry: () => void;
	onSelect: ( date: string ) => void;
	onShift: ( by: number ) => void;
	onToday: () => void;
	onEditHours: () => void;
}

// Reference: design-concepts/coast-v8/style.css (.calendar, #grid, .hours); preview.js render().
const MonthCalendar = ( {
	month,
	selected,
	today,
	calendar,
	selectedHours,
	failed,
	direction,
	onRetry,
	onSelect,
	onShift,
	onToday,
	onEditHours,
}: MonthCalendarProps ) => {
	const reduced = useReducedMotion();
	const grid = monthGrid( month, weekStartsOn() );
	const title = useRef< HTMLSpanElement >( null );
	const cells = useRef< HTMLDivElement >( null );

	useEffect( () => {
		if ( direction ) {
			[ title.current, cells.current ].forEach( node =>
				move( node, slide( direction * 12 ), 215, 0, reduced ),
			);
		}
	}, [ month, direction, reduced ] );

	return (
		<Panel aria-labelledby="dashboard-calendar-title">
			<SectionHeading
				className="max-laptop:gap-px max-laptop:[&_h2]:gap-[5px] max-laptop:[&_h2]:text-[14px] max-[1100px]:[&_h2]:text-[13px]"
				id="dashboard-calendar-title"
				icon="calendar"
				title={ monthTitle( month ) }
				actions={
					<span className="flex items-center">
						<IconButton
							icon="chevronLeft"
							label={ __( 'Previous month', 'solo-booking' ) }
							variant="ghost"
							size="xs"
							tooltip={ false }
							onClick={ () => onShift( -1 ) }
						/>
						<Button size="xs" onClick={ onToday }>
							{ __( 'Today', 'solo-booking' ) }
						</Button>
						<IconButton
							icon="chevronRight"
							label={ __( 'Next month', 'solo-booking' ) }
							variant="ghost"
							size="xs"
							tooltip={ false }
							onClick={ () => onShift( 1 ) }
						/>
					</span>
				}
			/>
			{ failed && (
				<Notice
					tone="warning"
					live="polite"
					className="mt-3"
					action={
						<Button size="xs" onClick={ onRetry }>
							{ __( 'Retry', 'solo-booking' ) }
						</Button>
					}
				>
					{ __( 'Booking counts could not be loaded.', 'solo-booking' ) }
				</Notice>
			) }
			<div
				ref={ cells }
				className="relative isolate mx-[-6px] my-[18px] grid grid-cols-7 items-center justify-items-center gap-y-3"
			>
				{ weekdayLabels( weekStartsOn() ).map( ( label, index ) => (
					<span
						key={ index }
						aria-hidden="true"
						className="pb-1 text-[11.5px] font-[520] text-muted"
					>
						{ label }
					</span>
				) ) }
				{ grid.cells.map( cell => {
					const info = calendar?.days[ cell.date ];
					const count = info?.bookings ?? 0;
					const closed = info ? info.hours.length === 0 : false;
					const hint = dayHint( count, closed );
					const label = `${ formatDate( noonOf( cell.date ), {
						weekday: 'short',
						month: 'short',
						day: 'numeric',
					} ) }${ info ? `, ${ hint }` : '' }`;
					const isSelected = cell.date === selected;
					return (
						<Tooltip key={ cell.date } content={ info ? hint : label }>
							<button
								type="button"
								aria-label={ label }
								aria-pressed={ isSelected }
								onClick={ () => onSelect( cell.date ) }
								className={ cn(
									'relative size-9 cursor-pointer rounded-full text-ui font-[490] tabular-nums transition-colors duration-[220ms] hover:bg-surface-highlight focus-visible:outline-2 focus-visible:outline-focus',
									! cell.inMonth ? 'text-day-faint' : closed && 'text-day-off',
									cell.date === today && 'font-[670] text-today',
									count > 0 &&
										'after:absolute after:bottom-[3px] after:start-[calc(50%-2px)] after:size-1 after:rounded-full after:bg-day-dot',
									isSelected &&
										'bg-day-selected font-[610] text-white hover:bg-day-selected after:bg-white',
								) }
							>
								{ cell.day }
							</button>
						</Tooltip>
					);
				} ) }
			</div>
			<button
				type="button"
				onClick={ onEditHours }
				className="relative isolate flex w-full cursor-pointer items-center gap-3 border-t border-line-heading pt-5 pb-0 text-start text-body before:absolute before:inset-x-[calc(-1*var(--sb-reach))] before:top-[11px] before:-bottom-[9px] before:-z-10 before:rounded-[11px] before:transition-colors hover:before:bg-surface-highlight"
			>
				<Icon name="clock" size={ 19 } className="text-icon" />
				<span>
					{ __( 'Booking hours', 'solo-booking' ) }
					<small className="mt-1 block text-sm font-[430] text-muted">
						{ selectedHours ? hoursLabel( selectedHours ) : '\u00a0' }
					</small>
				</span>
				<span className="ms-auto text-ui text-accent hover:underline">
					{ __( 'Edit', 'solo-booking' ) }
				</span>
			</button>
		</Panel>
	);
};

export default MonthCalendar;
