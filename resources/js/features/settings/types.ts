import type { SectionId } from './registry';
import type { Draft, DraftAction, RedirectMode } from './lib/draft';
import type { SettingsValues, ValueKey } from './lib/values';
import type { SettingsSnapshot } from './api';
import type { DayKey, Range } from './lib/hours';

/**
 * Element id of a setting's control, so search, validation and links can focus it.
 * @param key
 */
export const fieldId = ( key: string ) => `setting-${ key }`;

/** What the screen remembers during one visit (V8 previousHours and the redirect link). */
export interface SettingsMemory {
	hours: Map< DayKey, Range[] >;
	redirectUrl: string;
}

export interface SectionProps {
	memory: SettingsMemory;
	weekOrder: readonly DayKey[];
	values: SettingsValues;
	saved: SettingsValues;
	snapshot: SettingsSnapshot;
	draft: Draft;
	dispatch: ( action: DraftAction ) => void;
	set: < K extends ValueKey >( key: K, value: SettingsValues[ K ] ) => void;
	/** Validate a field when it loses focus. */
	blur: ( key: string ) => void;
	errors: Record< string, string >;
	redirectMode: RedirectMode;
	part?: string;
	/** Show another part of this section (a tab or an email type) without moving focus. */
	route: ( part?: string ) => void;
	/** Go to a section (and focus one of its settings). */
	go: ( section: SectionId, key?: string, part?: string ) => void;
}
