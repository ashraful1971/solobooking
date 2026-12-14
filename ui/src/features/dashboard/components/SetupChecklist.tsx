import { __ } from '@wordpress/i18n';
import { useNavigate } from 'react-router';
import Icon from '@/components/atoms/Icon';
import Spinner from '@/components/atoms/Spinner';
import { toast } from '@/components/ui/use-toast';
import type { SetupStatus } from '@/types/api';
import { useCreateBookingPage } from '../api';
import { getSetupSteps, type SetupStepKey } from '../setup';

const ROUTES: Record< SetupStepKey, string > = {
	service: '/booking_types',
	hours: '/settings?tab=availability',
	page: '',
	payments: '/settings?tab=payments',
};

const StepMark = ( { done }: { done: boolean } ) => (
	<span
		aria-hidden="true"
		style={ {
			width: 24,
			height: 24,
			borderRadius: 99,
			flexShrink: 0,
			display: 'flex',
			alignItems: 'center',
			justifyContent: 'center',
			background: done ? 'var(--sb-green)' : 'transparent',
			border: done ? 'none' : '2px solid var(--sb-border)',
		} }
	>
		{ done && <Icon name="check" size={ 13 } stroke="#fff" /> }
	</span>
);

const SetupChecklist = ( { setup }: { setup: SetupStatus } ) => {
	const navigate = useNavigate();
	const createPage = useCreateBookingPage();
	const steps = getSetupSteps( setup );
	const required = steps.filter( step => ! step.optional );
	const doneCount = required.filter( step => step.done ).length;

	const publish = () =>
		createPage.mutate( undefined, {
			onSuccess: () =>
				toast( {
					title: __( 'Your booking page is live', 'solo-booking' ),
					description: __( 'Share its link with your clients.', 'solo-booking' ),
				} ),
			onError: error =>
				toast( {
					title: __( 'Something went wrong', 'solo-booking' ),
					description: error.message,
				} ),
		} );

	const action = ( key: SetupStepKey ) => {
		if ( key === 'page' ) {
			return (
				<button
					type="button"
					className="sb-btn sb-btn-primary"
					disabled={ createPage.isPending }
					onClick={ publish }
				>
					{ createPage.isPending && <Spinner size={ 14 } color="#fff" /> }
					{ __( 'Create my booking page', 'solo-booking' ) }
				</button>
			);
		}
		return (
			<button
				type="button"
				className="sb-btn sb-btn-secondary"
				onClick={ () => navigate( ROUTES[ key ] ) }
			>
				{ key === 'payments'
					? __( 'Set up payments', 'solo-booking' )
					: __( 'Open', 'solo-booking' ) }
			</button>
		);
	};

	return (
		<section
			aria-labelledby="sb-setup-title"
			style={ {
				background: 'var(--sb-card)',
				borderRadius: 'var(--sb-radius)',
				border: '1px solid var(--sb-border)',
				boxShadow: 'var(--sb-shadow-sm)',
				padding: '20px 22px',
				marginBottom: 24,
			} }
		>
			<div
				style={ {
					display: 'flex',
					justifyContent: 'space-between',
					gap: 12,
					flexWrap: 'wrap',
					marginBottom: 6,
				} }
			>
				<h2 id="sb-setup-title" style={ { fontSize: 16, fontWeight: 700, margin: 0 } }>
					{ __( 'Get started', 'solo-booking' ) }
				</h2>
				<span style={ { fontSize: 12.5, color: 'var(--sb-muted)' } }>
					{ `${ doneCount } / ${ required.length }` }
				</span>
			</div>
			<p style={ { fontSize: 13.5, color: 'var(--sb-muted)', margin: '0 0 14px' } }>
				{ __( 'Three quick steps and you are ready to take bookings.', 'solo-booking' ) }
			</p>
			<ol
				style={ {
					listStyle: 'none',
					margin: 0,
					padding: 0,
					display: 'flex',
					flexDirection: 'column',
				} }
			>
				{ steps.map( step => (
					<li
						key={ step.key }
						style={ {
							display: 'flex',
							alignItems: 'center',
							gap: 12,
							flexWrap: 'wrap',
							padding: '12px 0',
							borderTop: '1px solid var(--sb-border)',
						} }
					>
						<StepMark done={ step.done } />
						<div style={ { flex: '1 1 200px', minWidth: 0 } }>
							<div style={ { fontWeight: 600, fontSize: 13.5 } }>{ step.title }</div>
							<div style={ { fontSize: 12.5, color: 'var(--sb-muted)' } }>{ step.description }</div>
						</div>
						{ ! step.done && action( step.key ) }
						{ step.done && step.key === 'page' && setup.booking_page_url && (
							<a
								className="sb-btn sb-btn-ghost"
								href={ setup.booking_page_url }
								target="_blank"
								rel="noreferrer"
							>
								{ __( 'View page', 'solo-booking' ) }
							</a>
						) }
					</li>
				) ) }
			</ol>
		</section>
	);
};

export default SetupChecklist;
