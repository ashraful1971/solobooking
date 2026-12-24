import { __ } from '@wordpress/i18n';

export default function HourCycleToggle( {
	hour12,
	onChange,
}: {
	hour12: boolean;
	onChange: ( hour12: boolean ) => void;
} ) {
	return (
		<div className="format" role="group" aria-label={ __( 'Time format', 'solo-booking' ) }>
			<button type="button" aria-pressed={ hour12 } onClick={ () => onChange( true ) }>
				{ __( '12h', 'solo-booking' ) }
			</button>
			<button type="button" aria-pressed={ ! hour12 } onClick={ () => onChange( false ) }>
				{ __( '24h', 'solo-booking' ) }
			</button>
		</div>
	);
}
