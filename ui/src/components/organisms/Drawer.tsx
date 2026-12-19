import { useState } from '@wordpress/element';
import type { ReactNode } from 'react';
import { __ } from '@wordpress/i18n';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { portalContainer } from '@/lib/portal';
import IconButton from '@/components/atoms/IconButton';
import { overlayClasses } from './Dialog';

interface DrawerProps {
	open: boolean;
	onOpenChange: ( open: boolean ) => void;
	title: string;
	ariaLabel?: string;
	actions?: ReactNode;
	children: ReactNode;
}

/**
 * Side sheet on V8 tokens (plugin pattern); full width at the WP mobile breakpoint.
 * @param root0
 * @param root0.open
 * @param root0.onOpenChange
 * @param root0.title
 * @param root0.ariaLabel
 * @param root0.actions
 * @param root0.children
 */
const Drawer = ( { open, onOpenChange, title, ariaLabel, actions, children }: DrawerProps ) => {
	// Drawers are opened by state, not a Radix Trigger, so remember the opener to refocus it.
	const [ opener ] = useState(
		() => portalContainer()?.ownerDocument.activeElement as HTMLElement | null,
	);

	return (
		<DialogPrimitive.Root open={ open } onOpenChange={ onOpenChange }>
			<DialogPrimitive.Portal container={ portalContainer() }>
				<DialogPrimitive.Overlay className={ overlayClasses } />
				<DialogPrimitive.Content
					aria-label={ ariaLabel }
					aria-describedby={ undefined }
					onCloseAutoFocus={ event => {
						event.preventDefault();
						opener?.focus();
					} }
					className="fixed inset-y-0 end-0 z-[var(--sb-z-overlay)] flex w-[400px] max-w-full flex-col overflow-auto border-s border-line-overlay bg-surface text-ink shadow-dialog animate-[sb-drawer-in_var(--sb-duration-slow)_var(--sb-ease-emphasis)] focus:outline-none rtl:animate-[sb-drawer-in-rtl_var(--sb-duration-slow)_var(--sb-ease-emphasis)] max-wp:w-full max-wp:border-s-0"
				>
					<div className="flex min-h-[var(--sb-heading-height)] shrink-0 items-center justify-between gap-3 border-b border-line-heading bg-linear-[105deg] from-heading-from to-heading-to px-6">
						<DialogPrimitive.Title className="text-heading font-[630] tracking-[-0.028em]">
							{ title }
						</DialogPrimitive.Title>
						<div className="flex items-center gap-2">
							{ actions }
							<DialogPrimitive.Close asChild>
								<IconButton
									icon="x"
									label={ __( 'Close', 'solo-booking' ) }
									variant="ghost"
									size="sm"
									tooltip={ false }
								/>
							</DialogPrimitive.Close>
						</div>
					</div>
					{ children }
				</DialogPrimitive.Content>
			</DialogPrimitive.Portal>
		</DialogPrimitive.Root>
	);
};

export default Drawer;
