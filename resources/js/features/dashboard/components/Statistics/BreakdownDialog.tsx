import { __ } from '@wordpress/i18n';
import { Link } from 'react-router';
import Button from '@/components/atoms/Button';
import Dialog from '@/components/organisms/Dialog';
import { formatDate } from '@/lib/format';
import { formatMoney } from '@/lib/money';
import type { StatisticsData, StatisticsQuery } from '../../types';
import { dateSpan, paramsFromQuery } from '../../lib/period';
import { noonOf } from '../../lib/time';

interface BreakdownDialogProps {
	open: boolean;
	onOpenChange: ( open: boolean ) => void;
	query: StatisticsQuery;
	data: StatisticsData;
	title: string;
}

// Reference: design-concepts/coast-v8/style.css (.report); statistics.js showBreakdown.
const BreakdownDialog = ( { open, onOpenChange, query, data, title }: BreakdownDialogProps ) => {
	const params = new URLSearchParams( paramsFromQuery( query ) );
	params.set( 'range', query.range );
	return (
		<Dialog
			open={ open }
			onOpenChange={ onOpenChange }
			title={ title }
			description={ dateSpan( data.period.start, data.period.end ) }
			footer={
				<Button asChild variant="plain">
					<Link to={ `/payments?${ params.toString() }` }>
						{ __( 'Open payments', 'solo-booking' ) }
					</Link>
				</Button>
			}
		>
			<div className="max-h-[50vh] overflow-auto" tabIndex={ 0 }>
				<table className="w-full border-collapse text-end text-ui tabular-nums">
					<thead className="text-xs text-muted">
						<tr>
							<th
								scope="col"
								className="border-b border-line-heading px-1 py-[10px] text-start font-[500]"
							>
								{ __( 'Day', 'solo-booking' ) }
							</th>
							<th scope="col" className="border-b border-line-heading px-1 py-[10px] font-[500]">
								{ __( 'New bookings', 'solo-booking' ) }
							</th>
							<th scope="col" className="border-b border-line-heading px-1 py-[10px] font-[500]">
								{ __( 'Received', 'solo-booking' ) }
							</th>
						</tr>
					</thead>
					<tbody>
						{ data.days.map( day => (
							<tr key={ day.date } className="hover:bg-surface-highlight">
								<th
									scope="row"
									className="border-b border-line-heading px-1 py-[10px] text-start font-[500]"
								>
									{ formatDate( noonOf( day.date ), {
										weekday: 'short',
										month: 'short',
										day: 'numeric',
									} ) }
								</th>
								<td className="border-b border-line-heading px-1 py-[10px]">{ day.bookings }</td>
								<td className="border-b border-line-heading px-1 py-[10px]">
									{ formatMoney( day.received ) }
								</td>
							</tr>
						) ) }
					</tbody>
					<tfoot className="font-[660] text-accent">
						<tr>
							<th scope="row" className="bg-report-foot px-1 py-[10px] text-start font-[660]">
								{ __( 'Total', 'solo-booking' ) }
							</th>
							<td className="bg-report-foot px-1 py-[10px]">{ data.totals.bookings }</td>
							<td className="bg-report-foot px-1 py-[10px]">
								{ formatMoney( data.totals.received ) }
							</td>
						</tr>
					</tfoot>
				</table>
			</div>
			<small className="mt-[15px] block text-sm text-muted">
				{ __(
					'Bookings count when created. Payments count when received, after refunds.',
					'solo-booking',
				) }
			</small>
		</Dialog>
	);
};

export default BreakdownDialog;
