import { __, sprintf } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import PageMark from '@/components/atoms/PageMark';
import ConfirmDialog from '@/components/organisms/ConfirmDialog';
import PageLayout from '@/layout/PageLayout';
import ClientPreviewDialog from './components/ClientPreviewDialog';
import ServiceDetails from './components/ServiceDetails';
import ServiceEditorDialog from './components/ServiceEditorDialog';
import ServiceList from './components/ServiceList';
import { summaryText } from './lib/filters';
import { useServicesScreen } from './useServicesScreen';

const GRID =
	'grid items-start gap-[var(--sb-gutter)] grid-cols-[minmax(0,1fr)_clamp(358px,32%,422px)] max-[1251px]:grid-cols-[minmax(0,1fr)_322px] tablet:max-[1131px]:grid-cols-[minmax(0,1fr)_300px] max-tablet:grid-cols-1';

// Reference: design-concepts/coast-v8/services.html and services.js.
const BookingTypes = () => {
	const {
		setupBar,
		status,
		changeStatus,
		search,
		changeSearch,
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
		closeEditor,
		saved,
		previewOpen,
		openPreview,
		closePreview,
		deleteTarget,
		askDelete,
		cancelDelete,
		confirmDelete,
		deleting,
		deleteError,
		restoreFocus,
	} = useServicesScreen();

	return (
		<PageLayout
			title={ __( 'Services', 'solo-booking' ) }
			tile={ <PageMark name="services" /> }
			summary={ list.data ? summaryText( list.data.counts ) : undefined }
			actions={
				<>
					<Button icon="eye" onClick={ openPreview }>
						{ __( 'Client preview', 'solo-booking' ) }
					</Button>
					<Button variant="primary" icon="plus" onClick={ () => openEditor( 'new' ) }>
						{ __( 'New service', 'solo-booking' ) }
					</Button>
				</>
			}
		>
			<div className="sb-page">
				{ setupBar }
				<div className={ GRID }>
					<ServiceList
						status={ status }
						onStatus={ changeStatus }
						search={ search }
						onSearch={ changeSearch }
						data={ list.data }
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
						onDelete={ askDelete }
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
						onClose={ closeEditor }
						onSaved={ saved }
						onCloseAutoFocus={ restoreFocus }
					/>
				) }
				{ previewOpen && (
					<ClientPreviewDialog onClose={ closePreview } onCloseAutoFocus={ restoreFocus } />
				) }
				<ConfirmDialog
					open={ deleteTarget !== null }
					onOpenChange={ open => ! open && ! deleting && cancelDelete() }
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
					busy={ deleting }
					error={ deleteError }
					onConfirm={ confirmDelete }
					onCloseAutoFocus={ restoreFocus }
				/>
			</div>
		</PageLayout>
	);
};

export default BookingTypes;
