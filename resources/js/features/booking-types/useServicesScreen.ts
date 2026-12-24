import { useEffect, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useScrollWhenStacked } from '@/hooks/useScrollWhenStacked';
import { clampedPage } from '@/lib/pagination';
import { toast } from '@/lib/toast';
import { useSetupReturn } from '@/shared/setup';
import type { BookingType, ServiceStatus } from '@/types/api';
import { useDeleteBookingType, useSaveBookingType, useServiceList } from './api';
import type { EditorState } from './components/ServiceEditorDialog';
import { recordToPayload, type EditorMode } from './lib/draft';
import { matchesFilters, resolveSelection } from './lib/filters';

const PER_PAGE = 100;
const SEARCH_DEBOUNCE_MS = 250;

const pickSelector = ( id: number ) => `[data-service-pick="${ id }"]`;

/** State, queries, actions and focus rules of the Services screen. */
export function useServicesScreen() {
	const [ status, setStatus ] = useState< ServiceStatus >( 'all' );
	const [ search, setSearch ] = useState( '' );
	const [ page, setPage ] = useState( 1 );
	const [ selectedId, setSelectedId ] = useState< number | null >( null );
	const [ editor, setEditor ] = useState< EditorState | null >( null );
	const [ previewOpen, setPreviewOpen ] = useState( false );
	const [ deleteTarget, setDeleteTarget ] = useState< BookingType | null >( null );
	const [ deleteError, setDeleteError ] = useState( '' );
	const [ busyId, setBusyId ] = useState< number | null >( null );
	const [ focusTarget, setFocusTarget ] = useState< string[] >( [] );
	const autoOpened = useRef( false );
	const opener = useRef< ( () => HTMLElement | null ) | null >( null );
	const scrollWhenStacked = useScrollWhenStacked();
	const setupReturn = useSetupReturn();
	const save = useSaveBookingType();
	const remove = useDeleteBookingType();

	const debouncedSearch = useDebouncedValue( search.trim(), SEARCH_DEBOUNCE_MS );
	const list = useServiceList( { status, search: debouncedSearch, page, perPage: PER_PAGE } );
	const { data } = list;
	const results = data?.results ?? [];
	const selected = resolveSelection( results, selectedId );
	const defaultBuffer = data?.context.default_buffer ?? 0;
	const catalogueEmpty = data?.counts.all === 0;

	// Guided setup with no services at all: go straight to the editor.
	useEffect( () => {
		if ( setupReturn.step === 'service' && catalogueEmpty && ! autoOpened.current ) {
			autoOpened.current = true;
			setEditor( { mode: 'new', record: null } );
		}
	}, [ setupReturn.step, catalogueEmpty ] );

	// Return focus to a control that may only exist once the refreshed list has rendered.
	useEffect( () => {
		if ( focusTarget.length === 0 || list.isFetching ) {
			return;
		}
		const found = focusTarget
			.map( selector => document.querySelector< HTMLElement >( selector ) )
			.find( Boolean );
		found?.focus();
		setFocusTarget( [] );
	}, [ focusTarget, list.isFetching, data ] );

	// A row that left the last page (deleted or hidden) must not strand the owner on an empty page.
	const stepBack = data && clampedPage( page, results.length, data.total, data.limit );
	useEffect( () => {
		if ( stepBack ) {
			setPage( stepBack );
		}
	}, [ stepBack ] );

	// A post-action target replaces the opener: the owner lands on the row they just changed.
	const aimFocus = ( targets: string[] ) => {
		opener.current = null;
		setFocusTarget( targets );
	};

	const rememberOpener = ( service?: BookingType ) => {
		// eslint-disable-next-line @wordpress/no-global-active-element -- the opener must be read before the dialog takes focus
		const active = document.activeElement as HTMLElement | null;
		const fromMenu = service && active?.closest( '[role="menu"]' );
		opener.current = fromMenu
			? () => document.querySelector< HTMLElement >( `[data-service-menu="${ service.id }"]` )
			: () => ( active?.isConnected ? active : null );
	};

	const restoreFocus = ( event: Event ) => {
		if ( focusTarget.length > 0 ) {
			event.preventDefault();
			return;
		}
		const element = opener.current?.();
		if ( element ) {
			event.preventDefault();
			element.focus();
		}
	};

	const resetFilters = () => {
		setStatus( 'all' );
		setSearch( '' );
		setPage( 1 );
	};

	const choose = ( service: BookingType ) => {
		setSelectedId( service.id );
		scrollWhenStacked( document.getElementById( 'service-info' ), 'nearest' );
	};

	const saved = ( service: BookingType, mode: EditorMode ) => {
		setEditor( null );
		toast( {
			title:
				mode === 'edit'
					? __( 'Changes saved', 'solo-booking' )
					: __( 'Service created', 'solo-booking' ),
		} );
		if ( ! matchesFilters( service, { status, search: debouncedSearch } ) ) {
			resetFilters();
		}
		setSelectedId( service.id );
		aimFocus( [ pickSelector( service.id ) ] );
		void setupReturn.onSaved();
	};

	const toggle = ( service: BookingType ) => {
		if ( busyId !== null ) {
			return;
		}
		const turningOn = ! service.active;
		setBusyId( service.id );
		save.mutate(
			{ id: service.id, payload: recordToPayload( service, turningOn ) },
			{
				onSuccess: () => {
					toast( {
						title: turningOn
							? __( 'Service visible to clients', 'solo-booking' )
							: __( 'Service hidden', 'solo-booking' ),
						description: turningOn
							? undefined
							: __( 'Existing bookings are unchanged', 'solo-booking' ),
					} );
					aimFocus( [
						`#service-switch-${ service.id }`,
						`[aria-label="${ CSS.escape(
							__( 'Filter services', 'solo-booking' ),
						) }"] [aria-pressed="true"]`,
					] );
					if ( turningOn ) {
						void setupReturn.onSaved();
					}
				},
				onError: error =>
					toast( {
						variant: 'destructive',
						title: __( "Couldn't update the service", 'solo-booking' ),
						description: error.message,
					} ),
				onSettled: () => setBusyId( null ),
			},
		);
	};

	const confirmDelete = () => {
		if ( ! deleteTarget ) {
			return;
		}
		const target = deleteTarget;
		const index = results.findIndex( service => service.id === target.id );
		const neighbour = results[ index + 1 ] ?? results[ index - 1 ];
		setDeleteError( '' );
		remove.mutate( target.id, {
			onSuccess: res => {
				setDeleteTarget( null );
				const archived = Boolean( res.data?.archived );
				toast( {
					title: archived
						? __( 'Service archived', 'solo-booking' )
						: __( 'Service deleted', 'solo-booking' ),
					description: archived ? res.message : undefined,
				} );
				if ( archived ) {
					aimFocus( [ pickSelector( target.id ) ] );
					return;
				}
				setSelectedId( neighbour?.id ?? null );
				aimFocus( [ neighbour ? pickSelector( neighbour.id ) : '#service-empty-action' ] );
			},
			onError: error => setDeleteError( error.message ),
		} );
	};

	const openEditor = ( mode: EditorMode, record: BookingType | null = null ) => {
		rememberOpener( record ?? undefined );
		setEditor( { mode, record } );
	};

	return {
		setupBar: setupReturn.bar,
		status,
		changeStatus: ( value: ServiceStatus ) => {
			setStatus( value );
			setPage( 1 );
		},
		search,
		changeSearch: ( value: string ) => {
			setSearch( value );
			setPage( 1 );
		},
		page,
		setPage,
		resetFilters,
		list,
		selected,
		choose,
		toggle,
		defaultBuffer,
		catalogueEmpty,
		editor,
		openEditor,
		closeEditor: () => setEditor( null ),
		saved,
		previewOpen,
		openPreview: () => {
			rememberOpener();
			setPreviewOpen( true );
		},
		closePreview: () => setPreviewOpen( false ),
		deleteTarget,
		askDelete: ( service: BookingType ) => {
			rememberOpener( service );
			setDeleteError( '' );
			setDeleteTarget( service );
		},
		cancelDelete: () => setDeleteTarget( null ),
		confirmDelete,
		deleting: remove.isPending,
		deleteError,
		restoreFocus,
	};
}
