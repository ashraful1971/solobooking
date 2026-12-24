import { __, _n, sprintf } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import PageMark from '@/components/atoms/PageMark';
import Panel from '@/components/atoms/Panel';
import { EmptyState } from '@/components/molecules/StateViews';
import PageLayout from '@/layout/PageLayout';
import { toast } from '@/lib/toast';
import { BookingDialog, NewBookingDialog } from '@/shared/booking-editor';
import ClientDirectory from './components/ClientDirectory';
import ClientHistoryDialog from './components/ClientHistoryDialog';
import ClientProfile from './components/ClientProfile';
import { useClientsScreen } from './useClientsScreen';
import './clients.css';

// Reference: design-concepts/coast-v8/clients.html, clients.js, clients.css.
const Clients = () => {
	const {
		filter,
		changeFilter,
		search,
		changeSearch,
		order,
		changeSort,
		page,
		changePage,
		reset,
		list,
		profile,
		missing,
		row,
		today,
		selectedEmail,
		select,
		searchPending,
		exporting,
		exportCsv,
		historyOpen,
		setHistoryOpen,
		viewAll,
		afterHistory,
		openVisit,
		viewing,
		closeVisit,
		creating,
		openNew,
		closeNew,
		bookAgain,
		created,
		restoreFocus,
	} = useClientsScreen();
	const data = list.data;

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
							loading={ exporting }
							onClick={ exportCsv }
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
						onFilter={ changeFilter }
						onSearch={ changeSearch }
						onSort={ changeSort }
						onPage={ changePage }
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
					onCloseAutoFocus={ afterHistory }
				/>
			) }
			<BookingDialog
				bookingId={ viewing?.id ?? null }
				booking={ viewing ?? undefined }
				onClose={ closeVisit }
				onCloseAutoFocus={ restoreFocus }
			/>
			<NewBookingDialog
				open={ creating !== null }
				prefill={ creating ?? undefined }
				onClose={ closeNew }
				onCreated={ created }
				onCloseAutoFocus={ restoreFocus }
			/>
		</PageLayout>
	);
};

export default Clients;
