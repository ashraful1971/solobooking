import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';

// Reference: design-concepts/coast-v8/style.css (.av and its colour sets).
export const AVATAR_TONES = [ 'lilac', 'aqua', 'mist', 'rose', 'honey' ] as const;
export type AvatarTone = ( typeof AVATAR_TONES )[ number ];

const avatarVariants = cva(
	'inline-flex shrink-0 select-none items-center justify-center rounded-full font-[590] leading-none tracking-normal',
	{
		variants: {
			tone: {
				lilac: 'bg-[var(--sb-palette-lilac-bg)] text-[var(--sb-palette-lilac-fg)]',
				aqua: 'bg-[var(--sb-palette-aqua-bg)] text-[var(--sb-palette-aqua-fg)]',
				mist: 'bg-surface-selected text-accent',
				rose: 'bg-[var(--sb-palette-rose-bg)] text-[var(--sb-palette-rose-fg)]',
				honey: 'bg-[var(--sb-palette-honey-bg)] text-[var(--sb-palette-honey-fg)]',
			},
			size: {
				md: 'size-[37px] text-[12.5px]',
				sm: 'size-[30px] text-[11px]',
				lg: 'size-[52px] text-[17px]',
				// The profile portrait (clients.css #portrait .av).
				xl: 'size-16 border-4 border-surface text-[21px] font-[600] shadow-avatar short:size-[57px] short:text-[19px]',
			},
		},
		defaultVariants: { size: 'md' },
	},
);

/**
 * Same seed, same tone — so a client keeps their colour across screens.
 * @param seed
 */
export const toneFor = ( seed: string ): AvatarTone => {
	let hash = 0;
	for ( const char of seed ) {
		hash = ( hash * 31 + char.charCodeAt( 0 ) ) % 2147483647;
	}
	return AVATAR_TONES[ hash % AVATAR_TONES.length ];
};

export const initialsOf = ( name: string ): string =>
	name
		.trim()
		.split( /\s+/ )
		.filter( Boolean )
		.map( word => [ ...word ][ 0 ] )
		.slice( 0, 2 )
		.join( '' )
		.toUpperCase() || '?';

interface AvatarProps {
	name: string;
	tone?: AvatarTone;
	seed?: string;
	size?: 'sm' | 'md' | 'lg' | 'xl';
	className?: string;
}

const Avatar = ( { name, tone, seed, size, className }: AvatarProps ) => (
	<span
		aria-hidden="true"
		className={ cn( avatarVariants( { tone: tone ?? toneFor( seed ?? name ), size } ), className ) }
	>
		{ initialsOf( name ) }
	</span>
);

export default Avatar;
