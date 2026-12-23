import { __ } from '@wordpress/i18n';
import Badge, { type BadgeTone } from '@/components/atoms/Badge';

const statuses = (): Record< string, { tone: BadgeTone; label: string } > => ( {
	confirmed: { tone: 'success', label: __( 'Confirmed', 'solo-booking' ) },
	approved: { tone: 'success', label: __( 'Confirmed', 'solo-booking' ) },
	pending: { tone: 'warning', label: __( 'Pending', 'solo-booking' ) },
	cancelled: { tone: 'danger', label: __( 'Cancelled', 'solo-booking' ) },
	rejected: { tone: 'danger', label: __( 'Rejected', 'solo-booking' ) },
	expired: { tone: 'neutral', label: __( 'Expired', 'solo-booking' ) },
	completed: { tone: 'success', label: __( 'Completed', 'solo-booking' ) },
	paid: { tone: 'success', label: __( 'Paid', 'solo-booking' ) },
	refunded: { tone: 'info', label: __( 'Refunded', 'solo-booking' ) },
	active: { tone: 'success', label: __( 'Active', 'solo-booking' ) },
	inactive: { tone: 'neutral', label: __( 'Inactive', 'solo-booking' ) },
} );

export const statusLabel = ( status: string ): string =>
	statuses()[ status?.toLowerCase() ?? '' ]?.label ?? status;

/**
 * Booking, payment or service status → tone and translated label.
 * @param root0
 * @param root0.status
 * @param root0.className
 */
const StatusBadge = ( { status, className }: { status: string; className?: string } ) => {
	const known = statuses()[ status?.toLowerCase() ?? '' ];
	return (
		<Badge tone={ known?.tone ?? 'neutral' } className={ className }>
			{ known?.label ?? status }
		</Badge>
	);
};

export default StatusBadge;
