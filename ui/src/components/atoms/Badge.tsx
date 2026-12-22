import type { ReactNode } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

// Reference: design-concepts/coast-v8/style.css (.badge and its tones).
const badgeVariants = cva(
	'inline-flex max-w-full items-center gap-[6px] whitespace-nowrap rounded-badge px-[9px] py-[5px] text-caption leading-none font-[540]',
	{
		variants: {
			tone: {
				success: 'bg-success-bg text-success-fg [--dot:var(--sb-color-success-dot)]',
				warning: 'bg-warning-bg text-warning-fg [--dot:var(--sb-color-warning-dot)]',
				info: 'bg-info-bg text-info-fg [--dot:var(--sb-color-info-dot)]',
				danger: 'bg-danger-bg text-danger-fg [--dot:var(--sb-color-danger-dot)]',
				neutral: 'bg-neutral-bg text-neutral-fg [--dot:var(--sb-color-neutral-dot)]',
			},
		},
		defaultVariants: { tone: 'neutral' },
	},
);

export type BadgeTone = NonNullable< VariantProps< typeof badgeVariants >[ 'tone' ] >;

interface BadgeProps {
	tone?: BadgeTone;
	dot?: boolean;
	className?: string;
	children: ReactNode;
}

const Badge = ( { tone, dot = true, className, children }: BadgeProps ) => (
	<span className={ cn( badgeVariants( { tone } ), className ) }>
		{ dot && (
			<span aria-hidden="true" className="size-[6px] shrink-0 rounded-full bg-[var(--dot)]" />
		) }
		{ /* A longer translation truncates inside a fixed column instead of spilling out of it. */ }
		<span className="min-w-0 text-ellipsis [overflow-x:clip]">{ children }</span>
	</span>
);

export default Badge;
