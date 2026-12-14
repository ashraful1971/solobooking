import type { ReactNode } from 'react';
import { __ } from '@wordpress/i18n';
import Icon, { type IconName } from '@/components/atoms/Icon';

const centered = {
	display: 'flex',
	flexDirection: 'column',
	alignItems: 'center',
	justifyContent: 'center',
	gap: 12,
	padding: '56px 20px',
	textAlign: 'center',
} as const;

interface EmptyStateProps {
	icon: IconName;
	title: string;
	description: string;
	action?: ReactNode;
}

export const EmptyState = ( { icon, title, description, action }: EmptyStateProps ) => (
	<div style={ centered }>
		<div
			style={ {
				width: 52,
				height: 52,
				borderRadius: 14,
				background: 'var(--sb-accent-light)',
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
			} }
		>
			<Icon name={ icon } size={ 22 } stroke="var(--sb-accent)" />
		</div>
		<div style={ { fontWeight: 600, fontSize: 15 } }>{ title }</div>
		<div style={ { fontSize: 13.5, color: 'var(--sb-muted)', maxWidth: 340 } }>{ description }</div>
		{ action }
	</div>
);

interface ErrorStateProps {
	message?: string;
	onRetry: () => void;
}

export const ErrorState = ( { message, onRetry }: ErrorStateProps ) => (
	<div role="alert" style={ centered }>
		<div style={ { fontWeight: 600, fontSize: 15 } }>
			{ __( "We couldn't load this", 'solo-booking' ) }
		</div>
		<div style={ { fontSize: 13.5, color: 'var(--sb-muted)', maxWidth: 340 } }>
			{ message || __( 'Check your connection and try again.', 'solo-booking' ) }
		</div>
		<button type="button" className="sb-btn sb-btn-primary" onClick={ onRetry }>
			{ __( 'Try again', 'solo-booking' ) }
		</button>
	</div>
);
