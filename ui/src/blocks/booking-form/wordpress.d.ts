declare module '@wordpress/blocks' {
	export function registerBlockType(name: string, settings: { edit: () => JSX.Element; save: () => null }): void;
}

declare module '@wordpress/block-editor' {
	export function useBlockProps(props?: Record<string, unknown>): Record<string, unknown>;
}

declare module '@wordpress/components' {
	import type { ReactNode } from 'react';
	export function Placeholder(props: {
		label?: string;
		instructions?: string;
		children?: ReactNode;
	}): JSX.Element;
	export function Button(props: {
		variant?: 'primary' | 'secondary' | 'tertiary' | 'link';
		href?: string;
		target?: string;
		rel?: string;
		children?: ReactNode;
	}): JSX.Element;
}
