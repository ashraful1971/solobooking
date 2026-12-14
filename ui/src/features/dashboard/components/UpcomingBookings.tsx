import { __ } from '@wordpress/i18n';
import Avatar from '@/components/atoms/Avatar';
import Badge from '@/components/atoms/Badge';
import { convertTo12HourFormat, prettyDate } from '@/lib/utils';
import { formatMoney } from '@/lib/money';

interface Booking {
	id: number;
	name: string;
	service?: string;
	booking_type?: string;
	start_local: string;
	duration?: number;
	amount: string | number;
	status: string;
}

interface UpcomingBookingsProps {
	bookings?: Booking[];
	onViewAll?: () => void;
}

const UpcomingBookings = ( { bookings = [], onViewAll }: UpcomingBookingsProps ) => (
	<div
		style={ {
			background: 'var(--sb-card)',
			borderRadius: 'var(--sb-radius)',
			boxShadow: 'var(--sb-shadow-sm)',
			border: '1px solid var(--sb-border)',
			overflow: 'hidden',
			flex: 1,
		} }
	>
		<div
			style={ {
				padding: '18px 22px 14px',
				borderBottom: '1px solid var(--sb-border)',
				display: 'flex',
				justifyContent: 'space-between',
				alignItems: 'center',
			} }
		>
			<span style={ { fontWeight: 600, fontSize: 14 } }>
				{ __( 'Upcoming Bookings', 'solo-booking' ) }
			</span>
			{ onViewAll && (
				<button
					type="button"
					onClick={ onViewAll }
					style={ {
						fontSize: 12,
						color: 'var(--sb-accent)',
						fontWeight: 500,
						background: 'none',
						border: 'none',
						cursor: 'pointer',
						fontFamily: 'inherit',
					} }
				>
					{ __( 'View all →', 'solo-booking' ) }
				</button>
			) }
		</div>

		{ bookings.length === 0 ? (
			<div
				style={ {
					padding: '48px 22px',
					textAlign: 'center',
					color: 'var(--sb-muted)',
					fontSize: 14,
				} }
			>
				{ __( 'No upcoming bookings', 'solo-booking' ) }
			</div>
		) : (
			bookings.map( ( b, i ) => (
				<div
					key={ b.id }
					style={ {
						padding: '14px 22px',
						display: 'flex',
						alignItems: 'center',
						gap: 14,
						borderBottom: i < bookings.length - 1 ? '1px solid var(--sb-border)' : 'none',
						transition: 'background 0.12s',
						cursor: 'default',
					} }
					onMouseEnter={ e => {
						( e.currentTarget as HTMLDivElement ).style.background = 'rgba(0,0,0,0.015)';
					} }
					onMouseLeave={ e => {
						( e.currentTarget as HTMLDivElement ).style.background = '';
					} }
				>
					<Avatar name={ b.name } size={ 36 } />
					<div style={ { flex: 1, minWidth: 0 } }>
						<div
							style={ {
								fontWeight: 500,
								fontSize: 13.5,
								marginBottom: 2,
								overflow: 'hidden',
								textOverflow: 'ellipsis',
								whiteSpace: 'nowrap',
							} }
						>
							{ b.name }
						</div>
						<div style={ { fontSize: 12, color: 'var(--sb-muted)' } }>
							{ b.service || b.booking_type }
							{ b.duration ? ` · ${ b.duration }m` : '' }
						</div>
					</div>
					<div style={ { textAlign: 'right', flexShrink: 0 } }>
						<div style={ { fontSize: 12, color: 'var(--sb-muted)', marginBottom: 4 } }>
							{ prettyDate( b.start_local.substring( 0, 10 ) ) },{ ' ' }
							{ convertTo12HourFormat( b.start_local.substring( 11, 19 ) ) }
						</div>
						<Badge status={ b.status } />
					</div>
					<div
						style={ {
							fontSize: 13.5,
							fontWeight: 600,
							color: 'var(--sb-text)',
							minWidth: 52,
							textAlign: 'right',
						} }
					>
						{ formatMoney( Number( b.amount ?? 0 ) ) }
					</div>
				</div>
			) )
		) }
	</div>
);

export default UpcomingBookings;
