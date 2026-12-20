import type { ReactNode } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import Icon, { type IconName } from '@/components/atoms/Icon';
import CountBadge from '@/components/atoms/CountBadge';

// Reference: design-concepts/coast-v8/style.css (.section-heading, .pending, .resolved).
// Bleeds to the edges of its Panel; the icon hides when the owner turns section icons off.
const headingVariants = cva(
	'-mx-[var(--sb-inset)] -mt-[var(--sb-panel-top)] flex min-h-[var(--sb-heading-height)] items-center justify-between gap-3 border-b px-[var(--sb-inset)]',
	{
		variants: {
			tone: {
				default:
					'border-line-heading bg-linear-[105deg] from-heading-from to-heading-to [--icon:var(--sb-color-heading-icon)]',
				attention:
					'border-heading-warm-border bg-linear-[100deg] from-heading-warm-from to-heading-warm-to [--icon:var(--sb-color-heading-warm-icon)]',
				resolved:
					'border-heading-success-border bg-linear-[100deg] from-heading-success-from to-heading-success-to [--icon:var(--sb-color-success-fg)]',
			},
		},
		defaultVariants: { tone: 'default' },
	},
);

/**
 * The heading band without a title, for panels whose heading holds tabs or tools.
 * @param tone
 */
export const sectionHeadingClasses = ( tone?: VariantProps< typeof headingVariants >[ 'tone' ] ) =>
	headingVariants( { tone } );

interface SectionHeadingProps extends VariantProps< typeof headingVariants > {
	title: string;
	icon?: IconName;
	count?: number;
	actions?: ReactNode;
	as?: 'h2' | 'h3';
	id?: string;
	className?: string;
}

const SectionHeading = ( {
	title,
	icon,
	count,
	tone,
	actions,
	as: Tag = 'h2',
	id,
	className,
}: SectionHeadingProps ) => (
	<div className={ cn( headingVariants( { tone } ), className ) }>
		<Tag
			id={ id }
			className="flex items-center gap-[10px] text-heading font-[630] tracking-[-0.028em]"
		>
			{ icon && (
				<Icon
					name={ icon }
					size={ 18 }
					strokeWidth={ 1.85 }
					className="sb-section-icon text-[var(--icon)]"
				/>
			) }
			{ title }
			{ count !== undefined && <CountBadge count={ count } /> }
		</Tag>
		{ actions && <div className="flex items-center gap-2">{ actions }</div> }
	</div>
);

export default SectionHeading;
