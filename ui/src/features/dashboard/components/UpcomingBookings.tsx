import { __ } from '@wordpress/i18n';
import Avatar from '@/components/atoms/Avatar';
import StatusBadge from '@/components/molecules/StatusBadge';
import { formatDate, formatDuration, formatTime } from '@/lib/format';
import { formatMoney } from '@/lib/money';
import type { BookingSummary } from '@/types/api';

interface UpcomingBookingsProps {
	bookings?: BookingSummary[];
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
					key={ b.id ?? i }
					className="sb-upcoming-row"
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
					<Avatar name={ b.name } />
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
							{ b.duration ? ` · ${ formatDuration( b.duration ) }` : '' }
						</div>
					</div>
					<div className="sb-upcoming-when" style={ { textAlign: 'right', flexShrink: 0 } }>
						<div style={ { fontSize: 12, color: 'var(--sb-muted)', marginBottom: 4 } }>
							{ formatDate( b.start_local.substring( 0, 10 ) ) },{ ' ' }
							{ formatTime( b.start_local.substring( 11, 19 ) ) }
						</div>
						<StatusBadge status={ b.status } />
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
						{ formatMoney( b.amount ?? 0 ) }
					</div>
				</div>
			) )
		) }
	</div>
);

export default UpcomingBookings;
