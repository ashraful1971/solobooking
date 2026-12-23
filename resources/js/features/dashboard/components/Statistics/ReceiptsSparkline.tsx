import { cn } from '@/lib/utils';
import { sparkline } from '../../lib/sparkline';
import type { Bucket } from '../../lib/buckets';
import ChartHits from './ChartHits';

interface ChartProps {
	buckets: Bucket[];
	single: boolean;
	onOpen: () => void;
}

// Reference: design-concepts/coast-v8/statistics.js drawCharts (#pay-chart).
const ReceiptsSparkline = ( { buckets, single, onOpen }: ChartProps ) => {
	const { line, area, points } = sparkline( buckets.map( bucket => bucket.received ) );
	return (
		<div aria-hidden="true" className={ cn( 'relative size-full', single && 'hidden' ) }>
			<svg
				viewBox="-4 -1 98 38"
				width="100%"
				height="100%"
				className="animate-[sb-enter_0.25s_ease-out]"
			>
				<defs>
					<linearGradient id="sb-receipts-fade" x2="0" y2="1">
						<stop stopColor="var(--sb-color-chart-fill)" stopOpacity=".2" />
						<stop offset="1" stopColor="var(--sb-color-chart-fill)" stopOpacity=".01" />
					</linearGradient>
				</defs>
				{ points.length > 0 && (
					<>
						<path d={ area } fill="url(#sb-receipts-fade)" />
						<path
							d={ line }
							fill="none"
							stroke="var(--sb-color-bar-strong)"
							strokeWidth="2"
							strokeLinecap="round"
						/>
						{ points.map( ( [ x, y ] ) => (
							<circle key={ x } cx={ x } cy={ y } r="2.7" fill="var(--sb-color-bar-strong)" />
						) ) }
					</>
				) }
			</svg>
			<ChartHits buckets={ buckets } onOpen={ onOpen } />
		</div>
	);
};

export default ReceiptsSparkline;
