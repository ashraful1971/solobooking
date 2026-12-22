import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// The design-system font sizes (design-system/theme.css) are `text-*` names that
// tailwind-merge would otherwise read as colours and drop next to `text-ink`.
const twMerge = extendTailwindMerge( {
	extend: {
		classGroups: {
			'font-size': [
				{
					text: [
						'caption',
						'meta',
						'small',
						'ui',
						'body',
						'copy',
						'heading',
						'subtitle',
						'stat',
						'title',
						'editorial',
					],
				},
			],
		},
	},
} );

export function cn( ...inputs: ClassValue[] ): string {
	return twMerge( clsx( inputs ) );
}
