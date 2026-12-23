import { useEffect, useMemo, useReducer, useRef, useState } from '@wordpress/element';
import type { ReactNode } from 'react';
import { __, sprintf } from '@wordpress/i18n';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router';
import Button from '@/components/atoms/Button';
import PageMark from '@/components/atoms/PageMark';
import Skeleton from '@/components/atoms/Skeleton';
import { ErrorState, LoadingState } from '@/components/molecules/StateViews';
import ConfirmDialog from '@/components/organisms/ConfirmDialog';
import { toast } from '@/components/ui/use-toast';
import PageLayout from '@/layout/PageLayout';
import { orderedDayKeys } from '@/lib/week';
import { useSetupReturn } from '@/shared/setup';
import { useSaveDraft, useScheduleExceptions, useSettings, type SettingsSnapshot } from './api';
import ClientPreviewDialog from './components/ClientPreviewDialog';
import EmailPreviewDialog from './components/EmailPreviewDialog';
import { SaveFooter, SaveProblem } from './components/SaveBar';
import SettingsNav, { SEARCH_ID } from './components/SettingsNav';
import { useLeaveGuard } from './hooks/useLeaveGuard';
import { useOpener } from './hooks/useOpener';
import { useSettingsShortcuts } from './hooks/useSettingsShortcuts';
import {
	EMPTY_DRAFT,
	changedKeys,
	changedSections,
	currentRedirectMode,
	currentValues,
	draftReducer,
	savedRedirectMode,
} from './lib/draft';
import { visibleEntries } from './lib/exceptions';
import { scheduleError, type DayKey } from './lib/hours';
import {
	availabilityTab,
	legacyTabToPath,
	parseSettingsPath,
	settingsPath,
	targetPart,
} from './lib/routes';
import type { SaveOutcome } from './lib/save';
import { searchSettings } from './lib/search';
import { isEmailKind } from './lib/templates';
import { fieldError, hoursSlotId, siteHost, validateDraft } from './lib/validation';
import type { ValueKey } from './lib/values';
import { dayName } from './lib/hours';
import { sectionOfKey, sections as allSections, type SectionId } from './registry';
import AvailabilitySection from './sections/AvailabilitySection';
import BookingFormSection from './sections/BookingFormSection';
import NotificationsSection from './sections/NotificationsSection';
import PaymentsSection from './sections/PaymentsSection';
import ProfileSection from './sections/ProfileSection';
import RulesSection from './sections/RulesSection';
import TemplatesSection from './sections/TemplatesSection';
import { stripeReady } from './stripe/StripeRow';
import { fieldId, type SectionProps, type SettingsMemory } from './types';
import './settings.css';

type Problem = Extract< SaveOutcome, { kind: 'failed' | 'partial' } >;

interface FocusRequest {
	section: SectionId;
	part?: string;
	target?: string;
}

const SECTION_VIEWS: Record< SectionId, ( props: SectionProps ) => ReactNode > = {
	profile: ProfileSection,
	payments: PaymentsSection,
	availability: AvailabilitySection,
	rules: RulesSection,
	'booking-form': BookingFormSection,
	notifications: NotificationsSection,
	templates: TemplatesSection,
};

const PHONE = '(max-width: 760px)';

const targetElement = ( target: string ): HTMLElement | null =>
	document.getElementById( target ) ??
	document.getElementById( fieldId( target ) ) ??
	( target === 'availability'
		? document.querySelector< HTMLElement >( '.sb-settings-tabs [aria-pressed="true"]' )
		: null );

/**
 * Restarts the V8 "guide" highlight on the setting's row.
 * @param element
 */
const highlight = ( element: HTMLElement ) => {
	const row = element.closest< HTMLElement >( '.sb-settings-target' );
	if ( ! row ) {
		return;
	}
	row.classList.remove( 'is-found' );
	void row.offsetWidth;
	row.classList.add( 'is-found' );
	window.setTimeout( () => row.classList.remove( 'is-found' ), 1500 );
};

const SettingsSkeleton = () => (
	<LoadingState label={ __( 'Loading settings…', 'solo-booking' ) }>
		<div className="sb-settings">
			<div className="sb-settings-nav rounded-panel bg-surface shadow-panel outline-1 outline-outline">
				<Skeleton height={ 38 } radius={ 9 } />
				<div className="mt-6 grid gap-3">
					{ [ 0, 1, 2, 3, 4, 5, 6 ].map( row => (
						<Skeleton key={ row } height={ 22 } radius={ 7 } />
					) ) }
				</div>
			</div>
			<div className="sb-settings-editor rounded-panel bg-surface shadow-panel outline-1 outline-outline">
				<div className="sb-settings-hero">
					<Skeleton width="30%" height={ 22 } />
					<Skeleton width="45%" height={ 12 } className="mt-3" />
				</div>
				<div className="sb-settings-contents grid gap-5 py-7">
					<Skeleton width="25%" height={ 14 } />
					<div className="sb-settings-pair">
						<Skeleton height={ 39 } radius={ 9 } />
						<Skeleton height={ 39 } radius={ 9 } />
					</div>
					<Skeleton height={ 86 } radius={ 9 } />
				</div>
			</div>
		</div>
	</LoadingState>
);

interface ScreenProps {
	section: SectionId;
	part?: string;
	snapshot: SettingsSnapshot;
}

// Reference: design-concepts/coast-v8/settings.html, settings.js and settings.css.
const SettingsScreen = ( { section, part, snapshot }: ScreenProps ) => {
	const navigate = useNavigate();
	const location = useLocation();
	const setupReturn = useSetupReturn();
	const save = useSaveDraft();
	const exceptions = useScheduleExceptions();
	const [ draft, dispatch ] = useReducer( draftReducer, EMPTY_DRAFT );
	const [ query, setQuery ] = useState( '' );
	const [ expanded, setExpanded ] = useState( false );
	const [ problem, setProblem ] = useState< Problem | null >( null );
	const [ dialog, setDialog ] = useState< 'discard' | 'preview' | null >( null );
	const [ leaveHref, setLeaveHref ] = useState< string | null >( null );
	const [ focusRequest, setFocusRequest ] = useState< FocusRequest | null >( null );
	const memory = useRef< SettingsMemory >( {
		hours: new Map(),
		redirectUrl: snapshot.values.redirect_url,
	} );
	const searchRef = useRef< HTMLInputElement >( null );
	const retryRef = useRef< HTMLButtonElement >( null );
	const discarded = useRef( false );
	const opener = useOpener();
	const openDialog = ( name: 'discard' | 'preview' ) => {
		opener.remember();
		setDialog( name );
	};
	const closePreview = () => {
		setDialog( null );
		opener.restore();
	};

	const sectionList = useMemo( () => allSections(), [] );
	const weekOrder = useMemo( () => orderedDayKeys() as DayKey[], [] );
	const saved = snapshot.values;
	const values = currentValues( draft, saved );
	const redirectMode = currentRedirectMode( draft, saved );
	const dirty = changedSections( draft, saved );
	const host = siteHost( window.soloBooking?.site_url );
	const meta = sectionList.find( item => item.id === section )!;
	const results = query.trim()
		? searchSettings(
				sectionList,
				query,
				weekOrder.map( day => ( { key: day, name: dayName( day ) } ) ),
		  )
		: null;

	useEffect( () => {
		memory.current.redirectUrl = saved.redirect_url;
	}, [ saved.redirect_url ] );

	const go = ( target: SectionId, key = '', partOverride?: string ) => {
		const destination = targetPart( target, key, {
			allowCancel: values.allow_customer_cancel,
			redirectMode,
		} );
		const nextPart = partOverride ?? destination.part;
		const path = settingsPath( destination.section, nextPart );
		if ( path !== location.pathname ) {
			navigate( { pathname: path, search: location.search } );
		}
		setQuery( '' );
		setExpanded( false );
		setFocusRequest( {
			section: destination.section,
			part: nextPart || undefined,
			target: destination.target,
		} );
	};

	const route = ( next?: string ) =>
		navigate( { pathname: settingsPath( section, next ), search: location.search } );

	// After navigating: focus the setting (or the section heading), like V8 navigate().
	useEffect( () => {
		// Wait until the router shows the requested section.
		if (
			! focusRequest ||
			focusRequest.section !== section ||
			( focusRequest.part ?? '' ) !== ( part ?? '' )
		) {
			return;
		}
		const target = focusRequest.target ? targetElement( focusRequest.target ) : null;
		const node = target ?? document.getElementById( 'sb-settings-heading' );
		node?.focus( { preventScroll: true } );
		if ( target ) {
			target.scrollIntoView( { block: 'nearest' } );
			highlight( target );
		} else {
			const editor = document.getElementById( 'sb-settings-editor' );
			if (
				editor &&
				( editor.getBoundingClientRect().top < 60 || window.matchMedia( PHONE ).matches )
			) {
				editor.scrollIntoView( { block: 'start' } );
			}
		}
		setFocusRequest( null );
	}, [ focusRequest, section, part ] );

	useEffect( () => {
		if ( problem ) {
			retryRef.current?.focus();
			retryRef.current?.scrollIntoView( { block: 'center' } );
		}
	}, [ problem ] );

	const set: SectionProps[ 'set' ] = ( key, value ) => {
		dispatch( { type: 'set', key, value, saved } );
		dispatch( { type: 'clearError', key } );
	};

	const blur = ( key: string ) => {
		const message = changedKeys( draft, saved ).includes( key as ValueKey )
			? fieldError( key, values, host )
			: null;
		dispatch(
			message ? { type: 'setErrors', errors: { [ key ]: message } } : { type: 'clearError', key },
		);
	};

	// V8 checkHours: previews and saving wait until the weekly hours make sense.
	const hoursProblem = () => {
		const error = scheduleError( values.availability, weekOrder );
		if ( ! error ) {
			return false;
		}
		go( 'availability', hoursSlotId( error ), '' );
		return true;
	};

	const submit = async () => {
		if ( save.isPending || dirty.size === 0 ) {
			return;
		}
		const changed = changedKeys( draft, saved );
		const issue = validateDraft( values, changed, {
			redirectMode,
			redirectModeChanged: redirectMode !== savedRedirectMode( saved ),
			host,
			weekOrder,
		} );
		if ( issue ) {
			if ( issue.key !== 'availability' ) {
				dispatch( { type: 'setErrors', errors: { [ issue.key ]: issue.message } } );
			}
			go( issue.section, issue.target, issue.section === 'availability' ? '' : undefined );
			return;
		}
		setProblem( null );
		let outcome: SaveOutcome;
		try {
			outcome = await save.mutateAsync( { draft, saved, report: dispatch } );
		} catch ( error ) {
			outcome = { kind: 'failed', message: error instanceof Error ? error.message : '' };
		}
		if ( outcome.kind === 'saved' ) {
			memory.current.hours.clear();
			toast( { title: __( 'Settings saved', 'solo-booking' ) } );
			void setupReturn.onSaved();
		} else if ( outcome.kind === 'invalid' ) {
			const key = Object.keys( outcome.errors ).find( item => sectionOfKey( item ) );
			if ( key ) {
				go( sectionOfKey( key )!, key );
			}
		} else {
			setProblem( outcome );
		}
	};

	useSettingsShortcuts( {
		onSearch: () => {
			searchRef.current?.focus();
			searchRef.current?.select();
		},
		onSave: () => void submit(),
	} );
	useLeaveGuard( dirty.size > 0, setLeaveHref );

	const sectionProps: SectionProps = {
		values,
		saved,
		snapshot,
		draft,
		dispatch,
		set,
		blur,
		errors: draft.errors,
		redirectMode,
		part,
		route,
		go,
		memory: memory.current,
		weekOrder,
	};
	const View = SECTION_VIEWS[ section ];
	const dirtyLabels = sectionList
		.filter( item => dirty.has( item.id ) )
		.map( item => item.label.toLocaleLowerCase() )
		.join( ', ' );

	return (
		<PageLayout
			title={ __( 'Settings', 'solo-booking' ) }
			tile={ <PageMark name="settings" /> }
			summary={ __( 'Manage your business and booking preferences.', 'solo-booking' ) }
			actions={
				<Button icon="eye" onClick={ () => ! hoursProblem() && openDialog( 'preview' ) }>
					{ section === 'templates'
						? __( 'Preview email', 'solo-booking' )
						: __( 'Client preview', 'solo-booking' ) }
				</Button>
			}
		>
			<div className="sb-page">
				{ setupReturn.bar }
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
						onOpen={ ( id, key ) => go( id, key ) }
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
								saving={ save.isPending }
								onRetry={ () => void submit() }
							/>
						) }
						<SaveFooter
							changes={ dirty.size }
							saving={ save.isPending }
							onDiscard={ () => openDialog( 'discard' ) }
						/>
					</form>
				</div>
			</div>

			{ dialog === 'preview' &&
				( section === 'templates' ? (
					<EmailPreviewDialog
						kind={ isEmailKind( part ) ? part : 'confirmation' }
						values={ values }
						defaults={ snapshot.emailDefaults }
						onClose={ closePreview }
					/>
				) : (
					<ClientPreviewDialog
						section={ section }
						part={ part }
						values={ values }
						draft={ draft }
						entries={ visibleEntries( exceptions.data ?? [], draft ) }
						redirectMode={ redirectMode }
						cardReady={ stripeReady( snapshot ) }
						onClose={ closePreview }
					/>
				) ) }
			<ConfirmDialog
				open={ dialog === 'discard' }
				onOpenChange={ open => ! open && setDialog( null ) }
				title={ __( 'Discard changes?', 'solo-booking' ) }
				description={ sprintf(
					/* translators: %s: comma-separated list of settings sections, e.g. "business profile, booking rules" */
					__( 'Restore the saved settings for %s?', 'solo-booking' ),
					dirtyLabels,
				) }
				cancelLabel={ __( 'Keep editing', 'solo-booking' ) }
				confirmLabel={ __( 'Discard changes', 'solo-booking' ) }
				tone="danger"
				onConfirm={ () => {
					discarded.current = true;
					dispatch( { type: 'discard' } );
					setProblem( null );
					memory.current.hours.clear();
					memory.current.redirectUrl = saved.redirect_url;
					setDialog( null );
					toast( { title: __( 'Saved settings restored', 'solo-booking' ) } );
				} }
				onCloseAutoFocus={ event => {
					opener.keep( event );
					opener.restore(
						discarded.current ? document.getElementById( 'sb-settings-heading' ) : null,
					);
					discarded.current = false;
				} }
			/>
			<ConfirmDialog
				open={ leaveHref !== null }
				onOpenChange={ open => ! open && setLeaveHref( null ) }
				title={ __( 'Leave without saving?', 'solo-booking' ) }
				description={ sprintf(
					/* translators: %s: comma-separated list of settings sections with unsaved changes */
					__( 'Your changes to %s haven’t been saved.', 'solo-booking' ),
					dirtyLabels,
				) }
				cancelLabel={ __( 'Keep editing', 'solo-booking' ) }
				confirmLabel={ __( 'Leave without saving', 'solo-booking' ) }
				tone="danger"
				onConfirm={ () => {
					const href = leaveHref;
					dispatch( { type: 'discard' } );
					setLeaveHref( null );
					if ( href ) {
						window.location.assign( href );
					}
				} }
			/>
		</PageLayout>
	);
};

const Settings = () => {
	const params = useParams();
	const location = useLocation();
	const settings = useSettings();
	const parsed = parseSettingsPath( params.section, params.part );

	if ( ! parsed ) {
		return <Navigate replace to={ legacyTabToPath( location.search ) } />;
	}
	if ( settings.data ) {
		return (
			<SettingsScreen section={ parsed.section } part={ parsed.part } snapshot={ settings.data } />
		);
	}
	return (
		<PageLayout
			title={ __( 'Settings', 'solo-booking' ) }
			tile={ <PageMark name="settings" /> }
			summary={ __( 'Manage your business and booking preferences.', 'solo-booking' ) }
		>
			<div className="sb-page">
				{ settings.isError ? (
					<ErrorState
						title={ __( "Couldn't load your settings", 'solo-booking' ) }
						message={ settings.error.message }
						onRetry={ () => void settings.refetch() }
					/>
				) : (
					<SettingsSkeleton />
				) }
			</div>
		</PageLayout>
	);
};

export { SEARCH_ID, availabilityTab };
export default Settings;
