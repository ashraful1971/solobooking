import { __, sprintf } from '@wordpress/i18n';
import IconButton from '@/components/atoms/IconButton';
import Switch from '@/components/atoms/Switch';
import Menu, { type MenuItem } from '@/components/molecules/Menu';
import { cn } from '@/lib/utils';
import type { BookingType } from '@/types/api';
import { durationLabel, serviceMeta } from '../lib/pricing';
import { priceLabel } from '@/shared/booking-editor';
import ServiceTile from './ServiceTile';

export interface RowActions {
	onSelect: ( service: BookingType ) => void;
	onToggle: ( service: BookingType ) => void;
	onEdit: ( service: BookingType ) => void;
	onDuplicate: ( service: BookingType ) => void;
	onDelete: ( service: BookingType ) => void;
}

interface ServiceRowProps extends RowActions {
	service: BookingType;
	chosen: boolean;
	defaultBuffer: number;
}

// The grid every row and the column labels share (services.css .service-grid).
export const SERVICE_GRID =
	'grid items-center gap-x-[clamp(9px,1.1vw,20px)] px-1 grid-cols-[minmax(0,1fr)_minmax(80px,14%)_minmax(75px,13%)_52px_30px] max-[1251px]:gap-x-[9px] max-[1251px]:px-0 max-[1251px]:grid-cols-[minmax(0,1fr)_70px_62px_44px_27px] tablet:max-[1131px]:gap-x-[6px] tablet:max-[1131px]:grid-cols-[minmax(0,1fr)_61px_60px_41px_24px] max-[631px]:grid-cols-[1fr_44px_28px]';

// Reference: design-concepts/coast-v8/services.css (.service-row).
const ServiceRow = ( {
	service,
	chosen,
	defaultBuffer,
	onSelect,
	onToggle,
	onEdit,
	onDuplicate,
	onDelete,
}: ServiceRowProps ) => {
	const active = Boolean( service.active );
	const items: MenuItem[] = [
		{ label: __( 'Edit service', 'solo-booking' ), onSelect: () => onEdit( service ) },
		{ label: __( 'Duplicate', 'solo-booking' ), onSelect: () => onDuplicate( service ) },
		{
			label: active ? __( 'Hide service', 'solo-booking' ) : __( 'Show service', 'solo-booking' ),
			onSelect: () => onToggle( service ),
		},
	];
	if ( service.bookings_count === 0 ) {
		items.push( {
			label: __( 'Delete service', 'solo-booking' ),
			onSelect: () => onDelete( service ),
			tone: 'danger',
		} );
	}

	return (
		<li
			data-chosen={ chosen }
			data-active={ active }
			className={ cn(
				SERVICE_GRID,
				'relative isolate min-h-[90px] short:min-h-[81px]',
				"before:absolute before:inset-y-1 before:-inset-x-[10px] before:-z-10 before:rounded-[13px] before:border before:border-transparent before:transition-[background-color,border-color] before:duration-[180ms] before:content-[''] hover:before:bg-row-hover data-[chosen=true]:before:border-row-selected-line data-[chosen=true]:before:bg-row-selected",
				"[&:not(:last-child,[data-chosen=true],:has(+[data-chosen=true]))]:after:absolute [&:not(:last-child,[data-chosen=true],:has(+[data-chosen=true]))]:after:inset-x-0 [&:not(:last-child,[data-chosen=true],:has(+[data-chosen=true]))]:after:bottom-0 [&:not(:last-child,[data-chosen=true],:has(+[data-chosen=true]))]:after:-z-20 [&:not(:last-child,[data-chosen=true],:has(+[data-chosen=true]))]:after:border-b [&:not(:last-child,[data-chosen=true],:has(+[data-chosen=true]))]:after:border-row-divider [&:not(:last-child,[data-chosen=true],:has(+[data-chosen=true]))]:after:content-['']",
			) }
		>
			<button
				type="button"
				data-service-pick={ service.id }
				aria-pressed={ chosen }
				aria-controls="service-info"
				onClick={ () => onSelect( service ) }
				className="group/pick col-[1/4] grid grid-cols-subgrid items-center gap-[inherit] self-stretch rounded-item bg-transparent text-start text-copy font-[490] focus-visible:outline-2 focus-visible:-outline-offset-[5px] focus-visible:outline-focus max-[1251px]:text-body max-[631px]:col-[1] max-[631px]:grid-cols-[auto_1fr] max-[631px]:content-center max-[631px]:gap-x-[10px] max-[631px]:gap-y-[3px]"
			>
				<span className="flex w-full min-w-0 items-center gap-[15px] max-[1251px]:gap-[10px] tablet:max-[1131px]:gap-2 max-[631px]:col-span-full">
					<ServiceTile service={ service } />
					<span className="min-w-0">
						<b
							className={ cn(
								'block truncate text-[15px] font-[610] tracking-[-0.024em] max-[1251px]:text-copy',
								! active && 'text-dimmed',
							) }
						>
							{ service.name }
						</b>
						<small className="mt-[6px] block truncate text-small text-muted tablet:max-[1131px]:text-caption max-[631px]:hidden">
							{ serviceMeta( service, defaultBuffer ) }
						</small>
					</span>
				</span>
				<span className={ cn( 'text-row-text max-[631px]:ms-[46px]', ! active && 'text-dimmed' ) }>
					{ durationLabel( service.duration ) }
				</span>
				<span
					className={ cn(
						'max-w-full font-[590] tracking-[-0.02em] [overflow-wrap:anywhere]',
						! active && 'text-dimmed',
					) }
				>
					{ priceLabel( service.price ) }
				</span>
			</button>
			<Switch
				id={ `service-switch-${ service.id }` }
				labelHidden
				label={ sprintf(
					/* translators: %s: service name */
					__( 'Active: %s', 'solo-booking' ),
					service.name,
				) }
				checked={ active }
				onCheckedChange={ () => onToggle( service ) }
				className="relative justify-self-center max-wp:before:absolute max-wp:before:-inset-x-1 max-wp:before:-inset-y-[10px] max-wp:before:content-['']"
			/>
			<Menu
				align="end"
				label={ sprintf(
					/* translators: %s: service name */
					__( 'Actions for %s', 'solo-booking' ),
					service.name,
				) }
				items={ items }
				trigger={
					<IconButton
						icon="more"
						size="xs"
						variant="ghost"
						tooltip={ false }
						data-service-menu={ service.id }
						label={ sprintf(
							/* translators: %s: service name */
							__( 'More actions for %s', 'solo-booking' ),
							service.name,
						) }
						className="h-[31px] w-[30px] rounded-badge text-icon enabled:hover:border-transparent enabled:hover:bg-more-hover aria-expanded:border-transparent aria-expanded:bg-more-hover max-wp:relative max-wp:before:absolute max-wp:before:-inset-[5px] max-wp:before:content-['']"
					/>
				}
			/>
		</li>
	);
};

export default ServiceRow;
