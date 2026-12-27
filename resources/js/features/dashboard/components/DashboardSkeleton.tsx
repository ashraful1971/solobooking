import Panel from '@/components/atoms/Panel';
import Skeleton from '@/components/atoms/Skeleton';

const Row = () => (
	<div className="flex min-h-[74px] items-center gap-[14px] py-[11px]">
		<Skeleton width={ 80 } height={ 14 } />
		<Skeleton shape="disk" />
		<div className="grid flex-1 gap-2">
			<Skeleton width="45%" height={ 14 } />
			<Skeleton width="30%" height={ 11 } />
		</div>
		<Skeleton width={ 72 } height={ 22 } radius={ 8 } />
	</div>
);

// Reference: design-concepts/coast-v8/loading.png (.wash).
const DashboardSkeleton = () => (
	<>
		<div className="grid grid-cols-[minmax(0,1fr)_clamp(348px,30%,400px)] items-start gap-[var(--sb-gutter)] max-laptop:grid-cols-[minmax(0,1fr)_310px] max-tablet:grid-cols-1">
			<div className="grid gap-[var(--sb-gutter)]">
				<Panel tone="warm" padded={ false } className="grid gap-4 px-8 py-7">
					<Skeleton width={ 120 } height={ 13 } />
					<Skeleton width="45%" height={ 30 } radius={ 8 } />
					<Skeleton width="35%" height={ 14 } />
					<Skeleton width={ 130 } height={ 35 } radius={ 10 } />
				</Panel>
				<Panel>
					<Skeleton shape="heading" />
					<div className="mt-5">
						{ [ 0, 1, 2, 3, 4, 5 ].map( index => (
							<Row key={ index } />
						) ) }
					</div>
				</Panel>
			</div>
			<div className="grid gap-[var(--sb-gutter)]">
				<Panel>
					<Skeleton shape="heading" />
					<Skeleton height={ 220 } radius={ 12 } className="mt-5" />
				</Panel>
				<Panel>
					<Skeleton shape="heading" />
					<Skeleton height={ 48 } radius={ 12 } className="mt-5" />
				</Panel>
			</div>
		</div>
		<Panel className="mt-[var(--sb-gutter)]">
			<Skeleton height={ 40 } radius={ 12 } />
		</Panel>
	</>
);

export default DashboardSkeleton;
