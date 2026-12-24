import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import { Input, Select } from '@/components/atoms/Input';
import Switch from '@/components/atoms/Switch';
import FormField from '@/components/molecules/FormField';
import Dialog from '@/components/organisms/Dialog';
import { minutesLabel, timeOptions } from '../lib/hours';
import { overlapsSameType, type DateEntry } from '../lib/exceptions';
import type { ExceptionType, PendingException } from '../lib/draft';

// The server cannot parse a 24:00 wall time, so date entries end at 23:45 at the latest.
const LAST_END = 1425;

interface AddDateDialogProps {
	today: string;
	entries: DateEntry[];
	onAdd: ( entry: Omit< PendingException, 'tempId' > ) => void;
	onClose: () => void;
}

// Reference: design-concepts/coast-v8/settings.js (addException).
const AddDateDialog = ( { today, entries, onAdd, onClose }: AddDateDialogProps ) => {
	const [ date, setDate ] = useState( today );
	const [ type, setType ] = useState< ExceptionType >( 'block' );
	const [ allDay, setAllDay ] = useState( true );
	const [ start, setStart ] = useState( 540 );
	const [ end, setEnd ] = useState( 1020 );
	const [ title, setTitle ] = useState( '' );
	const [ errors, setErrors ] = useState< { date?: string; end?: string } >( {} );
	const wholeDay = type === 'block' && allDay;

	const check = () => {
		const next: { date?: string; end?: string } = {};
		if ( ! /^\d{4}-\d{2}-\d{2}$/.test( date ) ) {
			next.date = __( 'Please complete this field.', 'solo-booking' );
		} else if ( date < today ) {
			next.date = __( 'Choose today or a later date.', 'solo-booking' );
		}
		if ( ! wholeDay && end <= start ) {
			next.end = __( 'End time must be later than start.', 'solo-booking' );
		}
		const entry = {
			type,
			date,
			title: title.trim(),
			start: wholeDay ? 0 : start,
			end: wholeDay ? 1440 : end,
		};
		if ( ! next.date && ! next.end && overlapsSameType( entries, entry ) ) {
			next.date = __(
				'This overlaps another entry of the same type. Choose a different date or time.',
				'solo-booking',
			);
		}
		setErrors( next );
		return Object.keys( next ).length ? null : entry;
	};

	return (
		<Dialog
			open
			onOpenChange={ open => ! open && onClose() }
			// The opener gets focus back from the parent (hooks/useOpener).
			onCloseAutoFocus={ event => event.preventDefault() }
			title={ __( 'Add date', 'solo-booking' ) }
		>
			<form
				noValidate
				className="grid gap-[15px]"
				onSubmit={ event => {
					event.preventDefault();
					// React bubbles portal events to the settings form; keep this submit to the dialog.
					event.stopPropagation();
					const entry = check();
					if ( entry ) {
						onAdd( entry );
					}
				} }
			>
				<div className="sb-settings-pair">
					<FormField label={ __( 'Date', 'solo-booking' ) } error={ errors.date }>
						<Input
							type="date"
							required
							min={ today }
							value={ date }
							onChange={ event => {
								setDate( event.target.value );
								setErrors( current => ( { ...current, date: undefined } ) );
							} }
						/>
					</FormField>
					<FormField label={ __( 'Schedule', 'solo-booking' ) }>
						<Select
							value={ type }
							onChange={ event => setType( event.target.value as ExceptionType ) }
						>
							<option value="block">{ __( 'Time off', 'solo-booking' ) }</option>
							<option value="open">{ __( 'Custom hours', 'solo-booking' ) }</option>
						</Select>
					</FormField>
				</div>
				{ type === 'block' && (
					<Switch
						label={ __( 'All day', 'solo-booking' ) }
						checked={ allDay }
						onCheckedChange={ setAllDay }
					/>
				) }
				{ ! wholeDay && (
					<div className="sb-settings-pair">
						<FormField label={ __( 'Start', 'solo-booking' ) }>
							<Select
								value={ start }
								onChange={ event => setStart( Number( event.target.value ) ) }
							>
								{ timeOptions( false, start, LAST_END ).map( minutes => (
									<option key={ minutes } value={ minutes }>
										{ minutesLabel( minutes ) }
									</option>
								) ) }
							</Select>
						</FormField>
						<FormField label={ __( 'End', 'solo-booking' ) } error={ errors.end }>
							<Select
								value={ end }
								onChange={ event => {
									setEnd( Number( event.target.value ) );
									setErrors( current => ( { ...current, end: undefined } ) );
								} }
							>
								{ timeOptions( true, end, LAST_END ).map( minutes => (
									<option key={ minutes } value={ minutes }>
										{ minutesLabel( minutes ) }
									</option>
								) ) }
							</Select>
						</FormField>
					</div>
				) }
				<FormField
					label={
						<>
							{ __( 'Label', 'solo-booking' ) }{ ' ' }
							<span className="font-[400] text-muted">{ __( 'Optional', 'solo-booking' ) }</span>
						</>
					}
				>
					<Input
						value={ title }
						maxLength={ 100 }
						placeholder={ __( 'e.g. Winter break', 'solo-booking' ) }
						onChange={ event => setTitle( event.target.value ) }
					/>
				</FormField>
				<p className="text-small text-muted">
					{ __( 'Existing appointments will stay on your calendar.', 'solo-booking' ) }
				</p>
				<div className="mt-2 flex flex-wrap justify-end gap-[10px]">
					<Button onClick={ onClose }>{ __( 'Cancel', 'solo-booking' ) }</Button>
					<Button type="submit" variant="primary">
						{ __( 'Add date', 'solo-booking' ) }
					</Button>
				</div>
			</form>
		</Dialog>
	);
};

export default AddDateDialog;
