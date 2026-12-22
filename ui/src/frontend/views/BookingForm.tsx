import { useRef, useState } from '@wordpress/element';
import type { VisitorConfig } from '../config';
import { DESIGNS } from '../designs';
import FinishedShell from '../designs/FinishedShell';
import { bookHeadingParts } from '../flow/owner';
import { useBookingFlow } from '../hooks/useBookingFlow';
import { useStepFocus } from '../hooks/useStepFocus';
import StepProgress from '../components/molecules/StepProgress';
import Summary from '../components/molecules/Summary';
import CardView from './CardView';
import ConfirmationScreen from './ConfirmationScreen';
import DetailsView from './DetailsView';
import ManageBooking from './ManageBooking';
import ServicesView from './ServicesView';
import { LoadErrorView, LoadingView, NoServicesView } from './StateViews';
import TimeView from './TimeView';

interface Props {
	config: VisitorConfig;
	zone: string;
	hour12: boolean;
}

const FINISHED = [ 'success', 'processing', 'failed' ];

export default function BookingForm( { config, zone, hour12 }: Props ) {
	const design = DESIGNS[ config.design ];
	const flow = useBookingFlow( {
		config,
		opensOnFirstService: design.opensOnFirstService,
		zone,
		hour12,
	} );
	const { state, service, dispatch } = flow;
	const [ managing, setManaging ] = useState( false );
	const app = useRef< HTMLDivElement >( null );
	const finished = FINISHED.includes( state.step ) || managing;
	const flowing = useStepFocus( app, `${ state.step }:${ managing }` );

	let view;
	switch ( state.step ) {
		case 'loading':
			view = <LoadingView />;
			break;
		case 'loadError':
			view = <LoadErrorView onRetry={ flow.retryServices } />;
			break;
		case 'noServices':
			view = <NoServicesView email={ config.businessEmail } name={ config.businessName } />;
			break;
		case 'services':
			view = (
				<ServicesView
					design={ design }
					services={ state.services }
					ownerName={ config.ownerName }
					onChoose={ id => dispatch( { type: 'CHOOSE_SERVICE', id } ) }
				/>
			);
			break;
		case 'time':
			view = <TimeView design={ design } config={ config } flow={ flow } />;
			break;
		case 'details':
			view = <DetailsView flow={ flow } />;
			break;
		case 'card':
		case 'confirming':
			view = <CardView design={ design } flow={ flow } config={ config } />;
			break;
		default:
			view =
				managing && state.booking ? (
					<ManageBooking
						token={ state.booking.manage_token }
						hour12={ state.hour12 }
						onBack={ () => setManaging( false ) }
						onRestart={ () => {
							setManaging( false );
							dispatch( { type: 'RESTART' } );
						} }
					/>
				) : (
					<ConfirmationScreen
						flow={ flow }
						config={ config }
						onManage={ () => setManaging( true ) }
					/>
				);
	}

	const heading = bookHeadingParts( config.ownerName );
	const many = state.services.length > 1;
	const editable = state.step === 'time' || state.step === 'details';
	const summary = service && (
		<Summary
			service={ service }
			slot={ state.slot }
			zone={ state.zone }
			businessTz={ config.businessTz }
			hour12={ state.hour12 }
			onChangeService={ editable && many ? () => dispatch( { type: 'OPEN_SERVICES' } ) : undefined }
			onChangeTime={ editable ? () => dispatch( { type: 'OPEN_TIME' } ) : undefined }
		/>
	);
	const showCompact =
		!! service && ! finished && ( design.id !== 'tempo' || state.step !== 'time' );
	const stepIndex = { services: 0, time: 1 }[ state.step as 'services' | 'time' ] ?? 2;
	const showSteps =
		design.showSteps &&
		many &&
		! finished &&
		! [ 'loading', 'loadError', 'noServices' ].includes( state.step );

	const Shell = finished ? FinishedShell : design.Shell;
	const classes = [
		'app',
		design.id,
		state.step === 'time' ? 'picking' : '',
		state.step === 'services' ? 'listing' : '',
		finished ? 'finished' : '',
		flowing ? 'flowing' : '',
	]
		.filter( Boolean )
		.join( ' ' );

	return (
		<div ref={ app } className={ classes } data-step={ managing ? 'manage' : state.step }>
			<Shell
				config={ config }
				side={
					<>
						<div className="intro">
							<h1>
								{ heading[ 0 ] }
								{ heading[ 1 ] && <br /> }
								{ heading[ 1 ] && ` ${ heading[ 1 ] }${ heading[ 2 ] }` }
							</h1>
							{ ! service && config.bio && <p>{ config.bio }</p> }
						</div>
						{ summary }
					</>
				}
				steps={
					showSteps && (
						<StepProgress
							current={ stepIndex as 0 | 1 | 2 }
							canGoBack={
								state.step !== 'card' && state.step !== 'confirming' && ! state.submitting
							}
							canChangeService={ many }
							onServices={ () => dispatch( { type: 'OPEN_SERVICES' } ) }
							onTime={ () => dispatch( { type: 'OPEN_TIME' } ) }
						/>
					)
				}
				compact={ showCompact && <div className="compact">{ summary }</div> }
			>
				<div className="view" key={ `${ state.step }:${ managing }` }>
					{ view }
				</div>
			</Shell>
		</div>
	);
}
