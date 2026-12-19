import { forwardRef } from '@wordpress/element';
import type { ButtonHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import Tooltip from '@/components/molecules/Tooltip';
import Icon, { type IconName } from './Icon';

// Reference: design-concepts/coast-v8/style.css (.icon, .switcher, .mini).
const iconButtonVariants = cva(
	'inline-flex shrink-0 cursor-pointer items-center justify-center text-ink-soft transition-[color,box-shadow,background-color,border-color] duration-[140ms] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-55',
	{
		variants: {
			variant: {
				outline:
					'border border-line-strong bg-surface shadow-control enabled:hover:bg-surface-hover enabled:hover:shadow-control-hover',
				ghost:
					'border border-transparent bg-transparent enabled:hover:border-line-strong enabled:hover:bg-surface aria-expanded:border-line-strong aria-expanded:bg-surface aria-pressed:border-line-strong aria-pressed:bg-surface',
			},
			size: {
				md: 'size-[var(--sb-control-height)] rounded-control',
				sm: 'size-[35px] rounded-control',
				xs: 'h-[29px] w-[28px] rounded-badge',
			},
		},
		defaultVariants: { variant: 'outline', size: 'md' },
	},
);

const ICON_SIZE = { md: 18, sm: 16, xs: 15 } as const;

export interface IconButtonProps
	extends Omit< ButtonHTMLAttributes< HTMLButtonElement >, 'children' | 'aria-label' >,
		VariantProps< typeof iconButtonVariants > {
	icon: IconName;
	/** Accessible name; also shown as the tooltip. */
	label: string;
	pressed?: boolean;
	tooltip?: boolean;
}

const IconButton = forwardRef< HTMLButtonElement, IconButtonProps >(
	(
		{ icon, label, variant, size, pressed, tooltip = true, className, type = 'button', ...props },
		ref,
	) => {
		const button = (
			<button
				ref={ ref }
				type={ type }
				aria-label={ label }
				aria-pressed={ pressed }
				className={ cn( iconButtonVariants( { variant, size } ), className ) }
				{ ...props }
			>
				<Icon name={ icon } size={ ICON_SIZE[ size ?? 'md' ] } />
			</button>
		);
		return tooltip ? <Tooltip content={ label }>{ button }</Tooltip> : button;
	},
);

export default IconButton;
