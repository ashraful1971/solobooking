import { __ } from '@wordpress/i18n';

// Mirrors PHP Constants\FormDesign (option `form_design`).
export type FormDesign = 'coast' | 'bloom' | 'tempo';

export const DEFAULT_FORM_DESIGN: FormDesign = 'coast';

export const PREVIEW_PARAM = 'sb_design_preview';

const VALUES: readonly FormDesign[] = [ 'coast', 'bloom', 'tempo' ];

export const formDesigns = (): { value: FormDesign; label: string; description: string }[] => [
	{
		value: 'coast',
		label: __( 'Coast', 'solo-booking' ),
		description: __( 'Guided steps', 'solo-booking' ),
	},
	{
		value: 'bloom',
		label: __( 'Bloom', 'solo-booking' ),
		description: __( 'Service cards', 'solo-booking' ),
	},
	{
		value: 'tempo',
		label: __( 'Tempo', 'solo-booking' ),
		description: __( 'Time first', 'solo-booking' ),
	},
];

export const isFormDesign = ( value: unknown ): value is FormDesign =>
	typeof value === 'string' && ( VALUES as readonly string[] ).includes( value );

export const designLabel = ( value: FormDesign ): string =>
	formDesigns().find( design => design.value === value )?.label ?? value;

/**
 * The booking page with an owner-only preview of a design (honoured only for administrators).
 * @param pageUrl
 * @param design
 */
export const previewUrl = ( pageUrl: string, design: FormDesign ): string => {
	const url = new URL( pageUrl );
	url.searchParams.set( PREVIEW_PARAM, design );
	return url.toString();
};
