import type { KeyboardEvent, RefObject } from 'react';
import { __, _n, sprintf } from '@wordpress/i18n';
import Icon from '@/components/atoms/Icon';
import Kbd from '@/components/atoms/Kbd';
import { cn } from '@/lib/utils';
import type { SearchResult } from '../lib/search';
import type { SectionId, SettingsSection } from '../registry';

export const SEARCH_ID = 'sb-settings-find';
const LIST_ID = 'sb-settings-sections';

interface SettingsNavProps {
	sections: SettingsSection[];
	results: SearchResult[] | null;
	current: SectionId;
	dirty: Set< SectionId >;
	query: string;
	onQuery: ( query: string ) => void;
	expanded: boolean;
	onExpanded: ( expanded: boolean ) => void;
	onOpen: ( section: SectionId, key?: string ) => void;
	searchRef: RefObject< HTMLInputElement >;
}

const items = ( list: HTMLElement | null ) =>
	Array.from( list?.querySelectorAll< HTMLButtonElement >( 'button[data-area]' ) ?? [] );

// Reference: design-concepts/coast-v8/settings.js (renderIndex) and settings.css (#directory).
const SettingsNav = ( {
	sections,
	results,
	current,
	dirty,
	query,
	onQuery,
	expanded,
	onExpanded,
	onOpen,
	searchRef,
}: SettingsNavProps ) => {
	const searching = results !== null;
	const total = results?.reduce( ( count, result ) => count + result.matches.length, 0 ) ?? 0;
	const currentLabel = sections.find( section => section.id === current )?.label ?? '';

	const onSearchKey = ( event: KeyboardEvent< HTMLInputElement > ) => {
		const list = document.getElementById( LIST_ID );
		if ( event.key === 'ArrowDown' ) {
			event.preventDefault();
			items( list )[ 0 ]?.focus();
		} else if ( event.key === 'Enter' ) {
			event.preventDefault();
			items( list )[ 0 ]?.click();
		} else if ( event.key === 'Escape' ) {
			event.preventDefault();
			onQuery( '' );
			searchRef.current?.blur();
		}
	};

	const onListKey = ( event: KeyboardEvent< HTMLDivElement > ) => {
		const buttons = items( event.currentTarget );
		const index = buttons.indexOf( event.target as HTMLButtonElement );
		if ( index < 0 ) {
			return;
		}
		if ( event.key === 'ArrowDown' || event.key === 'ArrowUp' ) {
			event.preventDefault();
			( buttons[ index + ( event.key === 'ArrowDown' ? 1 : -1 ) ] ?? searchRef.current )?.focus();
		} else if ( event.key === 'Escape' ) {
			event.preventDefault();
			onQuery( '' );
			searchRef.current?.focus();
		}
	};

	const dot = ( id: SectionId ) =>
		dirty.has( id ) && (
			<span
				role="img"
				className="sb-settings-dot"
				aria-label={ __( 'Unsaved changes', 'solo-booking' ) }
				title={ __( 'Unsaved changes', 'solo-booking' ) }
			/>
		);

	const item = ( section: SettingsSection, key: string, label: string ) => (
		<button
			key={ `${ section.id }-${ key }` }
			type="button"
			data-area={ section.id }
			aria-current={ ! searching && section.id === current ? 'page' : undefined }
			onClick={ () => onOpen( section.id, key || undefined ) }
		>
			<Icon name={ section.icon } size={ 18 } />
			<span>{ label }</span>
			{ dot( section.id ) }
			<Icon name="chevronRight" size={ 14 } />
		</button>
	);

	const list = () => {
		if ( results ) {
			if ( ! results.length ) {
				return (
					<div className="sb-settings-nothing">
						<b>{ __( 'No settings found', 'solo-booking' ) }</b>
						<p>{ __( 'Try “hours” or “email”.', 'solo-booking' ) }</p>
						<button
							type="button"
							className="sb-settings-clear"
							onClick={ () => {
								onQuery( '' );
								searchRef.current?.focus();
							} }
						>
							{ __( 'Clear search', 'solo-booking' ) }
						</button>
					</div>
				);
			}
			return results.map( result => (
				<div
					key={ result.section.id }
					role="group"
					aria-labelledby={ `sb-results-${ result.section.id }` }
				>
					<h3 id={ `sb-results-${ result.section.id }` }>{ result.section.label }</h3>
					{ result.matches.map( match => item( result.section, match.key, match.label ) ) }
				</div>
			) );
		}
		const groups = [ ...new Set( sections.map( section => section.group ) ) ];
		return groups.map( group => (
			<div key={ group } role="group" aria-label={ group }>
				<h3 aria-hidden="true">{ group }</h3>
				{ sections
					.filter( section => section.group === group )
					.map( section => item( section, '', section.label ) ) }
			</div>
		) );
	};

	return (
		<nav
			aria-label={ __( 'Settings sections', 'solo-booking' ) }
			className={ cn(
				'rounded-panel bg-surface shadow-panel outline-1 outline-outline',
				'sb-settings-nav',
				expanded && 'is-expanded',
				searching && 'is-searching',
			) }
		>
			<div className="sb-settings-find">
				{ /* eslint-disable-next-line jsx-a11y/label-has-associated-control -- the input is inside the label */ }
				<label className="sb-settings-search">
					<Icon name="search" size={ 15 } />
					<input
						ref={ searchRef }
						id={ SEARCH_ID }
						type="search"
						value={ query }
						placeholder={ __( 'Search settings', 'solo-booking' ) }
						aria-label={ __( 'Search settings', 'solo-booking' ) }
						aria-controls={ LIST_ID }
						aria-keyshortcuts="/"
						autoComplete="off"
						onChange={ event => onQuery( event.target.value ) }
						onKeyDown={ onSearchKey }
					/>
					<span className="sb-settings-kbd">
						<Kbd>/</Kbd>
					</span>
				</label>
				<button
					type="button"
					className="sb-settings-expand"
					aria-expanded={ expanded }
					aria-controls={ LIST_ID }
					onClick={ () => onExpanded( ! expanded ) }
				>
					<span>{ currentLabel }</span>
					<Icon name="chevronDown" size={ 16 } />
				</button>
			</div>
			<span role="status" className="sr-only">
				{ searching
					? sprintf(
							/* translators: %d: number of matching settings */
							_n( '%d matching setting', '%d matching settings', total, 'solo-booking' ),
							total,
					  )
					: '' }
			</span>
			{ /* eslint-disable-next-line jsx-a11y/no-static-element-interactions -- arrow keys move between the buttons inside */ }
			<div id={ LIST_ID } className="sb-settings-sections" onKeyDown={ onListKey }>
				{ list() }
			</div>
		</nav>
	);
};

export default SettingsNav;
