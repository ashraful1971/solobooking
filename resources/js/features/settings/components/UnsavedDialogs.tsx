import { __, sprintf } from '@wordpress/i18n';
import ConfirmDialog from '@/components/organisms/ConfirmDialog';

interface UnsavedDialogProps {
	open: boolean;
	/** Comma-separated names of the sections with unsaved changes. */
	sections: string;
	onCancel: () => void;
	onConfirm: () => void;
	onCloseAutoFocus?: ( event: Event ) => void;
}

export const DiscardDialog = ( {
	open,
	sections,
	onCancel,
	onConfirm,
	onCloseAutoFocus,
}: UnsavedDialogProps ) => (
	<ConfirmDialog
		open={ open }
		onOpenChange={ next => ! next && onCancel() }
		title={ __( 'Discard changes?', 'solo-booking' ) }
		description={ sprintf(
			/* translators: %s: comma-separated list of settings sections, e.g. "business profile, booking rules" */
			__( 'Restore the saved settings for %s?', 'solo-booking' ),
			sections,
		) }
		cancelLabel={ __( 'Keep editing', 'solo-booking' ) }
		confirmLabel={ __( 'Discard changes', 'solo-booking' ) }
		tone="danger"
		onConfirm={ onConfirm }
		onCloseAutoFocus={ onCloseAutoFocus }
	/>
);

export const LeaveDialog = ( { open, sections, onCancel, onConfirm }: UnsavedDialogProps ) => (
	<ConfirmDialog
		open={ open }
		onOpenChange={ next => ! next && onCancel() }
		title={ __( 'Leave without saving?', 'solo-booking' ) }
		description={ sprintf(
			/* translators: %s: comma-separated list of settings sections with unsaved changes */
			__( 'Your changes to %s haven’t been saved.', 'solo-booking' ),
			sections,
		) }
		cancelLabel={ __( 'Keep editing', 'solo-booking' ) }
		confirmLabel={ __( 'Leave without saving', 'solo-booking' ) }
		tone="danger"
		onConfirm={ onConfirm }
	/>
);
