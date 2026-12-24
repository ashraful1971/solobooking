import { __, _n, sprintf } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import Panel from '@/components/atoms/Panel';
import Skeleton from '@/components/atoms/Skeleton';
import FilterTabs from '@/components/molecules/FilterTabs';
import Pagination from '@/components/molecules/Pagination';
import SearchField from '@/components/molecules/SearchField';
import { sectionHeadingClasses } from '@/components/molecules/SectionHeading';
import SortHeader, { type SortColumn } from '@/components/molecules/SortHeader';
import { EmptyState, ErrorState, LoadingState } from '@/components/molecules/StateViews';
import { cn } from '@/lib/utils';
import type { Client, ClientFilter, ClientSort, ClientsPage, SortDirection } from '@/types/api';
import { PER_PAGE } from '../lib/params';
import ClientRow from './ClientRow';

interface ClientDirectoryProps {
	data: ClientsPage | undefined;
	failed: boolean;
	filter: ClientFilter;
	search: string;
	sort: ClientSort;
	direction: SortDirection;
	page: number;
	today: string;
	selectedEmail: string | null;
	onFilter: ( filter: ClientFilter ) => void;
	onSearch: ( search: string ) => void;
	onSort: ( key: ClientSort ) => void;
	onPage: ( page: number ) => void;
	onSelect: ( email: string ) => void;
	onRetry: () => void;
	onReset: () => void;
}

const sortColumns = (): SortColumn< ClientSort >[] => [
	{ value: 'name', label: __( 'Client', 'solo-booking' ) },
	{ value: 'count', label: __( 'Bookings', 'solo-booking' ) },
	{ value: 'last', label: __( 'Last booking', 'solo-booking' ) },
	{ value: 'next', label: __( 'Next booking', 'solo-booking' ) },
	{ value: 'paid', label: __( 'Total paid', 'solo-booking' ) },
];

const RowSkeleton = () => (
	<div className="sb-cl-grid min-h-[var(--client-height)]">
		<div className="flex items-center gap-3">
			<Skeleton width={ 37 } height={ 37 } radius="50%" />
			<div className="grid flex-1 gap-2">
				<Skeleton width="55%" height={ 12 } />
				<Skeleton width="70%" height={ 10 } />
			</div>
		</div>
		<Skeleton className="sb-cl-count justify-self-center" width={ 16 } height={ 12 } />
		<Skeleton className="sb-cl-last" width={ 48 } height={ 12 } />
		<Skeleton width={ 56 } height={ 12 } />
		<Skeleton className="sb-cl-paid justify-self-end" width={ 40 } height={ 12 } />
	</div>
);

/**
 * "1–7 of 19 clients" across pages, "4 clients" on one page.
 * @param page
 * @param total
 * @param count
 */
export function pagerText( page: number, total: number, count: number ): string {
	if ( total <= PER_PAGE ) {
		return sprintf(
			/* translators: %d: number of clients */
			_n( '%d client', '%d clients', total, 'solo-booking' ),
			total,
		);
	}
	const first = ( page - 1 ) * PER_PAGE + 1;
	return sprintf(
		/* translators: 1: first row number, 2: last row number, 3: total clients */
		_n( '%1$d–%2$d of %3$d client', '%1$d–%2$d of %3$d clients', total, 'solo-booking' ),
		first,
		first + count - 1,
		total,
	);
}

// Reference: design-concepts/coast-v8/clients.html (section.manifest) and clients.js (renderDirectory).
const ClientDirectory = ( props: ClientDirectoryProps ) => {
	const { data, failed, page, today, selectedEmail, onSelect } = props;
	const results: Client[] = data?.results ?? [];
	const nothing = data !== undefined && data.total === 0;

	const body = () => {
		if ( ! data ) {
			if ( failed ) {
				return (
					<ErrorState
						title={ __( "Couldn't load clients", 'solo-booking' ) }
						message={ __(
							'Check your connection and try again. Your saved data is unchanged.',
							'solo-booking',
						) }
						onRetry={ props.onRetry }
					/>
				);
			}
			return (
				<LoadingState label={ __( 'Loading clients…', 'solo-booking' ) }>
					{ Array.from( { length: PER_PAGE }, ( _, i ) => (
						<RowSkeleton key={ i } />
					) ) }
				</LoadingState>
			);
		}
		if ( nothing ) {
			return (
				<EmptyState
					icon="search"
					title={ __( 'No matching clients', 'solo-booking' ) }
					description={ __( 'Try another name, email address or phone number.', 'solo-booking' ) }
					action={
						<Button onClick={ props.onReset }>{ __( 'Clear filters', 'solo-booking' ) }</Button>
					}
				/>
			);
		}
		return (
			<div className="sb-cl-rows">
				{ results.map( client => (
					<ClientRow
						key={ client.email.toLowerCase() }
						client={ client }
						today={ today }
						selected={ selectedEmail?.toLowerCase() === client.email.toLowerCase() }
						onSelect={ onSelect }
					/>
				) ) }
			</div>
		);
	};

	return (
		<Panel
			padded={ false }
			aria-label={ __( 'Client directory', 'solo-booking' ) }
			className="sb-cl-directory min-w-0 px-[var(--sb-inset)] max-[1200px]:px-4"
		>
			<div
				className={ cn(
					sectionHeadingClasses(),
					'mt-0 min-h-[var(--strip)] max-[760px]:flex-wrap max-[760px]:gap-y-0 max-[760px]:pb-3 max-[1200px]:-mx-4 max-[1200px]:px-4',
				) }
			>
				<FilterTabs
					label={ __( 'Filter clients', 'solo-booking' ) }
					value={ props.filter }
					onChange={ props.onFilter }
					className="gap-x-[clamp(16px,1.7vw,26px)] self-stretch max-[1250px]:gap-x-[14px] max-[760px]:h-[47px] max-[760px]:w-full max-[376px]:gap-x-[11px] max-[1250px]:[&>button]:text-[13px]"
					items={ [
						{ value: 'all', label: __( 'All clients', 'solo-booking' ) },
						{
							value: 'returning',
							label: __( 'Returning', 'solo-booking' ),
							hint: __( 'At least two confirmed bookings', 'solo-booking' ),
						},
						{ value: 'unbooked', label: __( 'No next booking', 'solo-booking' ) },
					] }
				/>
				<SearchField
					className="max-[760px]:w-full max-[760px]:[&_input]:w-full min-[1001px]:max-[1110px]:[&_input]:w-[157px]"
					value={ props.search }
					onChange={ props.onSearch }
					label={ __( 'Search by name, email or phone', 'solo-booking' ) }
					placeholder={ __( 'Search clients', 'solo-booking' ) }
				/>
			</div>
			{ ! nothing && ! ( failed && ! data ) && (
				<SortHeader
					label={ __( 'Sort clients', 'solo-booking' ) }
					columns={ sortColumns() }
					className="sb-cl-grid sb-cl-labels"
					sort={ props.sort }
					direction={ props.direction }
					onSort={ props.onSort }
				/>
			) }
			{ body() }
			{ data && data.total > 0 && (
				<Pagination
					page={ page }
					lastPage={ Math.max( 1, Math.ceil( data.total / PER_PAGE ) ) }
					onChange={ props.onPage }
					summary={ pagerText( page, data.total, results.length ) }
					bordered
					className="sb-cl-footer px-0"
				/>
			) }
		</Panel>
	);
};

export default ClientDirectory;
