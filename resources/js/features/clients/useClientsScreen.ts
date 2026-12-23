import { useEffect, useRef, useState } from '@wordpress/element';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useOpener } from '@/hooks/useOpener';
import { useScrollWhenStacked } from '@/hooks/useScrollWhenStacked';
import { ApiError } from '@/lib/api';
import { businessToday } from '@/lib/dates';
import { clampedPage } from '@/lib/pagination';
import type { BookingPrefill } from '@/shared/booking-editor';
import type { Booking, ClientFilter, ClientProfileBooking, ClientSort } from '@/types/api';
import { useClientProfile, useClients, useExportClients } from './api';
import { DEFAULT_QUERY, PER_PAGE } from './lib/params';
import { resolveSelection, sameClient } from './lib/selection';
import { nextSortState } from './lib/sort';

const SEARCH_DEBOUNCE_MS = 300;

/** State, queries, selection and focus rules of the Clients screen. */
export function useClientsScreen() {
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
	const opener = useOpener();
	const viewAll = useRef< HTMLButtonElement >( null );
	const handingOff = useRef( false );
	const scrollWhenStacked = useScrollWhenStacked();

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
		data && ! list.isPlaceholderData && clampedPage( page, results.length, data.total, PER_PAGE );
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

	const restoreFocus = ( event: Event ) => {
		event.preventDefault();
		const target =
			opener.connected() ??
			document.querySelector< HTMLElement >( '.sb-cl-row[aria-pressed="true"]' );
		( target ?? document.querySelector< HTMLElement >( '#solo-booking h1' ) )?.focus();
	};

	const select = ( email: string ) => {
		setChosen( email );
		window.requestAnimationFrame( () =>
			scrollWhenStacked( document.getElementById( 'client-profile' ), 'nearest' ),
		);
	};

	const openNew = ( prefill: BookingPrefill = {} ) => {
		opener.remember();
		setCreating( prefill );
	};

	const openVisit = ( booking: ClientProfileBooking ) => {
		if ( historyOpen ) {
			// The history dialog closes first; the booking dialog returns focus to View all.
			handingOff.current = true;
			opener.remember( viewAll.current );
			setHistoryOpen( false );
		} else {
			opener.remember();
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

	const afterHistory = ( event: Event ) => {
		event.preventDefault();
		if ( handingOff.current ) {
			handingOff.current = false;
			return;
		}
		viewAll.current?.focus();
	};

	return {
		filter,
		changeFilter: ( value: ClientFilter ) => {
			setFilter( value );
			restart();
		},
		search,
		changeSearch: ( value: string ) => {
			setSearch( value );
			restart();
		},
		order,
		changeSort: ( key: ClientSort ) => {
			setOrder( current => nextSortState( current, key ) );
			restart();
		},
		page,
		changePage: ( value: number ) => {
			setPage( value );
			setChosen( null );
		},
		reset,
		list,
		profile,
		missing,
		row,
		today,
		selectedEmail,
		select,
		searchPending: typed !== debounced,
		exporting: exporter.isPending,
		exportCsv: () => exporter.mutate( { search: typed, filter, ...order } ),
		historyOpen,
		setHistoryOpen,
		viewAll,
		afterHistory,
		openVisit,
		viewing,
		closeVisit: () => setViewing( null ),
		creating,
		openNew,
		closeNew: () => setCreating( null ),
		bookAgain,
		created,
		restoreFocus,
	};
}
