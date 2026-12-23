import { __, _n, sprintf } from '@wordpress/i18n';
import { formatDate, longDate } from '../../flow/format';
import { useLocale } from '../locale';

interface Props {
	date: string;
	count: number;
	selected: boolean;
	strip?: boolean;
	onPick: ( date: string ) => void;
}

export default function DateButton( { date, count, selected, strip = false, onPick }: Props ) {
	const locale = useLocale();
	const label = count
		? sprintf(
				/* translators: 1: full date, 2: number of available times */
				_n( '%1$s, %2$d available', '%1$s, %2$d available', count, 'solo-booking' ),
				longDate( date, locale ),
				count,
		  )
		: sprintf(
				/* translators: %s: full date */
				__( '%s, unavailable', 'solo-booking' ),
				longDate( date, locale ),
		  );
	return (
		<button
			type="button"
			aria-pressed={ selected }
			disabled={ ! count }
			data-date={ date }
			onClick={ () => onPick( date ) }
		>
			<span aria-hidden="true">
				{ strip && <small>{ formatDate( date, { weekday: 'short' }, locale ) }</small> }
				{ Number( date.slice( -2 ) ) }
				{ strip && count > 0 && <i /> }
			</span>
			<span className="hidden-label">{ label }</span>
		</button>
	);
}
