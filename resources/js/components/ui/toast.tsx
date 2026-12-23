import * as React from 'react';
import * as ToastPrimitives from '@radix-ui/react-toast';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

// Reference: design-concepts/coast-v8/admin.css (#toast, #toast.bad-news).
const ToastProvider = ToastPrimitives.Provider;

const ToastViewport = React.forwardRef<
	React.ElementRef< typeof ToastPrimitives.Viewport >,
	React.ComponentPropsWithoutRef< typeof ToastPrimitives.Viewport >
>( ( { className, ...props }, ref ) => (
	// A <div> rather than Radix's <ol>: its toasts are role="status", not list items (axe `list`).
	<ToastPrimitives.Viewport ref={ ref } asChild { ...props }>
		<div
			className={ cn(
				'fixed start-1/2 bottom-[25px] z-[var(--sb-z-toast)] flex w-max max-w-[92vw] -translate-x-1/2 flex-col gap-2 outline-none rtl:translate-x-1/2',
				className,
			) }
		/>
	</ToastPrimitives.Viewport>
) );
ToastViewport.displayName = ToastPrimitives.Viewport.displayName;

const toastVariants = cva(
	'flex items-center gap-2 rounded-control px-[15px] py-[10px] text-start text-ui text-white shadow-toast animate-[sb-enter_var(--sb-duration-fast)_ease-out] data-[state=closed]:animate-[sb-fade-out_var(--sb-duration-fast)_ease-in_forwards]',
	{
		variants: {
			variant: {
				default: 'bg-toast',
				success: 'bg-toast',
				destructive: 'bg-toast-error',
			},
		},
		defaultVariants: { variant: 'default' },
	},
);

const Toast = React.forwardRef<
	React.ElementRef< typeof ToastPrimitives.Root >,
	React.ComponentPropsWithoutRef< typeof ToastPrimitives.Root > &
		VariantProps< typeof toastVariants >
>( ( { className, variant, children, ...props }, ref ) => (
	<ToastPrimitives.Root
		ref={ ref }
		type={ variant === 'destructive' ? 'foreground' : 'background' }
		asChild
		{ ...props }
	>
		<div className={ cn( toastVariants( { variant } ), className ) }>{ children }</div>
	</ToastPrimitives.Root>
) );
Toast.displayName = ToastPrimitives.Root.displayName;

const ToastAction = ToastPrimitives.Action;

const ToastTitle = React.forwardRef<
	React.ElementRef< typeof ToastPrimitives.Title >,
	React.ComponentPropsWithoutRef< typeof ToastPrimitives.Title >
>( ( { className, ...props }, ref ) => (
	<ToastPrimitives.Title ref={ ref } className={ cn( 'font-[550]', className ) } { ...props } />
) );
ToastTitle.displayName = ToastPrimitives.Title.displayName;

const ToastDescription = React.forwardRef<
	React.ElementRef< typeof ToastPrimitives.Description >,
	React.ComponentPropsWithoutRef< typeof ToastPrimitives.Description >
>( ( { className, ...props }, ref ) => (
	<ToastPrimitives.Description
		ref={ ref }
		className={ cn( 'opacity-85', className ) }
		{ ...props }
	/>
) );
ToastDescription.displayName = ToastPrimitives.Description.displayName;

export { ToastProvider, ToastViewport, Toast, ToastTitle, ToastDescription, ToastAction };

export type ToastProps = React.ComponentPropsWithoutRef< typeof Toast >;
export type ToastActionElement = React.ReactElement< typeof ToastAction >;
