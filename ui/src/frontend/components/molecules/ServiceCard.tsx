import type { ServiceOption } from '../../types';
import { formatDuration, priceLabel } from '../../flow/format';
import Icon from '../atoms/Icon';
import ServiceMark, { markIndexes } from '../atoms/ServiceMark';

interface Props {
	service: ServiceOption;
	markStyle: 'geometric' | 'botanical';
	arrow: 'next' | 'arrow';
	onChoose: () => void;
}

export default function ServiceCard( { service, markStyle, arrow, onChoose }: Props ) {
	return (
		<button
			type="button"
			className={ `service tone${ markIndexes( service ).tone }` }
			data-service={ service.id }
			onClick={ onChoose }
		>
			<ServiceMark service={ service } style={ markStyle } />
			<span className="service-copy">
				<b>{ service.name }</b>
				{ service.description && <span className="desc">{ service.description }</span> }
				<span className="facts">
					<Icon name="clock" />
					{ formatDuration( service.duration ) }
					<i />
					<strong>{ priceLabel( service.price ) }</strong>
				</span>
			</span>
			<span className="go">
				<Icon name={ arrow } />
			</span>
		</button>
	);
}
