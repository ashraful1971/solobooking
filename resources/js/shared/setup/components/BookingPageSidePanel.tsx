import { __, sprintf } from '@wordpress/i18n';
import Avatar from '@/components/atoms/Avatar';
import Badge from '@/components/atoms/Badge';
import Button from '@/components/atoms/Button';
import Icon from '@/components/atoms/Icon';
import Panel from '@/components/atoms/Panel';
import { formatDuration } from '@/lib/format';
import { useBookingPageDialogs } from '../context';
import type { SetupStatus } from '../types';

// Reference: design-concepts/coast-v8/admin.js (pageCard), admin.css (.page-sample, .embed-prompt).
const BookingPageSidePanel = ( { setup }: { setup: SetupStatus } ) => {
	const dialogs = useBookingPageDialogs();
	const { business_name: business, owner_name: owner } = setup.profile;
	const name = business || owner;
	const published = setup.has_booking_page;
	const services = setup.services.preview;

	return (
		<>
			<Panel
				as="aside"
				aria-label={ __( 'Booking page', 'solo-booking' ) }
				padded={ false }
				className="px-[var(--sb-inset)] pb-[var(--sb-inset)]"
			>
				<div className="-mx-[var(--sb-inset)] flex min-h-[63px] items-center justify-between gap-3 border-b border-line bg-linear-to-br from-heading-from to-heading-to px-[var(--sb-inset)]">
					<h2 className="text-heading font-[620]">{ __( 'Booking page', 'solo-booking' ) }</h2>
					<Badge tone={ published ? 'success' : 'neutral' }>
						{ published
							? __( 'Published', 'solo-booking' )
							: __( 'Not published', 'solo-booking' ) }
					</Badge>
				</div>
				<div className="flex items-center gap-[13px] py-[23px]">
					<Avatar name={ name } tone="aqua" className="size-[44px] text-[15px]" />
					<div className="min-w-0">
						<b className="text-[15.5px] font-[615] tracking-[-0.025em] [overflow-wrap:anywhere]">
							{ name }
						</b>
						<small className="mt-[2px] block text-ui text-muted [overflow-wrap:anywhere]">
							{ business
								? sprintf(
										/* translators: %s: the owner's name */
										__( 'with %s', 'solo-booking' ),
										owner,
								  )
								: __( 'Book an appointment', 'solo-booking' ) }
						</small>
					</div>
				</div>
				<div className="mb-[21px] border-y border-line">
					{ services.length ? (
						services.map( service => (
							<div
								key={ service.id }
								className="flex min-h-[54px] items-center justify-between gap-3 border-t border-line py-[11px] first:border-t-0"
							>
								<b className="text-body font-[615] [overflow-wrap:anywhere]">{ service.name }</b>
								<small className="shrink-0 text-ui text-muted">
									{ formatDuration( service.duration ) }
								</small>
							</div>
						) )
					) : (
						<>
							<div
								aria-hidden="true"
								className="grid grid-cols-[26px_auto_50px] items-center gap-[10px] pt-[22px]"
							>
								<i className="h-[26px] rounded-[8px] bg-surface-warm" />
								<i className="h-[9px] w-3/4 rounded-[5px] bg-skeleton" />
								<i className="h-[9px] rounded-[5px] bg-skeleton" />
							</div>
							<p className="mt-3 mb-[19px] text-ui leading-[1.55] text-muted">
								{ __( 'Your services will appear here as you add them.', 'solo-booking' ) }
							</p>
						</>
					) }
				</div>
				<Button
					icon={ published ? 'link' : 'eye' }
					className="w-full"
					onClick={ () => dialogs.open( published ? 'manage' : 'preview' ) }
				>
					{ published ? __( 'Manage page', 'solo-booking' ) : __( 'Preview page', 'solo-booking' ) }
				</Button>
			</Panel>
			<Panel
				as="aside"
				aria-label={ __( 'Add to an existing page', 'solo-booking' ) }
				className="flex items-start gap-[14px] px-[var(--sb-inset)] py-[var(--sb-inset)]"
			>
				<span className="grid size-[44px] shrink-0 place-items-center rounded-[13px] bg-surface-warm text-warning-fg">
					<Icon name="code" size={ 22 } />
				</span>
				<div>
					<b className="text-[15.5px] font-[615] tracking-[-0.025em]">
						{ __( 'Already have a page?', 'solo-booking' ) }
					</b>
					<p className="mt-1 mb-3 text-ui leading-[1.52] text-muted">
						{ __( 'Add your form with a WordPress block or shortcode.', 'solo-booking' ) }
					</p>
					<Button variant="plain" onClick={ () => dialogs.open( 'embed' ) }>
						{ __( 'See how', 'solo-booking' ) }
					</Button>
				</div>
			</Panel>
		</>
	);
};

export default BookingPageSidePanel;
