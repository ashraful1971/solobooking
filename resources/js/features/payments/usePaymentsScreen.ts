import { useEffect, useReducer, useRef, useState } from '@wordpress/element';
import { useSearchParams } from 'react-router';
import type { FilterChip } from '@/components/molecules/FilterChips';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { businessToday } from '@/lib/dates';
import { useReducedMotion } from '@/lib/motion';
import type { PaymentRow } from '@/types/api';
import { useExportPayments, usePayments, usePaymentSummary } from './api';
import { bucketLabel } from './lib/chart';
import { clampPage, exportParams, initialFilters, listParams, reduceFilters } from './lib/filters';
import { periodFromSearch, periodParams } from './lib/period';
import { methodLabel } from './lib/state';

const SEARCH_DEBOUNCE_MS = 300;

/** State, queries and focus rules of the Payments screen. */
export function usePaymentsScreen() {
	const [ searchParams ] = useSearchParams();
	const [ state, dispatch ] = useReducer( reduceFilters, undefined, () =>
		initialFilters( periodFromSearch( searchParams ) ),
	);
	const typed = state.search.trim();
	const search = useDebouncedValue( typed, SEARCH_DEBOUNCE_MS );
	const list = usePayments( listParams( state, search ) );
	const summary = usePaymentSummary( periodParams( state.period ) );
	const exporter = useExportPayments();
	const reducedMotion = useReducedMotion();

	const [ selected, setSelected ] = useState< PaymentRow | null >( null );
	const [ bookingId, setBookingId ] = useState< number | null >( null );
	const [ customOpen, setCustomOpen ] = useState( false );
	const opener = useRef< HTMLElement | null >( null );
	const periodTrigger = useRef< HTMLButtonElement >( null );
	const listHeading = useRef< HTMLHeadingElement >( null );

	const data = list.data;
	const totals = summary.data;
	const today =
		data?.today ?? totals?.period.today ?? businessToday( window.soloBooking?.business_tz );
	const rows = data?.results ?? [];

	// A change that emptied the current page steps back to the last one.
	const stepBack =
		data && ! list.isPlaceholderData ? clampPage( state.page, rows.length, data.total ) : null;
	useEffect( () => {
		if ( stepBack ) {
			dispatch( { type: 'page', page: stepBack } );
		}
	}, [ stepBack ] );

	const fromSide = ( action: Parameters< typeof dispatch >[ 0 ] ) => {
		dispatch( action );
		if ( window.innerWidth <= 1000 ) {
			document.getElementById( 'sb-payments-list' )?.scrollIntoView( {
				block: 'start',
				behavior: reducedMotion ? 'auto' : 'smooth',
			} );
		}
	};

	const open = ( payment: PaymentRow, from?: HTMLElement ) => {
		opener.current = from ?? null;
		setSelected( payment );
	};

	const restoreFocus = ( event: Event ) => {
		event.preventDefault();
		const target = opener.current;
		const row = target?.dataset.payment
			? document.querySelector< HTMLElement >( `[data-payment="${ target.dataset.payment }"]` )
			: null;
		( target?.isConnected ? target : row ?? listHeading.current )?.focus();
	};

	const applied: FilterChip< 'method' | 'bucket' >[] = [
		...( state.method ? [ { key: 'method' as const, label: methodLabel( state.method ) } ] : [] ),
		...( state.bucket ? [ { key: 'bucket' as const, label: bucketLabel( state.bucket ) } ] : [] ),
	];

	return {
		state,
		dispatch,
		search,
		list,
		summary,
		today,
		applied,
		exporting: exporter.isPending,
		exportCsv: () => exporter.mutate( exportParams( state, typed ) ),
		selected,
		setSelected,
		bookingId,
		setBookingId,
		customOpen,
		setCustomOpen,
		periodTrigger,
		listHeading,
		fromSide,
		open,
		restoreFocus,
	};
}
