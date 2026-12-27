import { __, sprintf } from '@wordpress/i18n';
import type { VisitorConfig } from '../config';
import type { DesignSpec } from '../designs/types';
import type { BookingFlow } from '../hooks/useBookingFlow';
import { formatDuration, priceLabel } from '../flow/format';
import { firstName } from '../flow/owner';
import { customerTimeZone } from '../lib/timezone';
import Button from '../components/atoms/Button';
import Icon from '../components/atoms/Icon';
import ServiceMark from '../components/atoms/ServiceMark';
import Heading from '../components/molecules/Heading';
import InfoNotice from '../components/molecules/InfoNotice';
import MessageState from '../components/molecules/MessageState';
import SchedulePicker from '../components/organisms/SchedulePicker';

interface Props {
	design: DesignSpec;
	config: VisitorConfig;
	flow: BookingFlow;
}

export default function TimeView( { design, config, flow }: Props ) {
	const { state, service, dispatch, availability, byDate } = flow;
	const many = state.services.length > 1;
	const openServices = () => dispatch( { type: 'OPEN_SERVICES' } );
	if ( ! service ) {
		return null;
	}
	const contact = firstName( config.ownerName ) || config.businessName;

	const bar = design.id === 'tempo' && (
		<div className="choose-bar">
			<ServiceMark service={ service } style="geometric" />
			<span>
				<b>{ service.name }</b>
				<small>
					{ formatDuration( service.duration ) } · { priceLabel( service.price ) }
				</small>
			</span>
			{ many && (
				<button type="button" className="change" onClick={ openServices }>
					{ __( 'Change', 'solo-booking' ) }
					<Icon name="down" />
				</button>
			) }
		</div>
	);

	let body;
	if ( flow.blocked || ( ! state.date && availability.exhausted && ! availability.isLoading ) ) {
		body = (
			<MessageState
				title={
					flow.blocked
						? __( 'Online booking is unavailable', 'solo-booking' )
						: __( 'No times available', 'solo-booking' )
				}
				text={ sprintf(
					/* translators: %s: the owner's first name or the business name */
					__( 'Contact %s to arrange a time.', 'solo-booking' ),
					contact,
				) }
			>
				{ config.businessEmail && (
					<a href={ `mailto:${ config.businessEmail }` }>{ config.businessEmail }</a>
				) }
				{ many && (
					<Button variant="back" onClick={ openServices }>
						<Icon name="back" />
						{ __( 'Other services', 'solo-booking' ) }
					</Button>
				) }
			</MessageState>
		);
	} else if ( availability.isError ) {
		body = (
			<MessageState
				title={ __( 'Couldn’t load times', 'solo-booking' ) }
				text={ __( 'Check your connection and try again.', 'solo-booking' ) }
			>
				<Button variant="primary" onClick={ availability.retry }>
					{ __( 'Try again', 'solo-booking' ) }
				</Button>
			</MessageState>
		);
	} else if ( ! state.date ) {
		body = (
			<div className="skeleton times" role="status">
				<span className="label">{ __( 'Loading times…', 'solo-booking' ) }</span>
				<div />
				<div />
			</div>
		);
	} else {
		body = (
			<>
				{ state.notice && <InfoNotice text={ state.notice } /> }
				<SchedulePicker
					variant={ design.schedule }
					date={ state.date }
					byDate={ byDate }
					zone={ state.zone }
					businessTz={ config.businessTz }
					browserTz={ customerTimeZone() }
					hour12={ state.hour12 }
					weekStart={ config.weekStart }
					onPickDate={ date => dispatch( { type: 'PICK_DATE', date } ) }
					onPickSlot={ ( slot, date ) => dispatch( { type: 'PICK_SLOT', slot, date } ) }
					onZone={ flow.setZone }
					onHour12={ hour12 => dispatch( { type: 'SET_HOUR12', hour12 } ) }
					footer={
						design.id === 'bloom' &&
						many && (
							<Button variant="back" onClick={ openServices }>
								<Icon name="back" />
								{ __( 'Services', 'solo-booking' ) }
							</Button>
						)
					}
				/>
			</>
		);
	}

	return (
		<>
			<div className="section">
				<Heading>{ design.timeHeading() }</Heading>
			</div>
			{ bar }
			{ body }
		</>
	);
}
