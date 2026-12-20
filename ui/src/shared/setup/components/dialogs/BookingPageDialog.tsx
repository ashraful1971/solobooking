import type { MutableRefObject } from 'react';
import { __ } from '@wordpress/i18n';
import Dialog from '@/components/organisms/Dialog';
import type { DialogView } from '../../context';
import type { PublishResult } from '../../types';
import ManageView from './ManageView';
import PreviewView from './PreviewView';
import PublishView from './PublishView';
import CreatedView from './CreatedView';
import EmbedView from './EmbedView';

interface BookingPageDialogProps {
	view: DialogView | null;
	selectLink: boolean;
	result: PublishResult | null;
	busy: boolean;
	opener: MutableRefObject< Element | null >;
	onView: ( view: DialogView ) => void;
	onBusy: ( busy: boolean ) => void;
	onPublished: ( result: PublishResult ) => void;
	onClose: () => void;
}

const titleFor = ( view: DialogView, result: PublishResult | null ): string => {
	switch ( view ) {
		case 'manage':
			return __( 'Booking page', 'solo-booking' );
		case 'preview':
			return __( 'Page preview', 'solo-booking' );
		case 'publish':
			return __( 'Create your booking page?', 'solo-booking' );
		case 'created':
			return result && ! result.created
				? __( 'Booking page found', 'solo-booking' )
				: __( 'Booking page created', 'solo-booking' );
		default:
			return __( 'Add your booking form', 'solo-booking' );
	}
};

// Reference: design-concepts/coast-v8/admin.js (modal views) and admin.css (.page-dialog).
const BookingPageDialog = ( {
	view,
	selectLink,
	result,
	busy,
	opener,
	onView,
	onBusy,
	onPublished,
	onClose,
}: BookingPageDialogProps ) => {
	if ( ! view ) {
		return null;
	}
	const title = titleFor( view, result );

	return (
		<Dialog
			open
			size="md"
			title={ title }
			// A publish in flight must finish so its outcome is never lost.
			onOpenChange={ next => ! next && ! busy && onClose() }
			onCloseAutoFocus={ event => {
				event.preventDefault();
				const target = opener.current?.isConnected
					? ( opener.current as HTMLElement )
					: document.querySelector< HTMLElement >( '#solo-booking h1' );
				target?.focus();
			} }
		>
			<p role="status" className="sr-only">
				{ title }
			</p>
			<div className="grid gap-[14px] [overflow-wrap:anywhere]">
				{ view === 'manage' && (
					<ManageView selectLink={ selectLink } onView={ onView } onClose={ onClose } />
				) }
				{ view === 'preview' && <PreviewView onView={ onView } onClose={ onClose } /> }
				{ view === 'publish' && (
					<PublishView onView={ onView } onBusy={ onBusy } onPublished={ onPublished } />
				) }
				{ view === 'created' && result && (
					<CreatedView result={ result } onView={ onView } onClose={ onClose } />
				) }
				{ view === 'embed' && <EmbedView onView={ onView } onClose={ onClose } /> }
			</div>
		</Dialog>
	);
};

export default BookingPageDialog;
