import { __ } from '@wordpress/i18n';
import CountBadge from '@/components/atoms/CountBadge';
import IconButton from '@/components/atoms/IconButton';
import FilterTabs from '@/components/molecules/FilterTabs';
import SearchField from '@/components/molecules/SearchField';
import { sectionHeadingClasses } from '@/components/molecules/SectionHeading';
import { cn } from '@/lib/utils';
import type { BookingView } from '@/types/api';

interface AgendaToolbarProps {
	view: BookingView;
	pending: number;
	search: string;
	filtersOpen: boolean;
	filtered: boolean;
	onView: ( view: BookingView ) => void;
	onSearch: ( search: string ) => void;
	onToggleFilters: () => void;
}

// Reference: design-concepts/coast-v8/bookings.html (.manifest .section-heading).
const AgendaToolbar = ( {
	view,
	pending,
	search,
	filtersOpen,
	filtered,
	onView,
	onSearch,
	onToggleFilters,
}: AgendaToolbarProps ) => (
	<div
		className={ cn(
			sectionHeadingClasses(),
			'sb-bk-strip mt-0 min-h-[var(--strip)] max-[760px]:flex-wrap max-[760px]:gap-y-0 max-[760px]:pb-3',
		) }
	>
		<FilterTabs
			label={ __( 'Booking views', 'solo-booking' ) }
			value={ view }
			onChange={ onView }
			className="sb-bk-tabs gap-x-[clamp(16px,1.7vw,26px)] self-stretch max-[1250px]:gap-x-[14px] min-[1001px]:max-[1110px]:gap-x-[10px] max-[760px]:h-[47px] max-[760px]:w-full max-[1250px]:[&>button]:gap-1 max-[1250px]:[&>button]:text-[13px]"
			items={ [
				{ value: 'upcoming', label: __( 'Upcoming', 'solo-booking' ) },
				{
					value: 'pending',
					label: __( 'Pending', 'solo-booking' ),
					badge:
						pending > 0 ? (
							<CountBadge
								count={ pending }
								className="h-[19px] min-w-[19px] text-[11.5px] font-[610]"
							/>
						) : undefined,
				},
				{ value: 'past', label: __( 'Past', 'solo-booking' ) },
				{ value: 'all', label: __( 'All', 'solo-booking' ) },
			] }
		/>
		<div className="sb-bk-query flex items-center gap-2 max-[1250px]:gap-[5px] max-[760px]:w-full">
			<SearchField
				className="max-[760px]:flex-1 min-[1001px]:max-[1110px]:[&_input]:w-[157px] min-[1001px]:max-[1110px]:[&_input]:text-[12px] max-[760px]:[&_input]:w-full"
				value={ search }
				onChange={ onSearch }
				label={ __( 'Search bookings', 'solo-booking' ) }
			/>
			<IconButton
				icon="filter"
				size="sm"
				label={ __( 'Filter bookings', 'solo-booking' ) }
				tooltip={ false }
				aria-expanded={ filtersOpen }
				aria-controls="sb-filter-box"
				data-filtered={ filtered }
				onClick={ onToggleFilters }
				className="rounded-[9px] max-wp:size-10 aria-expanded:border-[var(--sb-color-filter-on-border)] aria-expanded:bg-[var(--sb-color-filter-on-bg)] aria-expanded:text-accent data-[filtered=true]:border-[var(--sb-color-filter-on-border)] data-[filtered=true]:bg-[var(--sb-color-filter-on-bg)] data-[filtered=true]:text-accent"
			/>
		</div>
	</div>
);

export default AgendaToolbar;
