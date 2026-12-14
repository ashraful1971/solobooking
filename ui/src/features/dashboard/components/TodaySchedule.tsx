import { __ } from '@wordpress/i18n';
import { convertTo12HourFormat } from '@/lib/utils';

interface ScheduleItem {
	name: string;
	service?: string;
	booking_type?: string;
	start_local: string;
}

interface TodayScheduleProps {
	bookings?: ScheduleItem[];
}

const COLORS = [ 'var(--sb-accent)', 'var(--sb-teal)', 'oklch(0.65 0.10 300)', 'var(--sb-green)' ];

const TodaySchedule = ( { bookings = [] }: TodayScheduleProps ) => (
	<div
		style={ {
			background: 'var(--sb-card)',
			borderRadius: 'var(--sb-radius)',
			boxShadow: 'var(--sb-shadow-sm)',
			border: '1px solid var(--sb-border)',
			padding: '18px 20px',
		} }
	>
		<div style={ { fontWeight: 600, fontSize: 14, marginBottom: 14 } }>
			{ __( 'Today at a glance', 'solo-booking' ) }
		</div>
		{ bookings.length === 0 ? (
			<div style={ { fontSize: 13, color: 'var(--sb-muted)', padding: '8px 0' } }>
				{ __( 'No sessions today', 'solo-booking' ) }
			</div>
		) : (
			bookings.map( ( s, i ) => (
				<div
					key={ i }
					style={ {
						display: 'flex',
						gap: 12,
						marginBottom: i < bookings.length - 1 ? 14 : 0,
						alignItems: 'center',
					} }
				>
					<div
						style={ {
							width: 3,
							height: 40,
							borderRadius: 99,
							background: COLORS[ i % COLORS.length ],
							flexShrink: 0,
						} }
					/>
					<div>
						<div style={ { fontSize: 12, fontWeight: 600, color: COLORS[ i % COLORS.length ] } }>
							{ convertTo12HourFormat( s.start_local.substring( 11, 19 ) ) }
						</div>
						<div style={ { fontSize: 13, fontWeight: 500 } }>{ s.name }</div>
						<div style={ { fontSize: 11.5, color: 'var(--sb-muted)' } }>
							{ s.service || s.booking_type }
						</div>
					</div>
				</div>
			) )
		) }
	</div>
);

export default TodaySchedule;
