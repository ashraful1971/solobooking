import { useEffect, useRef } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import Panel from '@/components/atoms/Panel';
import Button from '@/components/atoms/Button';
import SectionHeading from '@/components/molecules/SectionHeading';
import { useNavigate } from 'react-router';
import { formatDate } from '@/lib/format';
import { useReducedMotion } from '@/lib/motion';
import type { DashboardBooking } from '../../types';
import { withOpenGaps } from '../../lib/openGaps';
import { move, slide } from '../../lib/animate';
import { noonOf } from '../../lib/time';
import { clockString } from '@/lib/clock';
import type { BookingPrefill } from '../../seams';
import AgendaRow from './AgendaRow';
import OpenGapRow from './OpenGapRow';

interface AgendaProps {
	date: string;
	isToday: boolean;
	bookings: DashboardBooking[];
	loading: boolean;
	direction: number;
	onOpen: ( booking: DashboardBooking ) => void;
	onNew: ( prefill?: BookingPrefill ) => void;
}

const emptyMessage = ( loading: boolean, isToday: boolean ): string => {
	if ( loading ) {
		return __( 'Loading…', 'solo-booking' );
	}
	return isToday
		? __( 'No more bookings today', 'solo-booking' )
		: __( 'No bookings for this day', 'solo-booking' );
};

// Reference: design-concepts/coast-v8/style.css (.agenda); preview.js renderAgenda.
const Agenda = ( { date, isToday, bookings, loading, direction, onOpen, onNew }: AgendaProps ) => {
	const reduced = useReducedMotion();
	const navigate = useNavigate();
	const list = useRef< HTMLDivElement >( null );
	const title = isToday
		? __( 'Later today', 'solo-booking' )
		: formatDate( noonOf( date ), { weekday: 'short', month: 'short', day: 'numeric' } );

	useEffect( () => {
		if ( ! direction ) {
			return;
		}
		Array.from( list.current?.children ?? [] ).forEach( ( row, index ) =>
			move( row, slide( direction * 9 ), 215, Math.min( index, 5 ) * 25, reduced ),
		);
	}, [ date, direction, reduced, bookings ] );

	const rows = withOpenGaps( bookings );
	const emptyText = emptyMessage( loading, isToday );

	return (
		<Panel aria-labelledby="dashboard-agenda-title" className="pb-[14px]">
			<SectionHeading
				id="dashboard-agenda-title"
				icon="list"
				title={ title }
				actions={
					<Button
						variant="plain"
						trailingIcon="arrowRight"
						onClick={ () => navigate( '/bookings' ) }
					>
						{ __( 'All bookings', 'solo-booking' ) }
					</Button>
				}
			/>
			<div ref={ list } className="mt-[9px]" aria-busy={ loading }>
				{ rows.map( row =>
					row.kind === 'gap' ? (
						<OpenGapRow
							key={ `gap-${ row.gap.start }` }
							gap={ row.gap }
							onBook={ () => onNew( { date: row.date, start_time: clockString( row.gap.start ) } ) }
						/>
					) : (
						<AgendaRow key={ row.booking.id } booking={ row.booking } onOpen={ onOpen } />
					),
				) }
				{ rows.length === 0 && <p className="py-[34px] text-center text-muted">{ emptyText }</p> }
			</div>
		</Panel>
	);
};

export default Agenda;
