import { __, _n, sprintf } from '@wordpress/i18n';
import Avatar from '@/components/atoms/Avatar';
import Badge from '@/components/atoms/Badge';
import Spinner from '@/components/atoms/Spinner';
import { ErrorState } from '@/components/molecules/StateViews';
import SideDrawer from '@/components/molecules/SideDrawer';
import { useBookingTypeName } from '@/hooks/useBookingTypes';
import { formatDate, formatTime } from '@/lib/format';
import { formatMoney } from '@/lib/money';
import type { Client } from '@/types/api';
import { useClientBookings } from '../api';

interface ClientDrawerProps {
	client: Client | null;
	onClose: () => void;
}

const ClientDrawer = ( { client, onClose }: ClientDrawerProps ) => {
	if ( ! client ) {
		return null;
	}
	return <ClientDrawerPanel key={ client.email } client={ client } onClose={ onClose } />;
};

const ClientDrawerPanel = ( { client, onClose }: { client: Client; onClose: () => void } ) => {
	const { data: bookings, isPending, isError, error, refetch } = useClientBookings( client.email );
	const bookingTypeName = useBookingTypeName();

	return (
		<SideDrawer title={ __( 'Client Details', 'solo-booking' ) } onClose={ onClose }>
			{ () => (
				<div style={ { padding: '24px', display: 'flex', flexDirection: 'column', gap: 22 } }>
					<div style={ { display: 'flex', gap: 14, alignItems: 'center' } }>
						<Avatar name={ client.name } size={ 52 } />
						<div style={ { minWidth: 0 } }>
							<div style={ { fontWeight: 700, fontSize: 17, marginBottom: 3 } }>
								{ client.name }
							</div>
							<div style={ { fontSize: 13, color: 'var(--sb-muted)', overflowWrap: 'anywhere' } }>
								{ client.email }
							</div>
							{ client.phone && (
								<div style={ { fontSize: 13, color: 'var(--sb-muted)' } }>{ client.phone }</div>
							) }
						</div>
					</div>

					<div>
						<div
							style={ {
								fontSize: 12,
								fontWeight: 600,
								color: 'var(--sb-muted)',
								textTransform: 'uppercase',
								letterSpacing: '0.04em',
								marginBottom: 8,
							} }
						>
							{ sprintf(
								/* translators: %d: number of bookings */
								_n( '%d booking', '%d bookings', client.bookings_count, 'solo-booking' ),
								client.bookings_count,
							) }
						</div>

						{ isPending && <Spinner /> }
						{ isError && <ErrorState message={ error.message } onRetry={ refetch } /> }
						<div style={ { display: 'flex', flexDirection: 'column', gap: 10 } }>
							{ bookings?.map( b => (
								<div
									key={ b.id }
									style={ {
										background: 'var(--sb-bg)',
										borderRadius: 12,
										padding: '12px 14px',
										display: 'flex',
										justifyContent: 'space-between',
										alignItems: 'center',
										gap: 12,
									} }
								>
									<div style={ { minWidth: 0 } }>
										<div style={ { fontSize: 13.5, fontWeight: 500 } }>
											{ bookingTypeName( b ) }
										</div>
										<div style={ { fontSize: 12.5, color: 'var(--sb-muted)' } }>
											{ formatDate( b.start_local.substring( 0, 10 ) ) }
											{ ' · ' }
											{ formatTime( b.start_local.substring( 11, 19 ) ) }
										</div>
									</div>
									<div
										style={ {
											textAlign: 'right',
											display: 'flex',
											flexDirection: 'column',
											gap: 4,
										} }
									>
										<span style={ { fontWeight: 600, fontSize: 13.5 } }>
											{ formatMoney( b.amount ) }
										</span>
										<Badge status={ b.status } />
									</div>
								</div>
							) ) }
						</div>
					</div>
				</div>
			) }
		</SideDrawer>
	);
};

export default ClientDrawer;
