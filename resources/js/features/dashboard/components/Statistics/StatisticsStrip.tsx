import { useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import Icon from '@/components/atoms/Icon';
import Panel from '@/components/atoms/Panel';
import Menu from '@/components/molecules/Menu';
import Skeleton from '@/components/atoms/Skeleton';
import { formatMoney } from '@/lib/money';
import { cn } from '@/lib/utils';
import type { StatisticsData, StatisticsQuery, StatisticsRange } from '../../types';
import { bucketDays } from '../../lib/buckets';
import { RANGES, dateSpan, rangeLabel } from '../../lib/period';
import BookingBars from './BookingBars';
import BreakdownDialog from './BreakdownDialog';
import CustomDatesDialog from './CustomDatesDialog';
import ReceiptsSparkline from './ReceiptsSparkline';

interface StatisticsStripProps {
	query: StatisticsQuery;
	data?: StatisticsData;
	failed: boolean;
	today: string;
	onChange: ( query: StatisticsQuery ) => void;
	onRetry: () => void;
}

// Reference: design-concepts/coast-v8/style.css (#stats); statistics.js.
const StatisticsStrip = ( {
	query,
	data,
	failed,
	today,
	onChange,
	onRetry,
}: StatisticsStripProps ) => {
	const [ customOpen, setCustomOpen ] = useState( false );
	const [ breakdownOpen, setBreakdownOpen ] = useState( false );
	const buckets = data ? bucketDays( data.days ) : [];
	const dates = data ? dateSpan( data.period.start, data.period.end ) : '';
	const name = rangeLabel( query.range );
	const single = buckets.length === 1;

	const choose = ( range: StatisticsRange ) => {
		if ( range === 'custom' ) {
			setCustomOpen( true );
		} else {
			onChange( { range } );
		}
	};

	return (
		<Panel
			aria-label={ __( 'Booking statistics', 'solo-booking' ) }
			className={ cn(
				'mt-[var(--sb-gutter)] grid grid-cols-[0.76fr_1fr_1.15fr_auto] items-center py-[18px] short:py-3 max-tablet:grid-cols-[1fr_1fr_1fr_auto] max-phone:grid-cols-2 max-phone:gap-3',
			) }
		>
			<div className="min-w-0">
				<Menu
					label={ __( 'Choose a reporting period', 'solo-booking' ) }
					items={ RANGES.map( range => ( {
						label: rangeLabel( range ),
						checked: range === query.range,
						onSelect: () => choose( range ),
					} ) ) }
					trigger={
						<button
							type="button"
							aria-label={ sprintf(
								/* translators: 1: period name, 2: dates */
								__( 'Statistics range, %1$s, %2$s', 'solo-booking' ),
								name,
								dates,
							) }
							className="flex cursor-pointer items-center gap-[10px] rounded-item text-md font-[630] tracking-[-0.028em] focus-visible:outline-2 focus-visible:outline-focus"
						>
							<Icon
								name="trend"
								size={ 18 }
								strokeWidth={ 1.85 }
								className="sb-section-icon text-[var(--sb-color-heading-icon)]"
							/>
							{ name }
							<Icon name="chevronDown" size={ 15 } />
						</button>
					}
				/>
				<small className="mt-[3px] ms-7 block text-sm font-[430] text-muted [[data-sb-icons=off]_&]:ms-0">
					{ dates || <Skeleton width={ 64 } height={ 11 } /> }
				</small>
			</div>
			<Stat
				label={ __( 'New bookings', 'solo-booking' ) }
				value={ data ? String( data.totals.bookings ) : undefined }
				chart={
					<BookingBars
						buckets={ buckets }
						onOpen={ () => setBreakdownOpen( true ) }
						single={ single }
					/>
				}
			/>
			<Stat
				label={ __( 'Payments received', 'solo-booking' ) }
				value={ data ? formatMoney( data.totals.received ) : undefined }
				chart={
					<ReceiptsSparkline
						buckets={ buckets }
						onOpen={ () => setBreakdownOpen( true ) }
						single={ single }
					/>
				}
			/>
			<Button
				variant="plain"
				trailingIcon="chevronRight"
				disabled={ ! data }
				aria-label={ sprintf(
					/* translators: %s: dates of the period */
					__( 'View breakdown, %s', 'solo-booking' ),
					dates,
				) }
				onClick={ () => setBreakdownOpen( true ) }
				className="justify-self-end max-laptop:size-[34px] max-laptop:rounded-full max-laptop:border max-laptop:border-line-strong max-laptop:bg-surface max-laptop:p-0! max-laptop:[&>span]:sr-only max-phone:col-span-2"
			>
				<span>{ __( 'View breakdown', 'solo-booking' ) }</span>
			</Button>
			{ failed && (
				<p role="alert" className="col-span-full mt-2 text-sm text-danger-fg">
					{ __( "Statistics couldn't be loaded.", 'solo-booking' ) }{ ' ' }
					<button type="button" className="font-[600] underline" onClick={ onRetry }>
						{ __( 'Try again', 'solo-booking' ) }
					</button>
				</p>
			) }
			<CustomDatesDialog
				open={ customOpen }
				onOpenChange={ setCustomOpen }
				today={ today }
				initial={
					data ? { from: data.period.start, to: data.period.end } : { from: today, to: today }
				}
				onApply={ ( from, to ) => {
					setCustomOpen( false );
					onChange( { range: 'custom', from, to } );
				} }
			/>
			{ data && (
				<BreakdownDialog
					open={ breakdownOpen }
					onOpenChange={ setBreakdownOpen }
					query={ query }
					data={ data }
					title={ name }
				/>
			) }
		</Panel>
	);
};

interface StatProps {
	label: string;
	value?: string;
	chart: React.ReactNode;
}

const Stat = ( { label, value, chart }: StatProps ) => (
	<div className="flex items-center gap-[clamp(18px,3.3vw,60px)] border-s border-line-heading ps-[clamp(25px,3.75vw,64px)] max-desktop:gap-6 max-desktop:ps-[26px] max-laptop:gap-3 max-laptop:ps-4 max-phone:border-s-0 max-phone:ps-0">
		<div>
			<b className="block text-stat leading-[1.18] short:text-[18px] font-[630] tracking-[-0.04em] tabular-nums">
				{ value ?? <Skeleton width={ 48 } height={ 21 } /> }
			</b>
			<small className="mt-[3px] block text-sm font-[430] text-muted">{ label }</small>
		</div>
		<div className="h-8 w-[88px] max-laptop:w-[65px] max-tablet:hidden">{ chart }</div>
	</div>
);

export const bookingsLabel = ( count: number ) =>
	sprintf(
		/* translators: %d: number of bookings */
		_n( '%d booking', '%d bookings', count, 'solo-booking' ),
		count,
	);

export default StatisticsStrip;
