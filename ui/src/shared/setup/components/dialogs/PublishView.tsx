import { useEffect, useRef } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import Notice from '@/components/molecules/Notice';
import { usePublishBookingPage } from '../../api';
import type { DialogView } from '../../context';
import type { PublishResult } from '../../types';
import { Actions, Fine, PageBanner } from './parts';

interface PublishViewProps {
	onView: ( view: DialogView ) => void;
	onBusy: ( busy: boolean ) => void;
	onPublished: ( result: PublishResult ) => void;
}

// Reference: design-concepts/coast-v8/admin.js (publish, createPage).
const PublishView = ( { onView, onBusy, onPublished }: PublishViewProps ) => {
	const publish = usePublishBookingPage();
	const retry = useRef< HTMLButtonElement >( null );

	useEffect( () => {
		onBusy( publish.isPending );
		return () => onBusy( false );
	}, [ publish.isPending ] ); // eslint-disable-line react-hooks/exhaustive-deps

	useEffect( () => {
		if ( publish.isError ) {
			retry.current?.focus();
		}
	}, [ publish.isError ] );

	let label = __( 'Create page', 'solo-booking' );
	if ( publish.isPending ) {
		label = __( 'Creating…', 'solo-booking' );
	} else if ( publish.isError ) {
		label = __( 'Try again', 'solo-booking' );
	}

	const confirm = () => {
		if ( publish.isPending ) {
			return;
		}
		onBusy( true );
		publish.mutate( undefined, { onSuccess: onPublished } );
	};

	return (
		<>
			<PageBanner
				title={ __( 'Book an appointment', 'solo-booking' ) }
				subtitle={ __( 'WordPress page · Booking form block', 'solo-booking' ) }
			/>
			<p className="text-body leading-[1.55]">
				{ __(
					'Solo Booking looks for an existing booking page first. If there isn’t one, it creates and publishes a new page.',
					'solo-booking',
				) }
			</p>
			<Fine>
				{ __(
					'This adds a published page to your WordPress site. You can edit or remove it later from Pages.',
					'solo-booking',
				) }
			</Fine>
			{ publish.isError && (
				<Notice tone="danger" live="assertive">
					{ __( 'We couldn’t create the page. Your setup is saved. Try again.', 'solo-booking' ) }
				</Notice>
			) }
			<Actions>
				<Button disabled={ publish.isPending } onClick={ () => onView( 'manage' ) }>
					{ __( 'Cancel', 'solo-booking' ) }
				</Button>
				<Button
					ref={ retry }
					variant="primary"
					icon="check"
					loading={ publish.isPending }
					onClick={ confirm }
				>
					{ label }
				</Button>
			</Actions>
		</>
	);
};

export default PublishView;
