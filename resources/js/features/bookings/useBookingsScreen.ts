import { useEffect, useReducer, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { useSearchParams } from 'react-router';
import { toast } from '@/lib/toast';
import type { FilterChip } from '@/components/molecules/FilterChips';
import { useAllBookingTypes } from '@/hooks/useBookingTypes';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { addDays, businessToday, shortDay } from '@/lib/dates';
import { useReducedMotion } from '@/lib/motion';
import { weekStartsOn } from '@/lib/week';
import { isUpcoming, type BookingChange, type BookingPrefill } from '@/shared/booking-editor';
import { useBookingPageDialogs } from '@/shared/setup';
import type { Booking } from '@/types/api';
import { PER_PAGE, useBookingsList, useExportBookings, useWeekSchedule } from './api';
import { statusOptions } from './components/FilterBox';
import { clampedPage } from './lib/pageSummary';
import { nextRefreshDelay } from './lib/refresh';
import {
	initialList,
	reduceList,
	type FilterKey,
	type ListAction,
	type ListContext,
} from './lib/screenState';

const SEARCH_DEBOUNCE_MS = 250;

/** State, queries, focus and refresh rules of the Bookings screen. */
export function useBookingsScreen() {
	const fallbackToday = businessToday( soloBooking.business_tz );
	const [ serverToday, setServerToday ] = useState< string | null >( null );
	const today = serverToday ?? fallbackToday;
	const context: ListContext = { today, startOfWeek: weekStartsOn() };
	const contextRef = useRef( context );
	contextRef.current = context;
	const [ state, dispatchRaw ] = useReducer(
		( current: ReturnType< typeof initialList >, action: ListAction ) =>
			reduceList( current, action, contextRef.current ),
		context,
		initialList,
	);
	const [ filtersOpen, setFiltersOpen ] = useState( false );
	const [ locate, setLocate ] = useState< number | null >( null );
	const [ viewing, setViewing ] = useState< Booking | null >( null );
	const [ creating, setCreating ] = useState< BookingPrefill | null >( null );
	const [ highlightId, setHighlightId ] = useState< number | null >( null );
	const [ focusTarget, setFocusTarget ] = useState< string[] >( [] );
	const [ retrying, setRetrying ] = useState( false );
	const opener = useRef< HTMLElement | null >( null );
	const agenda = useRef< HTMLHeadingElement >( null );
	const reducedMotion = useReducedMotion();
	const [ params, setParams ] = useSearchParams();
	const pageDialogs = useBookingPageDialogs();
	const services = useAllBookingTypes();
	const exporter = useExportBookings();

	const typed = state.search.trim();
	const search = useDebouncedValue( typed, SEARCH_DEBOUNCE_MS );
	const filters = {
		view: state.view,
		search,
		serviceId: state.serviceId,
		status: state.status,
		date: state.date,
	};
	const list = useBookingsList( { ...filters, page: state.page, locate } );
	const week = useWeekSchedule( state.week, addDays( state.week, 6 ) );
	const data = list.data;
	const results = data?.results ?? [];

	const dispatch = ( action: ListAction ) => {
		setLocate( null );
		dispatchRaw( action );
	};

	useEffect( () => {
		if ( data?.today && data.today !== serverToday ) {
			setServerToday( data.today );
		}
	}, [ data?.today ] ); // eslint-disable-line react-hooks/exhaustive-deps

	// "Add a booking" from the first-booking view lands here with ?new=1.
	useEffect( () => {
		if ( params.get( 'new' ) === '1' ) {
			setCreating( {} );
			setParams( {}, { replace: true } );
		}
	}, [] ); // eslint-disable-line react-hooks/exhaustive-deps

	// A located booking: show its page, then land on its row.
	useEffect( () => {
		if ( locate && data && ! list.isPlaceholderData ) {
			dispatchRaw( { type: 'page', page: data.current_page } );
			setLocate( null );
		}
	}, [ locate, data, list.isPlaceholderData ] );

	// A change that emptied the last page steps back instead of showing nothing.
	const stepBack =
		data &&
		! list.isPlaceholderData &&
		clampedPage( state.page, results.length, data.total, PER_PAGE );
	useEffect( () => {
		if ( stepBack ) {
			dispatchRaw( { type: 'page', page: stepBack } );
		}
	}, [ stepBack ] );

	// Focus a control that only exists once the refreshed list has rendered.
	useEffect( () => {
		if ( focusTarget.length === 0 || list.isFetching || locate ) {
			return;
		}
		const found = focusTarget
			.map( selector => document.querySelector< HTMLElement >( selector ) )
			.find( Boolean );
		( found ?? agenda.current )?.focus( { preventScroll: ! found } );
		setFocusTarget( [] );
	}, [ focusTarget, list.isFetching, locate, data ] );

	// Statuses move when today's next session ends; also refresh when the tab comes back.
	const { refetch } = list;
	const delay = nextRefreshDelay( results, today, Date.now() );
	useEffect( () => {
		if ( delay === null ) {
			return;
		}
		const timer = window.setTimeout( () => void refetch(), Math.min( delay + 1000, 2 ** 31 - 1 ) );
		return () => window.clearTimeout( timer );
	}, [ delay, refetch ] );
	useEffect( () => {
		const onVisible = () => document.visibilityState === 'visible' && void refetch();
		document.addEventListener( 'visibilitychange', onVisible );
		return () => document.removeEventListener( 'visibilitychange', onVisible );
	}, [ refetch ] );

	const rememberOpener = () => {
		// eslint-disable-next-line @wordpress/no-global-active-element -- the opener must be read before the dialog takes focus
		opener.current = document.activeElement as HTMLElement | null;
	};

	const restoreFocus = ( event: Event ) => {
		event.preventDefault();
		if ( focusTarget.length > 0 ) {
			return;
		}
		const element = opener.current;
		if ( element?.isConnected ) {
			element.focus();
		} else {
			agenda.current?.focus();
		}
	};

	const openBooking = ( booking: Booking ) => {
		rememberOpener();
		setViewing( booking );
	};

	const openNew = ( prefill: BookingPrefill = {} ) => {
		rememberOpener();
		setCreating( prefill );
	};

	const land = ( booking: Booking ) => {
		const view = isUpcoming( booking, Date.now() ) ? 'upcoming' : 'past';
		dispatchRaw( { type: 'saved', view, date: booking.start_local.slice( 0, 10 ) } );
		setLocate( booking.id );
		setFocusTarget( [ `[data-booking="${ booking.id }"]` ] );
	};

	const changed = ( change: BookingChange ) => {
		if ( ( change.kind === 'updated' || change.kind === 'created' ) && change.booking ) {
			land( change.booking );
			return;
		}
		setFocusTarget(
			change.kind === 'deleted' || ! change.booking
				? [ '#sb-agenda-heading' ]
				: [ `[data-booking="${ change.booking.id }"]`, '#sb-agenda-heading' ],
		);
	};

	const selectDay = ( date: string ) => {
		dispatch( { type: 'day', date } );
		if ( window.matchMedia( '(max-width: 1000px)' ).matches ) {
			agenda.current?.scrollIntoView( {
				block: 'start',
				behavior: reducedMotion ? 'auto' : 'smooth',
			} );
		}
	};

	const retry = () => {
		setRetrying( true );
		void refetch().then( result => {
			setRetrying( false );
			if ( ! result.isError ) {
				toast( { title: __( 'Bookings loaded', 'solo-booking' ) } );
				window.requestAnimationFrame(
					() => document.querySelector< HTMLElement >( '#solo-booking h1' )?.focus(),
				);
			}
		} );
	};

	const calendarClear = data?.summary.all === 0;
	const serviceName = ( services.data ?? [] ).find( service => service.id === state.serviceId )
		?.name;
	const applied: FilterChip< FilterKey >[] = [];
	if ( state.serviceId ) {
		applied.push( { key: 'service', label: serviceName ?? __( 'Service', 'solo-booking' ) } );
	}
	if ( state.status ) {
		applied.push( { key: 'status', label: statusOptions()[ state.status ] ?? state.status } );
	}
	if ( state.date ) {
		applied.push( { key: 'date', label: shortDay( state.date ) } );
	}
	const dayWindows = state.date
		? week.data?.days.find( day => day.date === state.date )?.windows
		: undefined;

	// Export reads what the owner typed, even while the list is still catching up with it.
	const exportFilters = { ...filters, search: typed };
	const searchPending = typed !== search;

	return {
		today,
		startOfWeek: context.startOfWeek,
		state,
		dispatch,
		moveWeek: ( step: -1 | 1 ) => dispatchRaw( { type: 'week', step } ),
		filtersOpen,
		setFiltersOpen,
		viewing,
		closeBooking: () => setViewing( null ),
		creating,
		closeNew: () => setCreating( null ),
		highlightId,
		setHighlightId,
		retrying,
		agenda,
		pageDialogs,
		services,
		exporter,
		filters,
		exportFilters,
		searchPending,
		list,
		data,
		results,
		openBooking,
		openNew,
		changed,
		selectDay,
		retry,
		restoreFocus,
		calendarClear,
		applied,
		dayWindows,
	};
}
