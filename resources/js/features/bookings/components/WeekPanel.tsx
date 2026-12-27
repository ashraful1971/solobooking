import { useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import Panel from '@/components/atoms/Panel';
import Skeleton from '@/components/atoms/Skeleton';
import { ErrorState } from '@/components/molecules/StateViews';
import { addDays } from '@/lib/dates';
import { useWeekSchedule } from '../api';
import { timelineScale, weekDays, weekRange, weekTitle, weekTotal } from '../lib/timeline';
import DayTrack from './DayTrack';
import JumpToDateDialog from './JumpToDateDialog';
import TimelineAxis from './TimelineAxis';
import WeekArt from './WeekArt';
import WeekLegend from './WeekLegend';
import WeekNav from './WeekNav';

interface WeekPanelProps {
	week: string;
	thisWeek: string;
	today: string;
	selectedDate: string | null;
	highlightId: number | null;
	onSelectDay: ( date: string ) => void;
	onStep: ( step: -1 | 1 ) => void;
	onToday: () => void;
	onJump: ( date: string ) => void;
	onHighlight: ( id: number | null ) => void;
}

// Reference: design-concepts/coast-v8/bookings.html (aside.week) and bookings.js (renderWeek).
const WeekPanel = ( {
	week,
	thisWeek,
	today,
	selectedDate,
	highlightId,
	onSelectDay,
	onStep,
	onToday,
	onJump,
	onHighlight,
}: WeekPanelProps ) => {
	const schedule = useWeekSchedule( week, addDays( week, 6 ) );
	const [ jumping, setJumping ] = useState( false );
	const rangeButton = useRef< HTMLButtonElement >( null );
	const data = schedule.data;
	const shown = data?.from === week ? data : undefined;
	const bookings = shown?.bookings ?? [];

	const body = () => {
		if ( schedule.isError && ! shown ) {
			return (
				<ErrorState
					title={ __( "We couldn't load this week", 'solo-booking' ) }
					message={ schedule.error.message }
					onRetry={ () => void schedule.refetch() }
				/>
			);
		}
		if ( ! data ) {
			return (
				<div role="status" className="grid flex-1 gap-3 py-2" aria-busy="true">
					<span className="sr-only">{ __( 'Loading week', 'solo-booking' ) }</span>
					{ Array.from( { length: 7 }, ( _, i ) => (
						<Skeleton key={ i } height={ 26 } radius={ 6 } />
					) ) }
				</div>
			);
		}
		const scale = timelineScale( data.days, data.bookings );
		return (
			<>
				<TimelineAxis scale={ scale } />
				<div className="sb-bk-days" aria-busy={ ! shown }>
					{ weekDays( week ).map( date => {
						const day = data.days.find( entry => entry.date === date );
						return (
							<DayTrack
								key={ date }
								date={ date }
								today={ today }
								open={ ( day?.windows.length ?? 0 ) > 0 }
								selected={ selectedDate === date }
								bookings={ data.bookings.filter( booking =>
									booking.start_local.startsWith( date ),
								) }
								scale={ scale }
								highlightId={ highlightId }
								onSelect={ onSelectDay }
								onHighlight={ onHighlight }
							/>
						);
					} ) }
				</div>
				<WeekLegend />
			</>
		);
	};

	return (
		<Panel
			as="aside"
			padded={ false }
			aria-label={ __( 'Weekly schedule', 'solo-booking' ) }
			className="sb-bk-week"
		>
			<WeekArt
				title={ weekTitle( week, thisWeek ) }
				total={ shown ? weekTotal( bookings ) : '\u00a0' }
			/>
			<div className="sb-bk-week-body">
				<WeekNav
					ref={ rangeButton }
					range={ weekRange( week ) }
					onJump={ () => setJumping( true ) }
					onStep={ onStep }
					onToday={ onToday }
				/>
				{ body() }
			</div>
			<JumpToDateDialog
				open={ jumping }
				initial={ selectedDate ?? ( week === thisWeek ? today : week ) }
				onClose={ () => setJumping( false ) }
				onJump={ date => {
					setJumping( false );
					onJump( date );
				} }
				onCloseAutoFocus={ event => {
					event.preventDefault();
					rangeButton.current?.focus();
				} }
			/>
		</Panel>
	);
};

export default WeekPanel;
