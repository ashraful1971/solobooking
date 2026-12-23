import { __ } from '@wordpress/i18n';
import { useNavigate } from 'react-router';
import Button from '@/components/atoms/Button';
import Icon from '@/components/atoms/Icon';
import Panel from '@/components/atoms/Panel';
import ArtBanner from '@/components/molecules/ArtBanner';
import CopyField from '@/components/molecules/CopyField';
import { toast } from '@/components/ui/use-toast';
import { NEW_BOOKING_ROUTE } from '../lib/steps';
import type { SetupStatus } from '../types';

// Reference: design-concepts/coast-v8/admin.js (firstBooking), first-booking.png.
const FirstBookingView = ( { setup }: { setup: SetupStatus } ) => {
	const navigate = useNavigate();

	return (
		<Panel padded={ false } aria-labelledby="sb-first-booking-title" className="min-w-0">
			<ArtBanner>
				<span className="flex items-center gap-[7px] text-ui font-[595] text-warning-fg">
					<Icon name="check" size={ 16 } />
					{ __( 'Setup complete', 'solo-booking' ) }
				</span>
				<h2
					id="sb-first-booking-title"
					className="mt-2 font-editorial text-[clamp(24px,2.1vw,32px)] leading-[1.27] font-medium tracking-[-0.045em] text-hero-title"
				>
					{ __( 'Ready for your first booking', 'solo-booking' ) }
				</h2>
				<p className="mt-[14px] text-ui text-muted">
					{ __( 'Your page is ready to share.', 'solo-booking' ) }
				</p>
			</ArtBanner>
			<div className="px-8 py-7 max-[1181px]:px-[21px]">
				<h2 className="text-heading font-[620]">
					{ __( 'Share your booking page', 'solo-booking' ) }
				</h2>
				<p className="mt-1 text-ui text-muted">
					{ __( 'Send clients the link or add it to your website.', 'solo-booking' ) }
				</p>
				<div className="mt-[18px]">
					<CopyField
						value={ setup.booking_page?.url ?? '' }
						label={ __( 'Booking link', 'solo-booking' ) }
						onCopied={ () => toast( { title: __( 'Booking link copied', 'solo-booking' ) } ) }
					/>
				</div>
			</div>
			<div className="flex items-center gap-[10px] border-t border-line bg-surface-sunken px-8 py-[21px] text-ui text-ink-soft short:py-[17px] max-[1181px]:px-[21px] max-[761px]:flex-wrap">
				<Icon name="calendar" size={ 16 } />
				<span>{ __( 'Booking for a client?', 'solo-booking' ) }</span>
				<Button
					variant="plain"
					className="ms-auto max-[761px]:ms-0"
					onClick={ () => navigate( NEW_BOOKING_ROUTE ) }
				>
					{ __( 'Add a booking', 'solo-booking' ) }
				</Button>
			</div>
		</Panel>
	);
};

export default FirstBookingView;
