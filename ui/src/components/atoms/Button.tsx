import { forwardRef } from '@wordpress/element';
import type { ButtonHTMLAttributes } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import Icon, { type IconName } from './Icon';
import Spinner from './Spinner';

// Reference: design-concepts/coast-v8/style.css (#coast button, .primary, .plain, .mini).
export const buttonVariants = cva(
	'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap font-[550] leading-[1.25] tracking-[-0.015em] transition-[color,box-shadow,background-color,transform] duration-[140ms] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus enabled:active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-55',
	{
		variants: {
			variant: {
				secondary:
					'border border-line-strong bg-surface text-ink shadow-control enabled:hover:bg-surface-hover enabled:hover:shadow-control-hover',
				primary:
					'border border-primary-border bg-linear-to-b from-primary-from to-primary text-on-primary shadow-primary enabled:hover:bg-primary-hover enabled:hover:bg-none',
				plain:
					'h-auto! rounded-item px-[5px]! py-[5px] text-ui text-accent enabled:hover:underline',
				danger:
					'border border-line-strong bg-surface text-danger-fg shadow-control enabled:hover:bg-danger-bg enabled:hover:shadow-control-hover',
			},
			size: {
				md: 'h-[var(--sb-control-height)] rounded-control px-[15px] text-body',
				sm: 'h-[35px] rounded-control px-[13px] text-ui',
				xs: 'h-[29px] rounded-badge px-[10px] text-small',
			},
		},
		defaultVariants: { variant: 'secondary', size: 'md' },
	},
);

export interface ButtonProps
	extends ButtonHTMLAttributes< HTMLButtonElement >,
		VariantProps< typeof buttonVariants > {
	icon?: IconName;
	trailingIcon?: IconName;
	loading?: boolean;
	asChild?: boolean;
}

const Button = forwardRef< HTMLButtonElement, ButtonProps >(
	(
		{
			variant,
			size,
			icon,
			trailingIcon,
			loading,
			asChild,
			className,
			children,
			disabled,
			type = 'button',
			...props
		},
		ref,
	) => {
		const classes = cn( buttonVariants( { variant, size } ), className );
		if ( asChild ) {
			return (
				<Slot ref={ ref } className={ classes } { ...props }>
					{ children }
				</Slot>
			);
		}
		return (
			<button
				ref={ ref }
				type={ type }
				className={ classes }
				disabled={ disabled || loading }
				aria-busy={ loading || undefined }
				{ ...props }
			>
				{ loading ? <Spinner size={ 14 } /> : icon && <Icon name={ icon } size={ 16 } /> }
				{ children }
				{ trailingIcon && <Icon name={ trailingIcon } size={ 15 } /> }
			</button>
		);
	},
);

export default Button;
