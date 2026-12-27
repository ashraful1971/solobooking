import type { SlotRecord } from '../../types';
import { formatDate } from '../../flow/format';
import { weekWindow } from '../../flow/slots';
import DateButton from './DateButton';
import DateNav from './DateNav';
import { useLocale } from '../locale';

interface Props {
	date: string;
	byDate: Map< string, SlotRecord[] >;
	onPick: ( date: string ) => void;
}

export default function WeekStrip( { date, byDate, onPick }: Props ) {
	const locale = useLocale();
	const week = weekWindow( date, [ ...byDate.keys() ] );
	const first = week.days[ 0 ];
	const last = week.days[ 6 ];
	const month =
		formatDate( first, { month: 'long' }, locale ) +
		( first.slice( 0, 7 ) === last.slice( 0, 7 )
			? ''
			: ` – ${ formatDate( last, { month: 'long' }, locale ) }` );
	return (
		<>
			<div className="line">
				<b>
					{ month } { last.slice( 0, 4 ) }
				</b>
				<DateNav earlier={ week.earlier } later={ week.later } onPick={ onPick } />
			</div>
			<div className="strip">
				{ week.days.map( day => (
					<DateButton
						key={ day }
						date={ day }
						count={ byDate.get( day )?.length ?? 0 }
						selected={ day === date }
						strip
						onPick={ onPick }
					/>
				) ) }
			</div>
		</>
	);
}
