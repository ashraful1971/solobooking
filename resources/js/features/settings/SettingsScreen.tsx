import type { ReactNode } from 'react';
import { __ } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import PageMark from '@/components/atoms/PageMark';
import PageLayout from '@/layout/PageLayout';
import { useScheduleExceptions } from './api';
import ClientPreviewDialog from './components/ClientPreviewDialog';
import EmailPreviewDialog from './components/EmailPreviewDialog';
import { SaveFooter, SaveProblem } from './components/SaveBar';
import SettingsNav from './components/SettingsNav';
import { DiscardDialog, LeaveDialog } from './components/UnsavedDialogs';
import { visibleEntries } from './lib/exceptions';
import { isEmailKind } from './lib/templates';
import type { SectionId } from './registry';
import AvailabilitySection from './sections/AvailabilitySection';
import BookingFormSection from './sections/BookingFormSection';
import NotificationsSection from './sections/NotificationsSection';
import PaymentsSection from './sections/PaymentsSection';
import ProfileSection from './sections/ProfileSection';
import RulesSection from './sections/RulesSection';
import TemplatesSection from './sections/TemplatesSection';
import { stripeReady } from './stripe/StripeRow';
import type { SectionProps } from './types';
import { useSettingsScreen, type SettingsScreenProps } from './useSettingsScreen';

const SECTION_VIEWS: Record< SectionId, ( props: SectionProps ) => ReactNode > = {
	profile: ProfileSection,
	payments: PaymentsSection,
	availability: AvailabilitySection,
	rules: RulesSection,
	'booking-form': BookingFormSection,
	notifications: NotificationsSection,
	templates: TemplatesSection,
};

// Reference: design-concepts/coast-v8/settings.html, settings.js and settings.css.
const SettingsScreen = ( { section, part, snapshot }: SettingsScreenProps ) => {
	const {
		setupBar,
		sectionProps,
		sectionList,
		results,
		query,
		setQuery,
		expanded,
		setExpanded,
		searchRef,
		dirty,
		dirtyLabels,
		saving,
		submit,
		problem,
		retryRef,
		dialog,
		openPreview,
		closePreview,
		openDiscard,
		closeDiscard,
		discard,
		afterDiscardDialog,
		leaveHref,
		stay,
		leave,
	} = useSettingsScreen( { section, part, snapshot } );
	const exceptions = useScheduleExceptions();
	const meta = sectionList.find( item => item.id === section )!;
	const View = SECTION_VIEWS[ section ];

	return (
		<PageLayout
			title={ __( 'Settings', 'solo-booking' ) }
			tile={ <PageMark name="settings" /> }
			summary={ __( 'Manage your business and booking preferences.', 'solo-booking' ) }
			actions={
				<Button icon="eye" onClick={ openPreview }>
					{ section === 'templates'
						? __( 'Preview email', 'solo-booking' )
						: __( 'Client preview', 'solo-booking' ) }
				</Button>
			}
		>
			<div className="sb-page">
				{ setupBar }
				<div className="sb-settings">
					<SettingsNav
						sections={ sectionList }
						results={ results }
						current={ section }
						dirty={ dirty }
						query={ query }
						onQuery={ setQuery }
						expanded={ expanded }
						onExpanded={ setExpanded }
						onOpen={ ( id, key ) => sectionProps.go( id, key ) }
						searchRef={ searchRef }
					/>
					<form
						id="sb-settings-editor"
						className="sb-settings-editor rounded-panel bg-surface shadow-panel outline-1 outline-outline"
						noValidate
						autoComplete="off"
						aria-labelledby="sb-settings-heading"
						onSubmit={ event => {
							event.preventDefault();
							void submit();
						} }
					>
						<div className="sb-settings-hero">
							<h2 id="sb-settings-heading" tabIndex={ -1 }>
								{ meta.label }
							</h2>
							<p>{ meta.intro }</p>
						</div>
						<div key={ section } className="sb-settings-contents">
							<View { ...sectionProps } />
						</div>
						{ problem && (
							<SaveProblem
								ref={ retryRef }
								problem={ problem }
								saving={ saving }
								onRetry={ () => void submit() }
							/>
						) }
						<SaveFooter changes={ dirty.size } saving={ saving } onDiscard={ openDiscard } />
					</form>
				</div>
			</div>

			{ dialog === 'preview' &&
				( section === 'templates' ? (
					<EmailPreviewDialog
						kind={ isEmailKind( part ) ? part : 'confirmation' }
						values={ sectionProps.values }
						defaults={ snapshot.emailDefaults }
						onClose={ closePreview }
					/>
				) : (
					<ClientPreviewDialog
						section={ section }
						part={ part }
						values={ sectionProps.values }
						draft={ sectionProps.draft }
						entries={ visibleEntries( exceptions.data ?? [], sectionProps.draft ) }
						redirectMode={ sectionProps.redirectMode }
						cardReady={ stripeReady( snapshot ) }
						onClose={ closePreview }
					/>
				) ) }
			<DiscardDialog
				open={ dialog === 'discard' }
				sections={ dirtyLabels }
				onCancel={ closeDiscard }
				onConfirm={ discard }
				onCloseAutoFocus={ afterDiscardDialog }
			/>
			<LeaveDialog
				open={ leaveHref !== null }
				sections={ dirtyLabels }
				onCancel={ stay }
				onConfirm={ leave }
			/>
		</PageLayout>
	);
};

export default SettingsScreen;
