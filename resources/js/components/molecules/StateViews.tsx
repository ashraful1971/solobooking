import type { ReactNode } from 'react';
import { __ } from '@wordpress/i18n';
import Icon, { type IconName } from '@/components/atoms/Icon';
import Button from '@/components/atoms/Button';
import { cn } from '@/lib/utils';

// Reference: design-concepts/coast-v8 (.empty, .quiet-art .coast-mark, retry-load.png, .loading-note).
const QuietArt = ( { icon, warm }: { icon: IconName; warm?: boolean } ) => (
	<div
		aria-hidden="true"
		className="relative mx-auto grid h-[85px] w-[135px] place-items-center before:absolute before:h-[67px] before:w-[115px] before:rotate-12 before:rounded-[22px] before:bg-art-cool after:absolute after:h-[67px] after:w-[115px] after:-rotate-[13deg] after:rounded-[22px] after:bg-art-warm"
	>
		<span
			className={ cn(
				'relative z-[1] grid size-[60px] place-items-center rounded-[17px] bg-surface shadow-art',
				warm ? 'text-warning-fg' : 'text-accent',
			) }
		>
			<Icon name={ icon } size={ 22 } />
		</span>
	</div>
);

const Centered = ( { children, alert }: { children: ReactNode; alert?: boolean } ) => (
	<div
		role={ alert ? 'alert' : undefined }
		className="flex flex-col items-center gap-3 px-6 py-[58px] text-center"
	>
		{ children }
	</div>
);

const Title = ( { children }: { children: ReactNode } ) => (
	<h2 className="mt-3 font-display text-[23px] font-[560] tracking-[-0.03em]">{ children }</h2>
);

const Description = ( { children }: { children: ReactNode } ) => (
	<p className="max-w-[390px] text-body leading-[1.6] text-muted">{ children }</p>
);

interface EmptyStateProps {
	icon: IconName;
	title: string;
	description: string;
	action?: ReactNode;
}

export const EmptyState = ( { icon, title, description, action }: EmptyStateProps ) => (
	<Centered>
		<QuietArt icon={ icon } />
		<Title>{ title }</Title>
		<Description>{ description }</Description>
		{ action && <div className="mt-2 flex flex-wrap justify-center gap-[10px]">{ action }</div> }
	</Centered>
);

export const NoResults = ( { onClear }: { onClear: () => void } ) => (
	<Centered>
		<QuietArt icon="search" />
		<Title>{ __( 'Nothing matches', 'solo-booking' ) }</Title>
		<Description>{ __( 'Try another search or clear the filters.', 'solo-booking' ) }</Description>
		<Button onClick={ onClear }>{ __( 'Clear filters', 'solo-booking' ) }</Button>
	</Centered>
);

interface ErrorStateProps {
	title?: string;
	message?: string;
	onRetry: () => void;
}

export const ErrorState = ( { title, message, onRetry }: ErrorStateProps ) => (
	<Centered alert>
		<QuietArt icon="alert" warm />
		<Title>{ title ?? __( "We couldn't load this", 'solo-booking' ) }</Title>
		<Description>
			{ message || __( 'Check your connection and try again.', 'solo-booking' ) }
		</Description>
		<Button variant="primary" icon="retry" onClick={ onRetry }>
			{ __( 'Try again', 'solo-booking' ) }
		</Button>
	</Centered>
);

interface LoadingStateProps {
	label: string;
	children: ReactNode;
}

/**
 * Announces the wait once; the skeleton children are hidden from assistive tech.
 * @param root0
 * @param root0.label
 * @param root0.children
 */
export const LoadingState = ( { label, children }: LoadingStateProps ) => (
	<div role="status" aria-live="polite">
		<span className="sr-only">{ label }</span>
		<div aria-hidden="true">{ children }</div>
	</div>
);
