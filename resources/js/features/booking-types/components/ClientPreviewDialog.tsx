import { useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import Icon from '@/components/atoms/Icon';
import Skeleton from '@/components/atoms/Skeleton';
import ArtBanner from '@/components/molecules/ArtBanner';
import { EmptyState, ErrorState } from '@/components/molecules/StateViews';
import Dialog from '@/components/organisms/Dialog';
import { cn } from '@/lib/utils';
import { useServicePreview } from '../api';
import { depositBreakdown, depositLabel, durationLabel } from '../lib/pricing';
import { priceLabel } from '@/shared/booking-editor';

interface ClientPreviewDialogProps {
	onClose: () => void;
	onCloseAutoFocus?: ( event: Event ) => void;
}

// Reference: design-concepts/coast-v8/services.html (#preview-dialog) and services.js (renderPreview).
const ClientPreviewDialog = ( { onClose, onCloseAutoFocus }: ClientPreviewDialogProps ) => {
	const { data, isPending, isError, error, refetch } = useServicePreview( true );
	const [ openId, setOpenId ] = useState< number | null >( null );
	const owner = ( data?.context.owner_name ?? '' ).trim().split( /\s+/ )[ 0 ];

	const body = () => {
		if ( isPending ) {
			return (
				<div className="grid gap-2" aria-busy="true">
					{ [ 0, 1, 2 ].map( row => (
						<Skeleton key={ row } width="100%" height={ 52 } radius={ 12 } />
					) ) }
				</div>
			);
		}
		if ( isError ) {
			return (
				<ErrorState
					title={ __( "Couldn't load services", 'solo-booking' ) }
					message={ error.message }
					onRetry={ refetch }
				/>
			);
		}
		if ( data.results.length === 0 ) {
			return (
				<EmptyState
					icon="layers"
					title={ __( 'No services are available to book.', 'solo-booking' ) }
					description={ __( 'Turn a service on to show it here.', 'solo-booking' ) }
				/>
			);
		}
		return (
			<ul className="m-0 grid list-none gap-2 p-0">
				{ data.results.map( service => {
					const expanded = openId === service.id;
					const hasDeposit = depositBreakdown( service ).deposit > 0;
					return (
						<li
							key={ service.id }
							className="overflow-hidden rounded-tile border border-line bg-surface"
						>
							<button
								type="button"
								aria-expanded={ expanded }
								onClick={ () => setOpenId( expanded ? null : service.id ) }
								className="flex w-full items-center gap-3 px-[14px] py-3 text-start text-body focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
							>
								<b className="min-w-0 flex-1 truncate font-[600]">{ service.name }</b>
								<span className="text-muted">{ durationLabel( service.duration ) }</span>
								<span className="font-[590]">{ priceLabel( service.price ) }</span>
								<Icon
									name="chevronDown"
									size={ 15 }
									className={ cn(
										'text-muted transition-transform duration-[180ms]',
										expanded && 'rotate-180',
									) }
								/>
							</button>
							{ expanded && (
								<div className="border-t border-row-divider px-[14px] py-3 text-ui leading-[1.55] text-detail">
									{ service.description && (
										<p className="m-0 whitespace-pre-line [overflow-wrap:anywhere]">
											{ service.description }
										</p>
									) }
									{ hasDeposit && (
										<p className="m-0 mt-2 font-[560] text-ink">
											{ sprintf(
												/* translators: %s: deposit amount or percentage */
												__( '%s deposit at booking', 'solo-booking' ),
												depositLabel( service ),
											) }
										</p>
									) }
									{ !! service.questions?.length && (
										<div className="mt-2">
											<b className="font-[560] text-ink">
												{ __( 'Asked when booking', 'solo-booking' ) }
											</b>
											<ul className="m-0 mt-1 list-disc ps-5">
												{ service.questions.map( question => (
													<li key={ question.id } className="[overflow-wrap:anywhere]">
														{ question.label }
														{ ! question.required && ` ${ __( '(optional)', 'solo-booking' ) }` }
													</li>
												) ) }
											</ul>
										</div>
									) }
								</div>
							) }
						</li>
					);
				} ) }
			</ul>
		);
	};

	return (
		<Dialog
			open
			size="md"
			title={ __( 'Client preview', 'solo-booking' ) }
			onOpenChange={ open => ! open && onClose() }
			onCloseAutoFocus={ onCloseAutoFocus }
		>
			<div className="grid gap-4">
				<ArtBanner size="sm">
					<b className="font-editorial text-[22px] font-medium tracking-[-0.03em] text-hero-title">
						{ __( 'Choose a service', 'solo-booking' ) }
					</b>
					{ owner && (
						<span className="mt-1 text-body text-detail">
							{ sprintf(
								/* translators: %s: the owner's first name */
								__( 'with %s', 'solo-booking' ),
								owner,
							) }
						</span>
					) }
				</ArtBanner>
				{ body() }
				<p className="m-0 text-caption text-muted">
					{ __( 'Preview only. Bookings are disabled.', 'solo-booking' ) }
				</p>
			</div>
		</Dialog>
	);
};

export default ClientPreviewDialog;
