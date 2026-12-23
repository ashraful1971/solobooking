import { forwardRef } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import Icon from '@/components/atoms/Icon';
import Notice from '@/components/molecules/Notice';
import type { SaveOutcome } from '../lib/save';

interface SaveFooterProps {
	changes: number;
	saving: boolean;
	onDiscard: () => void;
}

// Reference: design-concepts/coast-v8/settings.js (saveState) and settings.css (#save-line).
export const SaveFooter = ( { changes, saving, onDiscard }: SaveFooterProps ) => (
	<div className="sb-settings-footer">
		<span role="status" className="sb-settings-saved" data-dirty={ changes > 0 || undefined }>
			{ changes > 0 ? (
				<>
					<span aria-hidden="true" className="sb-settings-dot" />
					{ changes === 1
						? __( 'Unsaved changes', 'solo-booking' )
						: sprintf(
								/* translators: %d: number of settings sections with unsaved changes */
								_n(
									'Unsaved changes in %d section',
									'Unsaved changes in %d sections',
									changes,
									'solo-booking',
								),
								changes,
						  ) }
				</>
			) : (
				<>
					<Icon name="checkCircle" size={ 16 } />
					{ __( 'All changes saved', 'solo-booking' ) }
				</>
			) }
		</span>
		<div className="sb-settings-footer-actions">
			{ changes > 0 && (
				<Button onClick={ onDiscard } disabled={ saving }>
					{ __( 'Discard', 'solo-booking' ) }
				</Button>
			) }
			<Button
				type="submit"
				variant="primary"
				icon="check"
				loading={ saving }
				disabled={ changes === 0 }
				className="disabled:cursor-default disabled:border-transparent disabled:bg-[var(--sb-color-settings-save-idle)] disabled:bg-none disabled:text-[var(--sb-color-settings-save-idle-text)] disabled:opacity-100 disabled:shadow-none"
			>
				{ __( 'Save changes', 'solo-booking' ) }
			</Button>
		</div>
	</div>
);

type Problem = Extract< SaveOutcome, { kind: 'failed' | 'partial' } >;

/** Reference: design-concepts/coast-v8/admin.js (coastSaveProblem) and save-failed.png. */
export const SaveProblem = forwardRef<
	HTMLButtonElement,
	{ problem: Problem; onRetry: () => void; saving: boolean }
>( ( { problem, onRetry, saving }, ref ) => (
	<Notice
		tone="warning"
		live="assertive"
		className="sb-settings-problem"
		action={
			<Button ref={ ref } size="sm" onClick={ onRetry } loading={ saving }>
				{ __( 'Try again', 'solo-booking' ) }
			</Button>
		}
	>
		<span className="flex items-center gap-3">
			<Icon name="alert" size={ 18 } />
			<span>
				<b className="block font-[600]">
					{ problem.kind === 'partial'
						? sprintf(
								/* translators: %d: number of date changes still in the draft */
								_n(
									'%d date change wasn’t saved',
									'%d date changes weren’t saved',
									problem.remaining,
									'solo-booking',
								),
								problem.remaining,
						  )
						: __( 'Changes weren’t saved', 'solo-booking' ) }
				</b>
				<small className="block">
					{ problem.kind === 'partial'
						? __( 'Your other changes are saved. The rest is still in your draft.', 'solo-booking' )
						: __( 'Your draft is still here. Check your connection and retry.', 'solo-booking' ) }
				</small>
			</span>
		</span>
	</Notice>
) );
