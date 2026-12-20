import { __ } from '@wordpress/i18n';
import { useNavigate } from 'react-router';
import Button from '@/components/atoms/Button';
import CopyField from '@/components/molecules/CopyField';
import { toast } from '@/components/ui/use-toast';
import { useSetup } from '../../api';
import { SETTINGS_BOOKING_FORM } from '../../lib/steps';
import type { DialogView } from '../../context';
import LinkRow from '../LinkRow';
import { Actions, Fine, NewTabLink, PageBanner } from './parts';

interface ManageViewProps {
	selectLink: boolean;
	onView: ( view: DialogView ) => void;
	onClose: () => void;
}

const ManageView = ( { selectLink, onView, onClose }: ManageViewProps ) => {
	const navigate = useNavigate();
	const { data } = useSetup();
	const page = data?.booking_page ?? null;

	return (
		<>
			<PageBanner
				title={ page?.title ?? __( 'Book an appointment', 'solo-booking' ) }
				published={ Boolean( page ) }
			/>
			{ page ? (
				<>
					<b className="text-ui font-[580]">{ __( 'Booking link', 'solo-booking' ) }</b>
					<div className="-my-[5px]">
						<CopyField
							value={ page.url }
							label={ __( 'Booking link', 'solo-booking' ) }
							selectOnMount={ selectLink }
							onCopied={ () => toast( { title: __( 'Booking link copied', 'solo-booking' ) } ) }
						/>
					</div>
				</>
			) : (
				<p className="text-body leading-[1.55]">
					{ __(
						'Create a WordPress page for your booking form, or add it to a page you already have.',
						'solo-booking',
					) }
				</p>
			) }
			<Actions>
				{ page ? (
					<NewTabLink icon="eye" href={ page.url }>
						{ __( 'Preview page', 'solo-booking' ) }
					</NewTabLink>
				) : (
					<Button icon="eye" onClick={ () => onView( 'preview' ) }>
						{ __( 'Preview page', 'solo-booking' ) }
					</Button>
				) }
				{ page?.edit_url && (
					<NewTabLink icon="edit" href={ page.edit_url }>
						{ __( 'Edit page', 'solo-booking' ) }
					</NewTabLink>
				) }
				{ ! page && (
					<Button variant="primary" icon="plus" onClick={ () => onView( 'publish' ) }>
						{ __( 'Create page', 'solo-booking' ) }
					</Button>
				) }
			</Actions>
			{ page && (
				<Fine>
					{ __(
						'Your clients book from this page. Edit it in WordPress any time.',
						'solo-booking',
					) }
				</Fine>
			) }
			<LinkRow
				icon="code"
				title={ __( 'Add to an existing page', 'solo-booking' ) }
				description={ __( 'Use a WordPress block or copy the shortcode.', 'solo-booking' ) }
				onClick={ () => onView( 'embed' ) }
			/>
			<LinkRow
				icon="list"
				title={ __( 'Booking form settings', 'solo-booking' ) }
				description={ __( 'Choose a form design and confirmation message.', 'solo-booking' ) }
				onClick={ () => {
					onClose();
					navigate( SETTINGS_BOOKING_FORM );
				} }
			/>
		</>
	);
};

export default ManageView;
