import { __ } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import Panel from '@/components/atoms/Panel';
import Skeleton from '@/components/atoms/Skeleton';
import FilterTabs from '@/components/molecules/FilterTabs';
import { EmptyState, ErrorState, LoadingState } from '@/components/molecules/StateViews';
import Pagination from '@/components/molecules/Pagination';
import SearchField from '@/components/molecules/SearchField';
import { sectionHeadingClasses } from '@/components/molecules/SectionHeading';
import { cn } from '@/lib/utils';
import type { BookingType, BookingTypeList, ServiceStatus } from '@/types/api';
import ServiceRow, { SERVICE_GRID, type RowActions } from './ServiceRow';

interface ServiceListProps extends RowActions {
	status: ServiceStatus;
	onStatus: ( status: ServiceStatus ) => void;
	search: string;
	onSearch: ( search: string ) => void;
	data?: BookingTypeList;
	isPending: boolean;
	isError: boolean;
	isFetching: boolean;
	error?: Error | null;
	onRetry: () => void;
	selectedId?: number;
	page: number;
	onPage: ( page: number ) => void;
	onCreate: () => void;
	onClear: () => void;
}

const SkeletonRows = () => (
	<div>
		{ [ 0, 1, 2, 3 ].map( row => (
			<div key={ row } className={ cn( SERVICE_GRID, 'min-h-[90px] short:min-h-[81px]' ) }>
				<div className="col-[1/4] flex items-center gap-[15px]">
					<Skeleton width={ 43 } height={ 43 } radius={ 13 } />
					<div className="grid flex-1 gap-2">
						<Skeleton width="45%" height={ 13 } />
						<Skeleton width="30%" height={ 10 } />
					</div>
				</div>
			</div>
		) ) }
	</div>
);

// Reference: design-concepts/coast-v8/services.html (.panel.library) and services.js (renderList).
const ServiceList = ( {
	status,
	onStatus,
	search,
	onSearch,
	data,
	isPending,
	isError,
	isFetching,
	error,
	onRetry,
	selectedId,
	page,
	onPage,
	onCreate,
	onClear,
	...actions
}: ServiceListProps ) => {
	const results: BookingType[] = data?.results ?? [];
	const lastPage = data?.total && data?.limit ? Math.ceil( data.total / data.limit ) : 1;
	const catalogueEmpty = data?.counts.all === 0;

	const body = () => {
		if ( isPending ) {
			return (
				<LoadingState label={ __( 'Loading services', 'solo-booking' ) }>
					<SkeletonRows />
				</LoadingState>
			);
		}
		if ( isError && ! data ) {
			return (
				<ErrorState
					title={ __( "Couldn't load services", 'solo-booking' ) }
					message={ error?.message }
					onRetry={ onRetry }
				/>
			);
		}
		if ( catalogueEmpty ) {
			return (
				<EmptyState
					icon="layers"
					title={ __( 'No services yet', 'solo-booking' ) }
					description={ __(
						'Add your first service so clients can book a time with you.',
						'solo-booking',
					) }
					action={
						<Button id="service-empty-action" variant="primary" icon="plus" onClick={ onCreate }>
							{ __( 'New service', 'solo-booking' ) }
						</Button>
					}
				/>
			);
		}
		if ( results.length === 0 ) {
			return (
				<EmptyState
					icon="search"
					title={ __( 'No matching services', 'solo-booking' ) }
					description={ __( 'Try a different name or clear the filters.', 'solo-booking' ) }
					action={ <Button onClick={ onClear }>{ __( 'Clear filters', 'solo-booking' ) }</Button> }
				/>
			);
		}
		return (
			<>
				<div
					aria-hidden="true"
					className={ cn(
						SERVICE_GRID,
						'h-[51px] text-xs font-[540] text-muted short:h-[43px] max-[631px]:hidden',
					) }
				>
					<span>{ __( 'Service', 'solo-booking' ) }</span>
					<span>{ __( 'Duration', 'solo-booking' ) }</span>
					<span>{ __( 'Price', 'solo-booking' ) }</span>
					<span className="text-center">{ __( 'Active', 'solo-booking' ) }</span>
				</div>
				<ul aria-busy={ isFetching } className="m-0 list-none p-0">
					{ results.map( service => (
						<ServiceRow
							key={ service.id }
							service={ service }
							chosen={ service.id === selectedId }
							defaultBuffer={ data?.context.default_buffer ?? 0 }
							{ ...actions }
						/>
					) ) }
				</ul>
			</>
		);
	};

	return (
		<Panel
			aria-label={ __( 'Service list', 'solo-booking' ) }
			padded={ false }
			className={ cn( 'min-w-0 px-[var(--sb-inset)] pb-3', catalogueEmpty && 'col-span-full' ) }
		>
			<div
				className={ cn(
					sectionHeadingClasses(),
					'mt-0 min-h-[68px] short:min-h-[58px] max-[631px]:flex-wrap max-[631px]:pb-3',
				) }
			>
				<FilterTabs
					label={ __( 'Filter services', 'solo-booking' ) }
					value={ status }
					onChange={ onStatus }
					className="self-stretch max-[1251px]:gap-x-4 max-[631px]:h-[47px] max-[631px]:gap-x-[21px]"
					items={ [
						{ value: 'all', label: __( 'All services', 'solo-booking' ) },
						{ value: 'active', label: __( 'Active', 'solo-booking' ) },
						{ value: 'hidden', label: __( 'Hidden', 'solo-booking' ) },
					] }
				/>
				<SearchField
					value={ search }
					onChange={ onSearch }
					label={ __( 'Search services', 'solo-booking' ) }
					className="max-[631px]:w-full"
				/>
			</div>
			{ body() }
			<Pagination
				page={ page }
				lastPage={ lastPage }
				onChange={ onPage }
				total={ data?.total }
				perPage={ data?.limit }
				className="px-0"
			/>
		</Panel>
	);
};

export default ServiceList;
