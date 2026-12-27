import { axisLabel, axisLabels, type Scale } from '../lib/timeline';

const TimelineAxis = ( { scale }: { scale: Scale } ) => (
	<div className="sb-bk-track sb-bk-axis" aria-hidden="true">
		<span />
		<span>
			{ axisLabels( scale ).map( minutes => (
				<span key={ minutes }>{ axisLabel( minutes ) }</span>
			) ) }
		</span>
	</div>
);

export default TimelineAxis;
