import { useId } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import Icon from '@/components/atoms/Icon';
import { cn } from '@/lib/utils';
import type { StepKey } from '../lib/ownerState';

interface StepRowProps {
	index: number;
	stepKey: StepKey;
	title: string;
	description: string;
	action: string;
	done: boolean;
	current: boolean;
	locked: boolean;
	onAction: () => void;
}

// Reference: design-concepts/coast-v8/admin.css (.launch-step, .step-no, .now, .done).
const StepRow = ( {
	index,
	stepKey,
	title,
	description,
	action,
	done,
	current,
	locked,
	onAction,
}: StepRowProps ) => {
	const lockedId = useId();
	const manage =
		stepKey === 'publish' ? __( 'Manage', 'solo-booking' ) : __( 'Edit', 'solo-booking' );

	return (
		<li
			aria-current={ current ? 'step' : undefined }
			className="grid min-h-[110px] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 border-t border-line py-[19px] first:border-t-0 short:min-h-[91px] max-[1181px]:gap-[10px] max-[761px]:grid-cols-[32px_minmax(0,1fr)]"
		>
			<span
				className={ cn(
					'grid size-[33px] place-items-center rounded-full border text-ui font-[610]',
					done && 'border-switch-on bg-switch-on text-white',
					current && 'border-line-strong bg-surface-selected text-accent',
					! done && ! current && 'border-line bg-surface-sunken text-muted',
				) }
			>
				{ done ? (
					<>
						<Icon name="check" size={ 15 } />
						<span className="sr-only">{ __( 'Completed', 'solo-booking' ) }</span>
					</>
				) : (
					index + 1
				) }
			</span>
			<span className="min-w-0">
				<b className="block text-[15.5px] font-[615] tracking-[-0.025em] [overflow-wrap:anywhere]">
					{ title }
				</b>
				<small className="mt-1 block max-w-[395px] text-ui font-[425] leading-[1.48] text-muted [overflow-wrap:anywhere]">
					{ description }
				</small>
			</span>
			{ done ? (
				<Button
					variant="plain"
					trailingIcon="chevronRight"
					onClick={ onAction }
					className="max-[761px]:col-start-2 max-[761px]:justify-self-start"
				>
					{ manage }
				</Button>
			) : (
				<>
					<Button
						variant={ current && ! locked ? 'primary' : 'secondary' }
						trailingIcon={ current && ! locked ? 'arrowRight' : undefined }
						aria-disabled={ locked || undefined }
						aria-describedby={ locked ? lockedId : undefined }
						onClick={ () => ! locked && onAction() }
						className={ cn(
							'max-[761px]:col-start-2 max-[761px]:justify-self-start',
							locked &&
								'cursor-not-allowed border-line bg-surface-sunken text-quiet shadow-none hover:bg-surface-sunken',
						) }
					>
						{ action }
					</Button>
					{ locked && (
						<span id={ lockedId } className="sr-only">
							{ __( 'Finish the earlier steps first.', 'solo-booking' ) }
						</span>
					) }
				</>
			) }
		</li>
	);
};

export default StepRow;
