import type { ReactElement } from 'react';
import { __ } from '@wordpress/i18n';
import * as AlertDialog from '@radix-ui/react-alert-dialog';
import { cn } from '@/lib/utils';
import { portalContainer } from '@/lib/portal';
import Button from '@/components/atoms/Button';
import { overlayClasses } from './Dialog';

interface ConfirmDialogProps {
	title: string;
	description: string;
	confirmLabel?: string;
	cancelLabel?: string;
	tone?: 'default' | 'danger';
	onConfirm: () => void;
	/** Opens the dialog; omit it to control the dialog with `open`. */
	children?: ReactElement;
	/** Controlled mode: the dialog stays open until the owner closes it, so a failure can be shown. */
	open?: boolean;
	onOpenChange?: ( open: boolean ) => void;
	busy?: boolean;
	error?: string;
	onCloseAutoFocus?: ( event: Event ) => void;
}

// Reference: design-concepts/coast-v8 (confirm dialogs, save-failed.png). Outside clicks
// don't dismiss; Escape and Cancel do.
const ConfirmDialog = ( {
	title,
	description,
	confirmLabel = __( 'Continue', 'solo-booking' ),
	cancelLabel = __( 'Cancel', 'solo-booking' ),
	tone = 'default',
	onConfirm,
	children,
	open,
	onOpenChange,
	busy,
	error,
	onCloseAutoFocus,
}: ConfirmDialogProps ) => (
	<AlertDialog.Root open={ open } onOpenChange={ onOpenChange }>
		{ children && <AlertDialog.Trigger asChild>{ children }</AlertDialog.Trigger> }
		<AlertDialog.Portal container={ portalContainer() }>
			<AlertDialog.Overlay className={ overlayClasses } />
			<AlertDialog.Content
				onCloseAutoFocus={ onCloseAutoFocus }
				className="fixed start-1/2 top-1/2 z-[var(--sb-z-overlay)] w-[94%] max-w-[410px] -translate-x-1/2 -translate-y-1/2 rounded-dialog border border-line-overlay bg-surface p-6 text-ink shadow-dialog animate-[sb-dialog-in_var(--sb-duration-medium)_var(--sb-ease-emphasis)] focus:outline-none rtl:translate-x-1/2"
			>
				<AlertDialog.Title className="text-subtitle font-[640] tracking-[-0.03em]">
					{ title }
				</AlertDialog.Title>
				<AlertDialog.Description className="mt-[5px] text-body leading-[1.5] text-muted">
					{ description }
				</AlertDialog.Description>
				{ error && (
					<p role="alert" className="mt-3 text-ui text-danger-fg">
						{ error }
					</p>
				) }
				<div className="mt-6 flex flex-wrap justify-end gap-[10px]">
					<AlertDialog.Cancel asChild>
						<Button disabled={ busy }>{ cancelLabel }</Button>
					</AlertDialog.Cancel>
					<AlertDialog.Action asChild>
						<Button
							variant="primary"
							loading={ busy }
							onClick={ event => {
								if ( open !== undefined ) {
									event.preventDefault();
								}
								onConfirm();
							} }
							className={ cn(
								tone === 'danger' &&
									'border-danger-fg from-danger-fg to-danger-fg enabled:hover:bg-danger-fg enabled:hover:brightness-110',
							) }
						>
							{ confirmLabel }
						</Button>
					</AlertDialog.Action>
				</div>
			</AlertDialog.Content>
		</AlertDialog.Portal>
	</AlertDialog.Root>
);

export default ConfirmDialog;
