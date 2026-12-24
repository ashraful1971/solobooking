import { __, sprintf } from '@wordpress/i18n';
import Badge from '@/components/atoms/Badge';
import Button from '@/components/atoms/Button';
import Panel from '@/components/atoms/Panel';
import Skeleton from '@/components/atoms/Skeleton';
import { formatMoney } from '@/lib/money';
import type { BookingType } from '@/types/api';
import { depositBreakdown, effectiveBuffer } from '../lib/pricing';
import { priceLabel } from '@/shared/booking-editor';
import TimeOnCalendar from './TimeOnCalendar';

interface ServiceDetailsProps {
	service?: BookingType;
	defaultBuffer: number;
	onEdit: ( service: BookingType ) => void;
	onDuplicate: ( service: BookingType ) => void;
}

const BANNER =
	'sb-coast-art h-[clamp(128px,10vw,148px)] bg-surface-warm px-[var(--sb-inset)] py-5 shadow-[inset_0_-1px_var(--sb-color-border-tile)] short:h-[118px] max-tablet:h-full max-tablet:bg-size-[auto_100%] max-tablet:bg-position-[68%_center] max-[871px]:h-[110px] max-[871px]:bg-cover max-[871px]:bg-right';

const Row = ( { term, value }: { term: string; value: string } ) => (
	<div className="flex items-baseline justify-between gap-3">
		<dt>{ term }</dt>
		<dd className="font-[570] text-ink">{ value }</dd>
	</div>
);

// Reference: design-concepts/coast-v8/services.html (aside.details) and services.js (updateDetails).
const ServiceDetails = ( { service, defaultBuffer, onEdit, onDuplicate }: ServiceDetailsProps ) => {
	const panel =
		'min-w-0 tablet:sticky tablet:top-[calc(var(--wp-admin--admin-bar--height,32px)+22px)] tablet:flex tablet:flex-col max-tablet:grid max-tablet:grid-cols-[28%_1fr] max-[871px]:grid-cols-1';

	if ( ! service ) {
		return (
			<Panel
				as="aside"
				padded={ false }
				aria-label={ __( 'Service details', 'solo-booking' ) }
				className={ panel }
			>
				<div className={ BANNER } />
				<div className="grid gap-3 p-[var(--sb-inset)]">
					<Skeleton width="60%" height={ 24 } />
					<Skeleton width="90%" height={ 12 } />
					<Skeleton width="75%" height={ 12 } />
				</div>
			</Panel>
		);
	}

	const active = Boolean( service.active );
	const { price, deposit, remaining, percent } = depositBreakdown( service );

	return (
		<Panel
			as="aside"
			padded={ false }
			aria-label={ __( 'Service details', 'solo-booking' ) }
			className={ panel }
		>
			<div className={ BANNER }>
				<Badge
					tone={ active ? 'success' : 'neutral' }
					className="rounded-[20px] bg-banner-badge text-xs shadow-control ring-1 ring-black/[0.06]"
				>
					{ active ? __( 'Active', 'solo-booking' ) : __( 'Hidden', 'solo-booking' ) }
				</Badge>
			</div>
			<div className="flex min-w-0 flex-1 flex-col px-[var(--sb-inset)] pt-[23px] pb-[25px] short:pt-[18px] short:pb-5 max-tablet:p-[22px]">
				<div
					id="service-info"
					aria-live="polite"
					aria-atomic="true"
					className="max-tablet:grid max-tablet:grid-cols-[1fr_0.85fr] max-tablet:content-start max-tablet:gap-x-[30px] max-[871px]:block"
				>
					<h2
						key={ service.id }
						className="font-editorial text-[26px] leading-[1.28] font-medium tracking-[-0.042em] text-hero-title animate-[sb-enter_200ms_ease-out] [overflow-wrap:anywhere] tablet:max-[1131px]:text-[24px] max-[631px]:text-[23px] max-tablet:col-span-full"
					>
						{ service.name }
					</h2>
					{ service.description && (
						<p className="mt-[10px] text-body leading-[1.61] whitespace-pre-line text-detail [overflow-wrap:anywhere] max-tablet:col-span-full">
							{ service.description }
						</p>
					) }
					<TimeOnCalendar
						duration={ service.duration }
						buffer={ effectiveBuffer( service.buffer_time, defaultBuffer ) }
					/>
					<dl className="m-0 grid gap-[11px] text-body text-detail max-tablet:mt-[18px] max-tablet:content-start max-tablet:border-s max-tablet:border-line max-tablet:ps-[25px] max-tablet:text-ui max-[871px]:border-s-0 max-[871px]:border-t max-[871px]:ps-0 max-[871px]:pt-[15px]">
						<Row term={ __( 'Service price', 'solo-booking' ) } value={ priceLabel( price ) } />
						{ price > 0 && (
							<Row
								term={
									percent === null
										? __( 'Deposit', 'solo-booking' )
										: sprintf(
												/* translators: %d: deposit percentage */
												__( 'Deposit (%d%%)', 'solo-booking' ),
												percent,
										  )
								}
								value={ deposit > 0 ? formatMoney( deposit ) : __( 'None', 'solo-booking' ) }
							/>
						) }
						{ deposit > 0 && (
							<Row
								term={ __( 'Remaining balance', 'solo-booking' ) }
								value={ formatMoney( remaining ) }
							/>
						) }
					</dl>
					{ ! active && (
						<p className="mt-4 text-small text-detail max-tablet:col-span-full">
							{ __( 'Clients can’t book this service while it’s hidden.', 'solo-booking' ) }
						</p>
					) }
				</div>
				<div className="mt-auto grid grid-cols-[1.1fr_1fr] gap-[10px] pt-[21px] short:pt-[17px] max-tablet:max-w-[320px]">
					<Button
						variant="primary"
						icon="edit"
						onClick={ () => onEdit( service ) }
						className="px-[9px] max-[1251px]:text-ui max-[631px]:text-[12px]"
					>
						{ __( 'Edit service', 'solo-booking' ) }
					</Button>
					<Button
						icon="copy"
						onClick={ () => onDuplicate( service ) }
						className="px-[9px] max-[1251px]:text-ui max-[631px]:text-[12px]"
					>
						{ __( 'Duplicate', 'solo-booking' ) }
					</Button>
				</div>
			</div>
		</Panel>
	);
};

export default ServiceDetails;
