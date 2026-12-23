import { useEffect, useMemo, useReducer, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { useLocation, useNavigate } from 'react-router';
import { toast } from '@/lib/toast';
import { orderedDayKeys } from '@/lib/week';
import { useSetupReturn } from '@/shared/setup';
import { useSaveDraft, type SettingsSnapshot } from './api';
import { useLeaveGuard } from './hooks/useLeaveGuard';
import { useOpener } from './hooks/useOpener';
import { useSettingFocus } from './hooks/useSettingFocus';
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
import { dayName, scheduleError, type DayKey } from './lib/hours';
import { settingsPath, targetPart } from './lib/routes';
import type { SaveFailure, SaveOutcome } from './lib/save';
import { searchSettings } from './lib/search';
import { fieldError, hoursSlotId, siteHost, validateDraft } from './lib/validation';
import type { ValueKey } from './lib/values';
import { sectionOfKey, sections as allSections, type SectionId } from './registry';
import type { SectionProps, SettingsMemory } from './types';

export interface SettingsScreenProps {
	section: SectionId;
	part?: string;
	snapshot: SettingsSnapshot;
}

/**
 * The draft, saving, navigation, focus and dialogs of the Settings screen.
 * @param props
 * @param props.section
 * @param props.part
 * @param props.snapshot
 */
export function useSettingsScreen( { section, part, snapshot }: SettingsScreenProps ) {
	const navigate = useNavigate();
	const location = useLocation();
	const setupReturn = useSetupReturn();
	const save = useSaveDraft();
	const [ draft, dispatch ] = useReducer( draftReducer, EMPTY_DRAFT );
	const [ query, setQuery ] = useState( '' );
	const [ expanded, setExpanded ] = useState( false );
	const [ problem, setProblem ] = useState< SaveFailure | null >( null );
	const [ dialog, setDialog ] = useState< 'discard' | 'preview' | null >( null );
	const [ leaveHref, setLeaveHref ] = useState< string | null >( null );
	const requestFocus = useSettingFocus( section, part );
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
	const openPreview = () => {
		if ( ! hoursProblem() ) {
			openDialog( 'preview' );
		}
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
		requestFocus( {
			section: destination.section,
			part: nextPart || undefined,
			target: destination.target,
		} );
	};

	const route = ( next?: string ) =>
		navigate( { pathname: settingsPath( section, next ), search: location.search } );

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
	const dirtyLabels = sectionList
		.filter( item => dirty.has( item.id ) )
		.map( item => item.label.toLocaleLowerCase() )
		.join( ', ' );

	const discard = () => {
		discarded.current = true;
		dispatch( { type: 'discard' } );
		setProblem( null );
		memory.current.hours.clear();
		memory.current.redirectUrl = saved.redirect_url;
		setDialog( null );
		toast( { title: __( 'Saved settings restored', 'solo-booking' ) } );
	};
	const afterDiscardDialog = ( event: Event ) => {
		opener.keep( event );
		opener.restore( discarded.current ? document.getElementById( 'sb-settings-heading' ) : null );
		discarded.current = false;
	};
	const leave = () => {
		const href = leaveHref;
		dispatch( { type: 'discard' } );
		setLeaveHref( null );
		if ( href ) {
			window.location.assign( href );
		}
	};

	return {
		setupBar: setupReturn.bar,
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
		saving: save.isPending,
		submit,
		problem,
		retryRef,
		dialog,
		openPreview,
		closePreview,
		openDiscard: () => openDialog( 'discard' ),
		closeDiscard: () => setDialog( null ),
		discard,
		afterDiscardDialog,
		leaveHref,
		stay: () => setLeaveHref( null ),
		leave,
	};
}
