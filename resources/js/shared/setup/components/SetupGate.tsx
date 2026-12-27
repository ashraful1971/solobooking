import type { ReactNode } from 'react';
import { __ } from '@wordpress/i18n';
import DateTile from '@/components/atoms/DateTile';
import Panel from '@/components/atoms/Panel';
import Skeleton from '@/components/atoms/Skeleton';
import { ErrorState, LoadingState } from '@/components/molecules/StateViews';
import PageLayout from '@/layout/PageLayout';
import { siteLocale } from '@/lib/format';
import { useOwnerState } from '../useOwnerState';
import BookingPageSidePanel from './BookingPageSidePanel';
import FirstBookingView from './FirstBookingView';
import SetupHero from './SetupHero';

const GRID =
	'grid grid-cols-[minmax(0,1fr)_clamp(334px,31%,410px)] items-start gap-[var(--sb-gutter)] max-[1181px]:grid-cols-[minmax(0,1fr)_308px] max-tablet:grid-cols-1';
const SIDE =
	'grid min-w-0 gap-[var(--sb-gutter)] max-tablet:grid-cols-2 max-tablet:items-start max-[761px]:grid-cols-1';

const HeroSkeleton = () => (
	<div className={ GRID }>
		<Panel padded={ false }>
			<div className="grid gap-4 px-8 py-[30px]">
				<Skeleton width={ 120 } height={ 13 } />
				<Skeleton width="45%" height={ 30 } radius={ 8 } />
				<Skeleton width="30%" height={ 13 } />
			</div>
			<div className="grid gap-6 px-8 py-6">
				{ [ 0, 1, 2 ].map( row => (
					<div key={ row } className="flex items-center gap-4">
						<Skeleton shape="disk" width={ 33 } />
						<div className="grid flex-1 gap-2">
							<Skeleton width="35%" height={ 14 } />
							<Skeleton width="55%" height={ 11 } />
						</div>
						<Skeleton width={ 110 } height={ 38 } radius={ 10 } />
					</div>
				) ) }
			</div>
		</Panel>
		<Panel className="max-tablet:hidden">
			<Skeleton shape="heading" />
			<Skeleton height={ 150 } radius={ 12 } className="mt-5" />
		</Panel>
	</div>
);

/**
 * Chooses what the dashboard shows. First-run views (setup hero, first booking) replace the
 * dashboard entirely; otherwise `children` is the regular dashboard. Nothing renders until setup
 * resolves, so the schedule never flashes before onboarding.
 * @param root0
 * @param root0.children
 */
const SetupGate = ( { children }: { children: ReactNode } ) => {
	const owner = useOwnerState();

	if ( owner.status === 'ready' && ! owner.firstRun ) {
		return <>{ children }</>;
	}

	const { setup, state, header } = owner;
	const title = header?.title ?? __( 'Dashboard', 'solo-booking' );

	return (
		<PageLayout
			title={ title }
			tile={ <DateTile date={ new Date() } locale={ siteLocale() } /> }
			summary={ header?.summary }
			preferenceRows="page"
		>
			{ owner.status === 'pending' && (
				<LoadingState label={ __( 'Loading dashboard…', 'solo-booking' ) }>
					<HeroSkeleton />
				</LoadingState>
			) }
			{ owner.status === 'error' && (
				<Panel>
					<ErrorState
						title={ __( "We couldn't load your dashboard", 'solo-booking' ) }
						message={ __(
							'Check your connection and try again. Your saved data is unchanged.',
							'solo-booking',
						) }
						onRetry={ () => void owner.refetch() }
					/>
				</Panel>
			) }
			{ setup && state && (
				<div className={ GRID }>
					{ state.kind === 'setup' ? (
						<SetupHero setup={ setup } state={ state } />
					) : (
						<FirstBookingView setup={ setup } />
					) }
					<div className={ SIDE }>
						<BookingPageSidePanel setup={ setup } />
					</div>
				</div>
			) }
		</PageLayout>
	);
};

export default SetupGate;
