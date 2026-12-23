import type { ReactElement, ReactNode } from 'react';
import { __ } from '@wordpress/i18n';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import { portalContainer } from '@/lib/portal';
import IconButton from '@/components/atoms/IconButton';

// Reference: design-concepts/coast-v8/style.css (#coast dialog, dialog::backdrop).
export const overlayClasses =
	'fixed inset-0 z-[var(--sb-z-overlay)] bg-backdrop backdrop-blur-[3px] animate-[sb-fade-in_var(--sb-duration-base)_ease-out]';

const dialogVariants = cva(
	'fixed start-1/2 top-1/2 z-[var(--sb-z-overlay)] flex max-h-[calc(100dvh-32px)] w-[94%] -translate-x-1/2 -translate-y-1/2 flex-col overflow-auto rounded-dialog border border-line-overlay bg-surface p-6 text-ink shadow-dialog animate-[sb-dialog-in_var(--sb-duration-medium)_var(--sb-ease-emphasis)] focus:outline-none rtl:translate-x-1/2',
	{
		variants: {
			size: {
				sm: 'max-w-[410px]',
				md: 'max-w-[530px]',
				lg: 'max-w-[695px]',
			},
		},
		defaultVariants: { size: 'sm' },
	},
);

interface DialogProps extends VariantProps< typeof dialogVariants > {
	open?: boolean;
	onOpenChange?: ( open: boolean ) => void;
	trigger?: ReactElement;
	title: string;
	description?: ReactNode;
	footer?: ReactNode;
	children?: ReactNode;
	role?: 'dialog' | 'alertdialog';
	className?: string;
	onCloseAutoFocus?: ( event: Event ) => void;
	onOpenAutoFocus?: ( event: Event ) => void;
}

const Dialog = ( {
	open,
	onOpenChange,
	trigger,
	title,
	description,
	footer,
	size,
	children,
	role = 'dialog',
	className,
	onCloseAutoFocus,
	onOpenAutoFocus,
}: DialogProps ) => (
	<DialogPrimitive.Root open={ open } onOpenChange={ onOpenChange }>
		{ trigger && <DialogPrimitive.Trigger asChild>{ trigger }</DialogPrimitive.Trigger> }
		<DialogPrimitive.Portal container={ portalContainer() }>
			<DialogPrimitive.Overlay className={ overlayClasses } />
			<DialogPrimitive.Content
				role={ role }
				onCloseAutoFocus={ onCloseAutoFocus }
				onOpenAutoFocus={ onOpenAutoFocus }
				className={ cn( dialogVariants( { size } ), className ) }
				{ ...( description ? {} : { 'aria-describedby': undefined } ) }
			>
				<div className="flex items-start justify-between gap-4">
					<DialogPrimitive.Title className="text-subtitle font-[640] tracking-[-0.03em]">
						{ title }
					</DialogPrimitive.Title>
					<DialogPrimitive.Close asChild>
						<IconButton
							icon="x"
							label={ __( 'Close', 'solo-booking' ) }
							variant="ghost"
							size="xs"
							tooltip={ false }
							className="-me-1 -mt-0.5"
						/>
					</DialogPrimitive.Close>
				</div>
				{ description && (
					<DialogPrimitive.Description className="mt-[5px] text-body text-muted">
						{ description }
					</DialogPrimitive.Description>
				) }
				{ children && <div className="mt-5">{ children }</div> }
				{ footer && <div className="mt-6 flex flex-wrap justify-end gap-[10px]">{ footer }</div> }
			</DialogPrimitive.Content>
		</DialogPrimitive.Portal>
	</DialogPrimitive.Root>
);

export const DialogClose = DialogPrimitive.Close;

export default Dialog;
