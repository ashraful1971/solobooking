import { useEffect, useRef, useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import PageMark from '@/components/atoms/PageMark';
import Panel from '@/components/atoms/Panel';
import { EmptyState } from '@/components/molecules/StateViews';
import { toast } from '@/components/ui/use-toast';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import PageLayout from '@/layout/PageLayout';
import { ApiError } from '@/lib/api';
import { businessToday } from '@/lib/dates';
import { useReducedMotion } from '@/lib/motion';
import { BookingDialog, NewBookingDialog, type BookingPrefill } from '@/shared/booking-editor';
import type { Booking, ClientFilter, ClientProfileBooking, ClientSort } from '@/types/api';
import { useClientProfile, useClients, useExportClients } from './api';
import ClientDirectory from './components/ClientDirectory';
import ClientHistoryDialog from './components/ClientHistoryDialog';
import ClientProfile from './components/ClientProfile';
import { clampedPage, DEFAULT_QUERY } from './lib/params';
import { resolveSelection, sameClient } from './lib/selection';
import { nextSortState } from './lib/sort';
import './clients.css';

const SEARCH_DEBOUNCE_MS = 300;

// Reference: design-concepts/coast-v8/clients.html, clients.js, clients.css.
const Clients = () => {
	const [ filter, setFilter ] = useState< ClientFilter >( DEFAULT_QUERY.filter );
	const [ order, setOrder ] = useState( {
		sort: DEFAULT_QUERY.sort,
		direction: DEFAULT_QUERY.direction,
	} );
	const [ search, setSearch ] = useState( '' );
	const [ page, setPage ] = useState( 1 );
	const [ chosen, setChosen ] = useState< string | null >( null );
	const [ historyOpen, setHistoryOpen ] = useState( false );
	const [ viewing, setViewing ] = useState< Booking | null >( null );
	const [ creating, setCreating ] = useState< BookingPrefill | null >( null );
	const opener = useRef< HTMLElement | null >( null );
	const viewAll = useRef< HTMLButtonElement >( null );
	const handingOff = useRef( false );
	const reducedMotion = useReducedMotion();

	const typed = search.trim();
	const debounced = useDebouncedValue( typed, SEARCH_DEBOUNCE_MS );
	const list = useClients( { search: debounced, filter, ...order, page } );
	const exporter = useExportClients();
	const data = list.data;
	const results = data?.results ?? [];
	const today = data?.meta.today ?? businessToday( soloBooking.business_tz );
	const selectedEmail = resolveSelection( results, chosen );
	const profile = useClientProfile( selectedEmail );
	const row = results.find( client => sameClient( client.email, selectedEmail ) );

	// A refetch that emptied the current page steps back to the last page with rows.
	const stepBack =
		data && ! list.isPlaceholderData && clampedPage( page, results.length, data.total );
	useEffect( () => {
		if ( stepBack ) {
			setPage( stepBack );
		}
	}, [ stepBack ] );

	// The selected client no longer exists: fall back to the first row of a fresh list.
	const missing = profile.error instanceof ApiError && profile.error.status === 404;
	const { refetch: refetchList } = list;
	useEffect( () => {
		if ( missing ) {
			setChosen( null );
			void refetchList();
		}
	}, [ missing, refetchList ] );

	const restart = () => {
		setPage( 1 );
		setChosen( null );
	};

	const rememberOpener = () => {
		// eslint-disable-next-line @wordpress/no-global-active-element -- the opener must be read before the dialog takes focus
		opener.current = document.activeElement as HTMLElement | null;
	};

	const restoreFocus = ( event: Event ) => {
		event.preventDefault();
		const target = opener.current?.isConnected
			? opener.current
			: document.querySelector< HTMLElement >( '.sb-cl-row[aria-pressed="true"]' );
		( target ?? document.querySelector< HTMLElement >( '#solo-booking h1' ) )?.focus();
	};

	const select = ( email: string ) => {
		setChosen( email );
		if ( window.matchMedia( '(max-width: 1000px)' ).matches ) {
			window.requestAnimationFrame(
				() =>
					document.getElementById( 'client-profile' )?.scrollIntoView( {
						block: 'nearest',
						behavior: reducedMotion ? 'auto' : 'smooth',
					} ),
			);
		}
	};

	const openNew = ( prefill: BookingPrefill = {} ) => {
		rememberOpener();
		setCreating( prefill );
	};

	const openVisit = ( booking: ClientProfileBooking ) => {
		if ( historyOpen ) {
			// The history dialog closes first; the booking dialog returns focus to View all.
			handingOff.current = true;
			opener.current = viewAll.current;
			setHistoryOpen( false );
		} else {
			rememberOpener();
		}
		setViewing( booking );
	};

	const bookAgain = () => {
		const client = profile.data?.client;
		if ( ! client ) {
			return;
		}
		openNew( {
			name: client.name,
			email: client.email,
			phone: client.phone ?? undefined,
			booking_type_id: client.rebook_booking_type_id ?? undefined,
		} );
	};

	const created = ( booking: Booking ) => {
		setFilter( 'all' );
		setSearch( '' );
		setPage( 1 );
		setChosen( booking.email ?? null );
	};

	const reset = () => {
		setFilter( 'all' );
		setSearch( '' );
		restart();
	};

	const summary = data
		? [
				sprintf(
					/* translators: %d: number of clients */
					_n( '%d client', '%d clients', data.meta.clients, 'solo-booking' ),
					data.meta.clients,
				),
				sprintf(
					/* translators: %d: number of returning clients */
					__( '%d returning', 'solo-booking' ),
					data.meta.returning,
				),
		  ].join( ' · ' )
		: undefined;
	const searchPending = typed !== debounced;
	const showProfile = data !== undefined && data.total > 0 && selectedEmail !== null;
	// Reference: design-concepts/coast-v8/admin.js (firstScreen, Clients).
	const clear = data?.meta.clients === 0;

	return (
		<PageLayout
			title={ __( 'Clients', 'solo-booking' ) }
			tile={ <PageMark name="clients" /> }
			summary={ summary }
			preferenceRows="page"
			actions={
				clear ? undefined : (
					<>
						<Button
							icon="download"
							disabled={ ! data || ( data.total === 0 && ! searchPending ) }
							loading={ exporter.isPending }
							onClick={ () => exporter.mutate( { search: typed, filter, ...order } ) }
						>
							{ __( 'Export CSV', 'solo-booking' ) }
						</Button>
						<Button variant="primary" icon="plus" onClick={ () => openNew() }>
							{ __( 'New booking', 'solo-booking' ) }
						</Button>
					</>
				)
			}
		>
			{ clear ? (
				<Panel aria-label={ __( 'Client directory', 'solo-booking' ) }>
					<EmptyState
						icon="people"
						title={ __( 'Your first client starts here', 'solo-booking' ) }
						description={ __(
							'Each booking adds the client’s contact details and appointment history automatically.',
							'solo-booking',
						) }
						action={
							<Button variant="primary" icon="plus" onClick={ () => openNew() }>
								{ __( 'New booking', 'solo-booking' ) }
							</Button>
						}
					/>
				</Panel>
			) : (
				<div className="sb-clients">
					<ClientDirectory
						data={ data }
						failed={ list.isError }
						filter={ filter }
						search={ search }
						sort={ order.sort }
						direction={ order.direction }
						page={ page }
						today={ today }
						selectedEmail={ showProfile ? selectedEmail : null }
						onFilter={ value => {
							setFilter( value );
							restart();
						} }
						onSearch={ value => {
							setSearch( value );
							restart();
						} }
						onSort={ ( key: ClientSort ) => {
							setOrder( current => nextSortState( current, key ) );
							restart();
						} }
						onPage={ value => {
							setPage( value );
							setChosen( null );
						} }
						onSelect={ select }
						onRetry={ () => void list.refetch() }
						onReset={ reset }
					/>
					{ showProfile && (
						<ClientProfile
							row={ row }
							profile={ profile.data }
							failed={ profile.isError && ! missing }
							today={ today }
							viewAllRef={ viewAll }
							onRetry={ () => void profile.refetch() }
							onBookAgain={ bookAgain }
							onHistory={ () => setHistoryOpen( true ) }
							onOpenVisit={ openVisit }
							onCopied={ field =>
								toast( {
									title:
										field === 'email'
											? __( 'Email copied', 'solo-booking' )
											: __( 'Phone number copied', 'solo-booking' ),
								} )
							}
						/>
					) }
				</div>
			) }
			{ profile.data && (
				<ClientHistoryDialog
					open={ historyOpen }
					profile={ profile.data }
					onOpenChange={ setHistoryOpen }
					onOpenVisit={ openVisit }
					onCloseAutoFocus={ event => {
						event.preventDefault();
						if ( handingOff.current ) {
							handingOff.current = false;
							return;
						}
						viewAll.current?.focus();
					} }
				/>
			) }
			<BookingDialog
				bookingId={ viewing?.id ?? null }
				booking={ viewing ?? undefined }
				onClose={ () => setViewing( null ) }
				onCloseAutoFocus={ restoreFocus }
			/>
			<NewBookingDialog
				open={ creating !== null }
				prefill={ creating ?? undefined }
				onClose={ () => setCreating( null ) }
				onCreated={ created }
				onCloseAutoFocus={ restoreFocus }
			/>
		</PageLayout>
	);
};

export default Clients;
