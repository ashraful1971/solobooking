import { __ } from '@wordpress/i18n';

const WeekLegend = () => (
	<div className="sb-bk-key">
		<span data-kind="approved">{ __( 'Booked', 'solo-booking' ) }</span>
		<span data-kind="pending">{ __( 'Pending', 'solo-booking' ) }</span>
		<span data-kind="buffer">{ __( 'Buffer', 'solo-booking' ) }</span>
	</div>
);

export default WeekLegend;
