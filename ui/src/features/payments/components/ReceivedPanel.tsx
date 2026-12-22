import { __, _n, sprintf } from '@wordpress/i18n';
import Panel from '@/components/atoms/Panel';
import { formatMoney } from '@/lib/money';
import type { PaymentMethodKey, PaymentSummary } from '@/types/api';
import { axisLabels, chartHint } from '../lib/chart';
import type { DateBucket } from '../lib/filters';
import ActivityChart from './ActivityChart';
import MethodList from './MethodList';

interface ReceivedPanelProps {
	summary: PaymentSummary;
	bucket: DateBucket | null;
	method: PaymentMethodKey | '';
	onBucket: ( bucket: DateBucket ) => void;
	onMethod: ( method: PaymentMethodKey ) => void;
}

export const countText = ( count: number ): string =>
	sprintf(
		/* translators: %d: number of payments */
		_n( '%d payment', '%d payments', count, 'solo-booking' ),
		count,
	);

// Reference: design-concepts/coast-v8/payments.html (.collection) and payments.js (renderSummary).
const ReceivedPanel = ( { summary, bucket, method, onBucket, onMethod }: ReceivedPanelProps ) => {
	const { period, chart } = summary;
	const axis = axisLabels( period.start, period.days, chart.buckets );
	return (
		<Panel
			as="aside"
			padded={ false }
			aria-label={ __( 'Payments received', 'solo-booking' ) }
			className="sb-pay-received"
		>
			<div className="sb-pay-art">
				<h2>{ __( 'Payments received', 'solo-booking' ) }</h2>
				<strong>{ formatMoney( summary.received.amount ) }</strong>
				<p>{ countText( summary.received.count ) }</p>
			</div>
			<div className="sb-pay-activity">
				<div className="flex items-center justify-between gap-3">
					<h3>{ __( 'Activity', 'solo-booking' ) }</h3>
					<span className="sb-pay-hint">{ chartHint( chart.step ) }</span>
				</div>
				<ActivityChart
					key={ `${ period.start }:${ period.end }` }
					buckets={ chart.buckets }
					selected={ bucket }
					onSelect={ onBucket }
				/>
				<div className="sb-pay-axis" data-short={ period.days < 5 } aria-hidden="true">
					{ axis.map( ( label, index ) => (
						<span key={ index }>{ label }</span>
					) ) }
				</div>
				<MethodList methods={ summary.methods } selected={ method } onSelect={ onMethod } />
			</div>
		</Panel>
	);
};

export default ReceivedPanel;
