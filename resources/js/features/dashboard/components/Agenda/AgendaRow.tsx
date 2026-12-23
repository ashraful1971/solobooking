import { __, sprintf } from '@wordpress/i18n';
import Avatar from '@/components/atoms/Avatar';
import Icon from '@/components/atoms/Icon';
import StatusBadge from '@/components/molecules/StatusBadge';
import { formatTime } from '@/lib/format';
import { formatMoney } from '@/lib/money';
import { cn } from '@/lib/utils';
import type { DashboardBooking } from '../../types';
import { durationOf } from '../../lib/summary';

// Reference: design-concepts/coast-v8/style.css (.booking, .stamp, .person, .price).
export const ROW_GRID =
	'grid grid-cols-[105px_38px_minmax(0,1fr)_106px_70px_15px] max-desktop:grid-cols-[82px_37px_minmax(0,1fr)_92px_55px_14px] max-laptop:grid-cols-[83px_minmax(0,1fr)_92px_14px]';

export const HOVER_SURFACE =
	'relative isolate before:absolute before:inset-y-px before:-inset-x-[var(--sb-reach)] before:-z-10 before:rounded-[11px] before:transition-colors before:duration-150 enabled:hover:before:bg-surface-highlight';

interface AgendaRowProps {
	booking: DashboardBooking;
	onOpen: ( booking: DashboardBooking ) => void;
	stamp?: string;
}

const AgendaRow = ( { booking, onOpen, stamp }: AgendaRowProps ) => {
	const minutes = durationOf( booking );
	return (
		<button
			type="button"
			onClick={ () => onOpen( booking ) }
			className={ cn(
				ROW_GRID,
				HOVER_SURFACE,
				'min-h-[74px] w-full cursor-pointer items-center gap-[14px] py-[11px] ps-[2px] pe-2 text-start text-base short:min-h-[68px]',
			) }
		>
			<span className="font-[580] tabular-nums">
				{ stamp ?? formatTime( booking.start_local.slice( 11 ) ) }
				<small className="mt-[5px] block text-sm font-[430] text-muted">
					{ sprintf(
						/* translators: %d: duration in minutes */
						__( '%d min', 'solo-booking' ),
						minutes,
					) }
				</small>
			</span>
			<Avatar
				name={ booking.name }
				seed={ String( booking.booking_type_id ) }
				className="max-laptop:hidden"
			/>
			<span className="min-w-0">
				<b className="block truncate text-[14.5px] font-[600]">{ booking.name }</b>
				<small className="mt-[5px] block truncate text-sm font-[430] text-muted">
					{ booking.service }
				</small>
			</span>
			<StatusBadge status={ booking.status } />
			<span className="justify-self-end pe-[13px] text-body max-laptop:hidden">
				{ booking.amount > 0
					? formatMoney( booking.amount, booking.currency )
					: __( 'Free', 'solo-booking' ) }
			</span>
			<Icon name="chevronRight" size={ 15 } className="text-chevron" />
		</button>
	);
};

export default AgendaRow;
