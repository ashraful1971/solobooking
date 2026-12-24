declare module '@wordpress/blocks' {
	import type { ComponentType } from 'react';
	export function registerBlockType< T extends Record< string, unknown > >(
		name: string,
		settings: {
			edit: ComponentType< {
				attributes: T;
				setAttributes: ( attributes: Partial< T > ) => void;
			} >;
			save: () => null;
		},
	): void;
}

declare module '@wordpress/block-editor' {
	import type { ReactNode } from 'react';
	export function useBlockProps( props?: Record< string, unknown > ): Record< string, unknown >;
	export function InspectorControls( props: { children?: ReactNode } ): JSX.Element;
}

declare module '@wordpress/components' {
	import type { ReactNode } from 'react';
	export function PanelBody( props: { title?: string; initialOpen?: boolean; children?: ReactNode } ): JSX.Element;
	export function RadioControl( props: {
		label?: string;
		help?: string;
		selected?: string;
		options: { label: string; value: string }[];
		onChange: ( value: string ) => void;
	} ): JSX.Element;
	export function Button( props: {
		variant?: 'primary' | 'secondary' | 'tertiary' | 'link';
		href?: string;
		target?: string;
		rel?: string;
		icon?: string | JSX.Element;
		children?: ReactNode;
	} ): JSX.Element;
}

interface SoloBookingBlockConfig {
	siteDesign?: string;
	settingsUrl?: string;
}

interface Window {
	soloBookingBlock?: SoloBookingBlockConfig;
}
