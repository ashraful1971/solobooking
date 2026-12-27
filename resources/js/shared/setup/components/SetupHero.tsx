import { __ } from '@wordpress/i18n';
import { useNavigate } from 'react-router';
import Button from '@/components/atoms/Button';
import Icon from '@/components/atoms/Icon';
import Panel from '@/components/atoms/Panel';
import ArtBanner from '@/components/molecules/ArtBanner';
import { useBookingPageDialogs } from '../context';
import type { OwnerState, StepKey } from '../lib/ownerState';
import { STEP_ROUTES, paymentStatusText, progressText, stepCopy } from '../lib/steps';
import type { SetupStatus } from '../types';
import ProgressSegments from './ProgressSegments';
import StepRow from './StepRow';

interface SetupHeroProps {
	setup: SetupStatus;
	state: OwnerState;
}

// Reference: design-concepts/coast-v8/admin.js (openingSteps), admin.css (.launch), first-setup.png.
const SetupHero = ( { setup, state }: SetupHeroProps ) => {
	const navigate = useNavigate();
	const dialogs = useBookingPageDialogs();
	const payments = paymentStatusText( setup );

	const run = ( key: StepKey ) => {
		if ( key === 'publish' ) {
			dialogs.open( setup.has_booking_page ? 'manage' : 'publish' );
		} else {
			navigate( STEP_ROUTES[ key ] );
		}
	};

	return (
		<Panel padded={ false } aria-labelledby="sb-setup-title" className="min-w-0">
			<ArtBanner>
				<span className="flex items-center gap-[7px] text-ui font-[595] text-warning-fg">
					<Icon name="sparkle" size={ 16 } />
					{ __( 'Getting started', 'solo-booking' ) }
				</span>
				<h2
					id="sb-setup-title"
					className="mt-2 font-editorial max-[761px]:max-w-[70%] text-[clamp(24px,2.1vw,32px)] leading-[1.27] font-medium tracking-[-0.045em] text-hero-title"
				>
					{ __( 'Let’s open your calendar', 'solo-booking' ) }
				</h2>
				<p className="mt-[14px] text-ui text-muted">
					{ progressText( state.doneCount, state.total ) }
				</p>
				<ProgressSegments total={ state.total } done={ state.doneCount } />
			</ArtBanner>
			<ol className="px-8 py-1 max-[1181px]:px-5 max-[1181px]:py-[2px]">
				{ state.steps.map( ( step, index ) => {
					const copy = stepCopy( step.key, setup );
					return (
						<StepRow
							key={ step.key }
							index={ index }
							stepKey={ step.key }
							title={ copy.title }
							description={ copy.description }
							action={ copy.action }
							done={ step.done }
							current={ step.key === state.nextStep }
							locked={ ! step.done && ! step.enabled }
							onAction={ () => run( step.key ) }
						/>
					);
				} ) }
			</ol>
			{ ! setup.payments_blocked && (
				<div className="flex items-center gap-[10px] border-t border-line bg-surface-sunken px-8 py-[21px] text-ui text-ink-soft short:py-[17px] max-[1181px]:px-[21px] max-[761px]:flex-wrap">
					<Icon name="card" size={ 16 } />
					<span>{ payments.text }</span>
					<Button
						variant="plain"
						className="ms-auto max-[761px]:ms-0"
						onClick={ () => navigate( STEP_ROUTES.payments ) }
					>
						{ payments.action }
					</Button>
				</div>
			) }
		</Panel>
	);
};

export default SetupHero;
