import { __ } from '@wordpress/i18n';
import { Fragment } from '@wordpress/element';
import type { SlotRecord } from '../../types';
import { formatTime, longDate } from '../../flow/format';
import { dayPeriod, type DayPeriod } from '../../flow/slots';
import { useLocale } from '../locale';

interface Props {
	date: string;
	records: SlotRecord[];
	zone: string;
	hour12: boolean;
	onPick: ( slot: SlotRecord, date: string ) => void;
}

const periodLabel = ( period: DayPeriod ) =>
	( {
		morning: __( 'Morning', 'solo-booking' ),
		afternoon: __( 'Afternoon', 'solo-booking' ),
		evening: __( 'Evening', 'solo-booking' ),
	} )[ period ];

export default function SlotList( { date, records, zone, hour12, onPick }: Props ) {
	const locale = useLocale();
	const grouped = records.length > 8;
	let previous: DayPeriod | null = null;
	return (
		<div className="slots">
			{ records.map( record => {
				const period = dayPeriod( record.startMs, zone );
				const label = grouped && period !== previous ? periodLabel( period ) : '';
				previous = period;
				const time = formatTime( record.startMs, zone, hour12, locale );
				return (
					<Fragment key={ record.startMs }>
						{ label && <small>{ label }</small> }
						<button
							type="button"
							className="time"
							aria-label={ `${ longDate( date, locale ) }, ${ time }` }
							onClick={ () => onPick( record, date ) }
						>
							{ time }
						</button>
					</Fragment>
				);
			} ) }
		</div>
	);
}
