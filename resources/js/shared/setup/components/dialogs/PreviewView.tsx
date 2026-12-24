import { __ } from '@wordpress/i18n';
import { useNavigate } from 'react-router';
import Button from '@/components/atoms/Button';
import Icon from '@/components/atoms/Icon';
import { formatDuration } from '@/lib/format';
import { formatMoney } from '@/lib/money';
import { useSetup } from '../../api';
import { SETTINGS_BOOKING_FORM } from '../../lib/steps';
import type { DialogView } from '../../context';
import { Actions, PageBanner } from './parts';

// What the page will show, from real services. There is no public page to open before publishing.
const PreviewView = ( {
	onView,
	onClose,
}: {
	onView: ( view: DialogView ) => void;
	onClose: () => void;
} ) => {
	const navigate = useNavigate();
	const { data } = useSetup();
	const profile = data?.profile;
	const services = data?.services.preview ?? [];

	return (
		<>
			<PageBanner
				title={ __( 'Book an appointment', 'solo-booking' ) }
				subtitle={ profile?.business_name || profile?.owner_name }
			/>
			<div className="border-y border-line">
				{ services.length ? (
					services.map( service => (
						<div
							key={ service.id }
							className="flex min-h-[54px] items-center justify-between gap-3 border-t border-line py-[11px] first:border-t-0"
						>
							<span>
								<b className="text-body font-[615]">{ service.name }</b>
								<small className="mt-1 block text-ui text-muted">
									{ formatDuration( service.duration ) }
								</small>
							</span>
							<b className="text-body font-[615]">
								{ service.price > 0 ? formatMoney( service.price ) : __( 'Free', 'solo-booking' ) }
							</b>
						</div>
					) )
				) : (
					<p className="py-3 text-body text-muted">
						{ __( 'Active services will appear here once you add one.', 'solo-booking' ) }
					</p>
				) }
			</div>
			<Button
				variant="plain"
				className="justify-self-start"
				trailingIcon="arrowRight"
				onClick={ () => {
					onClose();
					navigate( SETTINGS_BOOKING_FORM );
				} }
			>
				<Icon name="eye" size={ 16 } />
				{ __( 'Choose a form design', 'solo-booking' ) }
			</Button>
			<Actions>
				<Button icon="arrowLeft" onClick={ () => onView( 'manage' ) }>
					{ __( 'Manage page', 'solo-booking' ) }
				</Button>
				<Button variant="primary" icon="check" onClick={ onClose }>
					{ __( 'Done', 'solo-booking' ) }
				</Button>
			</Actions>
		</>
	);
};

export default PreviewView;
