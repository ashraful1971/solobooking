import { useEffect, useRef, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import PageMark from '@/components/atoms/PageMark';
import Button from '@/components/atoms/Button';
import ConfirmDialog from '@/components/organisms/ConfirmDialog';
import { toast } from '@/components/ui/use-toast';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import PageLayout from '@/layout/PageLayout';
import { useReducedMotion } from '@/lib/motion';
import { useSetupReturn } from '@/shared/setup';
import type { BookingType, ServiceStatus } from '@/types/api';
import { useDeleteBookingType, useSaveBookingType, useServiceList } from './api';
import ClientPreviewDialog from './components/ClientPreviewDialog';
import ServiceDetails from './components/ServiceDetails';
import ServiceEditorDialog, { type EditorState } from './components/ServiceEditorDialog';
import ServiceList from './components/ServiceList';
import { recordToPayload, type EditorMode } from './lib/draft';
import { clampedPage, matchesFilters, resolveSelection, summaryText } from './lib/filters';

const PER_PAGE = 100;
const SEARCH_DEBOUNCE_MS = 250;
const GRID =
	'grid items-start gap-[var(--sb-gutter)] grid-cols-[minmax(0,1fr)_clamp(358px,32%,422px)] max-[1251px]:grid-cols-[minmax(0,1fr)_322px] tablet:max-[1131px]:grid-cols-[minmax(0,1fr)_300px] max-tablet:grid-cols-1';

const pickSelector = ( id: number ) => `[data-service-pick="${ id }"]`;

// Reference: design-concepts/coast-v8/services.html and services.js.
const BookingTypes = () => {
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
	const reducedMotion = useReducedMotion();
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
		if ( window.matchMedia( '(max-width: 1000px)' ).matches ) {
			document
				.getElementById( 'service-info' )
				?.scrollIntoView( { block: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' } );
		}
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

	return (
		<PageLayout
			title={ __( 'Services', 'solo-booking' ) }
			tile={ <PageMark name="services" /> }
			summary={ data ? summaryText( data.counts ) : undefined }
			actions={
				<>
					<Button
						icon="eye"
						onClick={ () => {
							rememberOpener();
							setPreviewOpen( true );
						} }
					>
						{ __( 'Client preview', 'solo-booking' ) }
					</Button>
					<Button variant="primary" icon="plus" onClick={ () => openEditor( 'new' ) }>
						{ __( 'New service', 'solo-booking' ) }
					</Button>
				</>
			}
		>
			<div className="sb-page">
				{ setupReturn.bar }
				<div className={ GRID }>
					<ServiceList
						status={ status }
						onStatus={ value => {
							setStatus( value );
							setPage( 1 );
						} }
						search={ search }
						onSearch={ value => {
							setSearch( value );
							setPage( 1 );
						} }
						data={ data }
						isPending={ list.isPending }
						isError={ list.isError }
						isFetching={ list.isFetching }
						error={ list.error }
						onRetry={ () => void list.refetch() }
						selectedId={ selected?.id }
						page={ page }
						onPage={ setPage }
						onCreate={ () => openEditor( 'new' ) }
						onClear={ resetFilters }
						onSelect={ choose }
						onToggle={ toggle }
						onEdit={ service => openEditor( 'edit', service ) }
						onDuplicate={ service => openEditor( 'duplicate', service ) }
						onDelete={ service => {
							rememberOpener( service );
							setDeleteError( '' );
							setDeleteTarget( service );
						} }
					/>
					{ ! catalogueEmpty && (
						<ServiceDetails
							service={ selected }
							defaultBuffer={ defaultBuffer }
							onEdit={ service => openEditor( 'edit', service ) }
							onDuplicate={ service => openEditor( 'duplicate', service ) }
						/>
					) }
				</div>

				{ editor && (
					<ServiceEditorDialog
						key={ `${ editor.mode }-${ editor.record?.id ?? 'new' }` }
						state={ editor }
						defaultBuffer={ defaultBuffer }
						onClose={ () => setEditor( null ) }
						onSaved={ saved }
						onCloseAutoFocus={ restoreFocus }
					/>
				) }
				{ previewOpen && (
					<ClientPreviewDialog
						onClose={ () => setPreviewOpen( false ) }
						onCloseAutoFocus={ restoreFocus }
					/>
				) }
				<ConfirmDialog
					open={ deleteTarget !== null }
					onOpenChange={ open => ! open && ! remove.isPending && setDeleteTarget( null ) }
					title={ __( 'Delete service?', 'solo-booking' ) }
					description={ sprintf(
						/* translators: %s: service name */
						__(
							'“%s” will be removed from your service list. This can’t be undone.',
							'solo-booking',
						),
						deleteTarget?.name ?? '',
					) }
					confirmLabel={ __( 'Delete service', 'solo-booking' ) }
					tone="danger"
					busy={ remove.isPending }
					error={ deleteError }
					onConfirm={ confirmDelete }
					onCloseAutoFocus={ restoreFocus }
				/>
			</div>
		</PageLayout>
	);
};

export default BookingTypes;
