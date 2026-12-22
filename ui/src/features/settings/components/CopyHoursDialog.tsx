import { useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import Dialog from '@/components/organisms/Dialog';
import { dayName, rangesText, type DayKey, type Range } from '../lib/hours';

interface CopyHoursDialogProps {
	day: DayKey;
	ranges: Range[];
	order: readonly DayKey[];
	onCopy: ( days: DayKey[] ) => void;
	onClose: () => void;
}

const WEEKDAYS: DayKey[] = [ 'monday', 'tuesday', 'wednesday', 'thursday', 'friday' ];

// Reference: design-concepts/coast-v8/settings.js (copyDay).
const CopyHoursDialog = ( { day, ranges, order, onCopy, onClose }: CopyHoursDialogProps ) => {
	const [ selected, setSelected ] = useState< DayKey[] >(
		WEEKDAYS.filter( weekday => weekday !== day ),
	);

	return (
		<Dialog
			open
			onOpenChange={ open => ! open && onClose() }
			// The opener gets focus back from the parent (hooks/useOpener).
			onCloseAutoFocus={ event => event.preventDefault() }
			title={ sprintf(
				/* translators: %s: weekday name */
				__( 'Copy %s hours', 'solo-booking' ),
				dayName( day ),
			) }
		>
			<form
				className="grid gap-[15px]"
				onSubmit={ event => {
					event.preventDefault();
					// React bubbles portal events to the settings form; keep this submit to the dialog.
					event.stopPropagation();
					onCopy( order.filter( item => selected.includes( item ) ) );
				} }
			>
				<p className="font-[560] text-ink">{ rangesText( ranges ) }</p>
				<p className="text-small text-muted">
					{ __( 'Replace the hours on the days you select.', 'solo-booking' ) }
				</p>
				<fieldset className="sb-settings-check-days">
					<legend className="sr-only">{ __( 'Days to copy to', 'solo-booking' ) }</legend>
					{ order
						.filter( item => item !== day )
						.map( item => (
							// eslint-disable-next-line jsx-a11y/label-has-associated-control -- the checkbox is inside the label
							<label key={ item }>
								<input
									type="checkbox"
									checked={ selected.includes( item ) }
									onChange={ event =>
										setSelected( current =>
											event.target.checked
												? [ ...current, item ]
												: current.filter( value => value !== item ),
										)
									}
								/>
								{ dayName( item ) }
							</label>
						) ) }
				</fieldset>
				<div className="mt-2 flex flex-wrap justify-end gap-[10px]">
					<Button onClick={ onClose }>{ __( 'Cancel', 'solo-booking' ) }</Button>
					<Button type="submit" variant="primary" disabled={ selected.length === 0 }>
						{ __( 'Copy hours', 'solo-booking' ) }
					</Button>
				</div>
			</form>
		</Dialog>
	);
};

export default CopyHoursDialog;
