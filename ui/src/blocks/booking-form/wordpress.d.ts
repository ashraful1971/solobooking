declare module '@wordpress/blocks' {
	export function registerBlockType(name: string, settings: { edit: () => JSX.Element; save: () => null }): void;
}

declare module '@wordpress/block-editor' {
	export function useBlockProps(props?: Record<string, unknown>): Record<string, unknown>;
}
