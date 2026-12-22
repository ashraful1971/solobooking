import { __, sprintf } from '@wordpress/i18n';
import Switch from '@/components/atoms/Switch';
import IconButton from '@/components/atoms/IconButton';
import { Select } from '@/components/atoms/Input';
import { cn } from '@/lib/utils';
import {
	dayName,
	minutesLabel,
	timeOptions,
	type DayKey,
	type HoursError,
	type Range,
} from '../lib/hours';
import { hoursSlotId } from '../lib/validation';

interface DayRowProps {
	day: DayKey;
	ranges: Range[];
	error: HoursError | null;
	onToggle: ( on: boolean ) => void;
	onChange: ( index: number, edge: 0 | 1, minutes: number ) => void;
	onAdd: () => void;
	onRemove: ( index: number ) => void;
	onCopy: () => void;
}

// Reference: design-concepts/coast-v8/settings.js (slotRow).
const DayRow = ( {
	day,
	ranges,
	error,
	onToggle,
	onChange,
	onAdd,
	onRemove,
	onCopy,
}: DayRowProps ) => {
	const name = dayName( day );
	const errorId = `day-${ day }-error`;

	const timeSelect = ( index: number, edge: 0 | 1 ) => {
		const value = ranges[ index ][ edge ];
		const slot = { day, index, edge: edge === 0 ? ( 'start' as const ) : ( 'end' as const ) };
		const invalid = error?.index === index && error.edge === slot.edge;
		return (
			<Select
				id={ hoursSlotId( slot ) }
				aria-label={
					edge === 0
						? sprintf(
								/* translators: 1: weekday name, 2: range number */
								__( '%1$s start %2$d', 'solo-booking' ),
								name,
								index + 1,
						  )
						: sprintf(
								/* translators: 1: weekday name, 2: range number */
								__( '%1$s end %2$d', 'solo-booking' ),
								name,
								index + 1,
						  )
				}
				invalid={ invalid }
				aria-describedby={ invalid ? errorId : undefined }
				className="sb-settings-time h-[35px] min-h-[35px] w-[110px] py-[7px] ps-[9px] pe-[26px] text-ui font-[465] max-laptop:w-[104px] max-laptop:ps-[7px] max-laptop:text-sm"
				value={ value }
				onChange={ event => onChange( index, edge, Number( event.target.value ) ) }
			>
				{ timeOptions( edge === 1, value ).map( minutes => (
					<option key={ minutes } value={ minutes }>
						{ minutesLabel( minutes ) }
					</option>
				) ) }
			</Select>
		);
	};

	return (
		<div
			className={ cn(
				'sb-settings-slot-row sb-settings-target',
				ranges.length > 0 && 'has-hours',
			) }
		>
			<label htmlFor={ `day-${ day }` } className="sb-settings-day">
				<Switch
					id={ `day-${ day }` }
					checked={ ranges.length > 0 }
					onCheckedChange={ onToggle }
					label={ name }
					labelHidden
				/>
				{ name }
			</label>
			<div className="sb-settings-spans">
				{ ranges.length === 0 && <small>{ __( 'Unavailable', 'solo-booking' ) }</small> }
				{ ranges.map( ( range, index ) => (
					<div key={ index } className="sb-settings-range">
						{ timeSelect( index, 0 ) }
						<span aria-hidden="true">–</span>
						{ timeSelect( index, 1 ) }
						{ ranges.length > 1 && (
							<IconButton
								icon="x"
								variant="ghost"
								size="sm"
								label={ sprintf(
									/* translators: 1: weekday name, 2: range number */
									__( 'Remove %1$s hours %2$d', 'solo-booking' ),
									name,
									index + 1,
								) }
								onClick={ () => onRemove( index ) }
							/>
						) }
					</div>
				) ) }
			</div>
			{ ranges.length > 0 && (
				<div className="sb-settings-day-actions">
					<IconButton
						icon="plus"
						variant="ghost"
						size="sm"
						label={ sprintf(
							/* translators: %s: weekday name */
							__( 'Add hours on %s', 'solo-booking' ),
							name,
						) }
						onClick={ onAdd }
					/>
					<IconButton
						icon="copy"
						variant="ghost"
						size="sm"
						data-copy-day={ day }
						label={ sprintf(
							/* translators: %s: weekday name */
							__( 'Copy %s hours', 'solo-booking' ),
							name,
						) }
						onClick={ onCopy }
					/>
				</div>
			) }
			{ error && (
				<small id={ errorId } role="alert" className="sb-settings-invalid">
					{ error.message }
				</small>
			) }
		</div>
	);
};

export default DayRow;
