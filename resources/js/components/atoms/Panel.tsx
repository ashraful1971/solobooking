import type { HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

// Reference: design-concepts/coast-v8/style.css (.panel, .next).
const panelVariants = cva( 'overflow-hidden rounded-panel shadow-panel outline-1 outline-outline', {
	variants: {
		tone: {
			default: 'bg-surface',
			warm: 'bg-surface-warm outline-outline-warm',
		},
		padded: {
			true: 'px-[var(--sb-inset)] py-[var(--sb-panel-top)]',
			false: '',
		},
	},
	defaultVariants: { tone: 'default', padded: true },
} );

interface PanelProps extends HTMLAttributes< HTMLElement >, VariantProps< typeof panelVariants > {
	as?: 'section' | 'div' | 'article' | 'aside';
}

const Panel = ( { as: Tag = 'section', tone, padded, className, ...props }: PanelProps ) => (
	<Tag className={ cn( panelVariants( { tone, padded } ), className ) } { ...props } />
);

export default Panel;
