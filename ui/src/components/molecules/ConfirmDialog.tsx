import type { ReactNode } from 'react';
import { __ } from '@wordpress/i18n';
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

interface ConfirmDialogProps {
	title: string;
	description: string;
	confirmLabel?: string;
	onConfirm: () => void;
	children: ReactNode;
}

const ConfirmDialog = ( {
	title,
	description,
	confirmLabel = __( 'Continue', 'solo-booking' ),
	onConfirm,
	children,
}: ConfirmDialogProps ) => (
	<AlertDialog>
		<AlertDialogTrigger asChild>{ children }</AlertDialogTrigger>
		<AlertDialogContent>
			<AlertDialogHeader>
				<AlertDialogTitle>{ title }</AlertDialogTitle>
				<AlertDialogDescription>{ description }</AlertDialogDescription>
			</AlertDialogHeader>
			<AlertDialogFooter>
				<AlertDialogCancel>{ __( 'Cancel', 'solo-booking' ) }</AlertDialogCancel>
				<AlertDialogAction onClick={ onConfirm }>{ confirmLabel }</AlertDialogAction>
			</AlertDialogFooter>
		</AlertDialogContent>
	</AlertDialog>
);

export default ConfirmDialog;
