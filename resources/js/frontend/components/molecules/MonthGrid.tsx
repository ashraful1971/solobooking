import type { SlotRecord } from '../../types';
import { formatDate } from '../../flow/format';
import { monthWindow, shiftDate } from '../../flow/slots';
import DateButton from './DateButton';
import DateNav from './DateNav';
import { useLocale } from '../locale';

interface Props {
	date: string;
	byDate: Map< string, SlotRecord[] >;
	weekStart: number;
	onPick: ( date: string ) => void;
}

// 2023-01-01 was a Sunday.
const weekdayName = ( day: number, locale: string ) =>
	formatDate( shiftDate( '2023-01-01', day ), { weekday: 'short' }, locale );

export default function MonthGrid( { date, byDate, weekStart, onPick }: Props ) {
	const locale = useLocale();
	const grid = monthWindow( date, [ ...byDate.keys() ], weekStart );
	return (
		<>
			<div className="line">
				<b>{ formatDate( date, { month: 'long', year: 'numeric' }, locale ) }</b>
				<DateNav earlier={ grid.earlier } later={ grid.later } onPick={ onPick } />
			</div>
			<div className="month">
				{ Array.from( { length: 7 }, ( _, i ) => (
					<small key={ i } aria-hidden="true">
						{ weekdayName( ( weekStart + i ) % 7, locale ) }
					</small>
				) ) }
				{ Array.from( { length: grid.leading }, ( _, i ) => (
					<span key={ `pad${ i }` } />
				) ) }
				{ grid.days.map( day => (
					<DateButton
						key={ day }
						date={ day }
						count={ byDate.get( day )?.length ?? 0 }
						selected={ day === date }
						onPick={ onPick }
					/>
				) ) }
			</div>
		</>
	);
}
