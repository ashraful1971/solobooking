import type { ServiceOption } from '../../types';
import ServiceCard from '../molecules/ServiceCard';

interface Props {
	services: ServiceOption[];
	markStyle: 'geometric' | 'botanical';
	arrow: 'next' | 'arrow';
	onChoose: ( id: string ) => void;
}

export default function ServiceList( { services, markStyle, arrow, onChoose }: Props ) {
	return (
		<div className="services">
			{ services.map( service => (
				<ServiceCard
					key={ service.id }
					service={ service }
					markStyle={ markStyle }
					arrow={ arrow }
					onChoose={ () => onChoose( String( service.id ) ) }
				/>
			) ) }
		</div>
	);
}
