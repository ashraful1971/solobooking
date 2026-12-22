import { __ } from '@wordpress/i18n';
import { Fragment } from '@wordpress/element';
import Icon from '../atoms/Icon';

interface Props {
	current: 0 | 1 | 2;
	canGoBack: boolean;
	canChangeService: boolean;
	onServices: () => void;
	onTime: () => void;
}

export default function StepProgress( {
	current,
	canGoBack,
	canChangeService,
	onServices,
	onTime,
}: Props ) {
	const labels = [
		__( 'Service', 'solo-booking' ),
		__( 'Date & time', 'solo-booking' ),
		__( 'Your details', 'solo-booking' ),
	];
	return (
		<nav aria-label={ __( 'Booking progress', 'solo-booking' ) } className="steps">
			{ labels.map( ( label, index ) => {
				const content = (
					<>
						<i>{ index < current ? <Icon name="check" /> : index + 1 }</i>
						{ label }
					</>
				);
				const done = index < current;
				const clickable = done && canGoBack && ( index > 0 || canChangeService );
				let item;
				if ( clickable ) {
					item = (
						<button type="button" className="done" onClick={ index ? onTime : onServices }>
							{ content }
						</button>
					);
				} else {
					item = (
						<span
							aria-current={ index === current ? 'step' : undefined }
							className={ done ? 'done' : undefined }
						>
							{ content }
						</span>
					);
				}
				return (
					<Fragment key={ label }>
						{ index > 0 && <em /> }
						{ item }
					</Fragment>
				);
			} ) }
		</nav>
	);
}
