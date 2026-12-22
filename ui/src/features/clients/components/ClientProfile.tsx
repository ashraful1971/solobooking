import type { Ref } from 'react';
import { __, sprintf } from '@wordpress/i18n';
import Avatar from '@/components/atoms/Avatar';
import Button from '@/components/atoms/Button';
import Panel from '@/components/atoms/Panel';
import Skeleton from '@/components/atoms/Skeleton';
import CopyField from '@/components/molecules/CopyField';
import { ErrorState } from '@/components/molecules/StateViews';
import type { Client, ClientProfile as Profile, ClientProfileBooking } from '@/types/api';
import { clientSince } from '../lib/clientSince';
import { recentVisits } from '../lib/timeline';
import ProfileVisit from './ProfileVisit';

interface ClientProfileProps {
	/** The list row, shown while the profile loads. */
	row: Client | undefined;
	profile: Profile | undefined;
	failed: boolean;
	today: string;
	viewAllRef: Ref< HTMLButtonElement >;
	onRetry: () => void;
	onBookAgain: () => void;
	onHistory: () => void;
	onOpenVisit: ( booking: ClientProfileBooking ) => void;
	onCopied: ( field: 'email' | 'phone' ) => void;
}

// Reference: design-concepts/coast-v8/clients.html (aside#profile) and clients.js (renderProfile).
const ClientProfile = ( {
	row,
	profile,
	failed,
	today,
	viewAllRef,
	onRetry,
	onBookAgain,
	onHistory,
	onOpenVisit,
	onCopied,
}: ClientProfileProps ) => {
	const client = profile?.client ?? row;
	const recent = profile ? recentVisits( profile.bookings ) : [];
	const loaded = profile !== undefined;

	const body = () => {
		if ( ! client ) {
			return null;
		}
		return (
			<div className="sb-cl-profile-body" key={ client.email.toLowerCase() }>
				<div className="sb-cl-actions">
					<div className="sb-cl-portrait">
						<Avatar name={ client.name } seed={ client.email.toLowerCase() } size="xl" />
					</div>
					<Button
						size="sm"
						icon="rebook"
						aria-disabled={ ! loaded }
						onClick={ () => loaded && onBookAgain() }
						className="mt-[10px] h-[33px] gap-[7px] rounded-[9px] px-3 text-[13px] text-rebook aria-disabled:cursor-not-allowed aria-disabled:opacity-55 max-wp:h-10"
					>
						{ __( 'Book again', 'solo-booking' ) }
					</Button>
				</div>
				<div aria-live="polite">
					<h2 className="sb-cl-name">{ client.name }</h2>
				</div>
				{ profile ? (
					<p className="sb-cl-since">{ clientSince( profile.client.first_booking, today ) }</p>
				) : (
					<Skeleton className="mt-2" width={ 150 } height={ 11 } />
				) }
				<div className="sb-cl-contact">
					<CopyField
						variant="row"
						icon="mail"
						value={ client.email }
						label={ __( 'Copy email', 'solo-booking' ) }
						onCopied={ () => onCopied( 'email' ) }
					/>
					{ client.phone && (
						<CopyField
							variant="row"
							icon="phone"
							value={ client.phone }
							label={ __( 'Copy phone number', 'solo-booking' ) }
							onCopied={ () => onCopied( 'phone' ) }
						/>
					) }
				</div>
				<div className="sb-cl-history-heading">
					<h3>
						{ sprintf(
							/* translators: %d: number of bookings */
							__( 'Bookings (%d)', 'solo-booking' ),
							client.bookings_count,
						) }
					</h3>
					<Button
						ref={ viewAllRef }
						variant="plain"
						trailingIcon="arrowRight"
						disabled={ ! loaded }
						onClick={ onHistory }
						className="-me-[5px] gap-[6px] text-[13px]"
					>
						{ __( 'View all', 'solo-booking' ) }
					</Button>
				</div>
				{ failed && ! profile && (
					<ErrorState
						title={ __( "Couldn't load this client", 'solo-booking' ) }
						message={ __( 'Check your connection and try again.', 'solo-booking' ) }
						onRetry={ onRetry }
					/>
				) }
				{ ! failed && ! profile && (
					<div aria-hidden="true" className="grid gap-5 py-3">
						{ [ 0, 1, 2 ].map( i => (
							<Skeleton key={ i } height={ 36 } radius={ 9 } />
						) ) }
					</div>
				) }
				{ profile && (
					<div className="sb-cl-recent">
						{ recent.map( booking => (
							<ProfileVisit
								key={ booking.id }
								booking={ booking }
								today={ today }
								onOpen={ onOpenVisit }
							/>
						) ) }
					</div>
				) }
			</div>
		);
	};

	return (
		<Panel
			as="aside"
			id="client-profile"
			padded={ false }
			aria-label={ __( 'Selected client', 'solo-booking' ) }
			className="sb-cl-profile"
			data-full={ recent.length === 3 || undefined }
		>
			<div aria-hidden="true" className="sb-cl-panorama sb-coast-art bg-surface-warm" />
			{ body() }
		</Panel>
	);
};

export default ClientProfile;
