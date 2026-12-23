import { __, sprintf } from '@wordpress/i18n';
import type { ServiceOption } from '../types';
import type { DesignSpec } from '../designs/types';
import Heading from '../components/molecules/Heading';
import ServiceList from '../components/organisms/ServiceList';

interface Props {
	design: DesignSpec;
	services: ServiceOption[];
	ownerName: string;
	onChoose: ( id: string ) => void;
}

export default function ServicesView( { design, services, ownerName, onChoose }: Props ) {
	return (
		<>
			<div className="section">
				<Heading>{ design.servicesHeading() }</Heading>
			</div>
			{ design.id === 'bloom' && ownerName && (
				<p className="by">
					{ sprintf(
						/* translators: %s: the owner's name */
						__( 'With %s', 'solo-booking' ),
						ownerName,
					) }
				</p>
			) }
			<ServiceList
				services={ services }
				markStyle={ design.markStyle }
				arrow={ design.serviceArrow }
				onChoose={ onChoose }
			/>
		</>
	);
}
