import { __ } from '@wordpress/i18n';
import {
	ChoiceButtons,
	FieldPair,
	GroupTitle,
	Grouping,
	OptionRow,
	SelectField,
	ToggleRow,
	withValue,
} from '../components/parts';
import {
	advanceOptions,
	bufferOptions,
	cutoffOptions,
	hoursBeforeLabel,
	noticeOptions,
	storedDaysLabel,
	storedHoursLabel,
} from '../lib/options';
import { fieldId, type SectionProps } from '../types';

const RulesSection = ( { values, set, errors }: SectionProps ) => {
	const buffers = bufferOptions();
	return (
		<>
			<Grouping>
				<GroupTitle icon="clock">{ __( 'Booking window', 'solo-booking' ) }</GroupTitle>
				<FieldPair>
					<SelectField
						id={ fieldId( 'min_notice' ) }
						label={ __( 'Minimum notice', 'solo-booking' ) }
						hint={ __( 'How close to a session clients can book.', 'solo-booking' ) }
						value={ values.min_notice }
						options={ withValue(
							noticeOptions(),
							values.min_notice,
							storedHoursLabel( values.min_notice ),
						) }
						onChange={ value => set( 'min_notice', value ) }
						error={ errors.min_notice }
					/>
					<SelectField
						id={ fieldId( 'max_advance' ) }
						label={ __( 'Maximum advance booking', 'solo-booking' ) }
						hint={ __( 'How far ahead your calendar is open.', 'solo-booking' ) }
						value={ values.max_advance }
						options={ withValue(
							advanceOptions(),
							values.max_advance,
							storedDaysLabel( values.max_advance ),
						) }
						onChange={ value => set( 'max_advance', value ) }
						error={ errors.max_advance }
					/>
				</FieldPair>
				<OptionRow
					wrap
					title={ __( 'Buffer after sessions', 'solo-booking' ) }
					hint={ __( 'Used when a service has no buffer of its own.', 'solo-booking' ) }
				>
					<ChoiceButtons
						label={ __( 'Buffer after sessions', 'solo-booking' ) }
						value={ values.buffer_after }
						options={ withValue( buffers, values.buffer_after ).map( ( option, index ) => ( {
							...option,
							id: index === 0 ? fieldId( 'buffer_after' ) : undefined,
						} ) ) }
						onChange={ value => set( 'buffer_after', value ) }
					/>
					{ errors.buffer_after && (
						<small role="alert" className="sb-settings-invalid">
							{ errors.buffer_after }
						</small>
					) }
				</OptionRow>
			</Grouping>
			<Grouping>
				<GroupTitle icon="calendar">{ __( 'Cancellations', 'solo-booking' ) }</GroupTitle>
				<ToggleRow
					id={ fieldId( 'allow_customer_cancel' ) }
					title={ __( 'Allow clients to cancel', 'solo-booking' ) }
					hint={ __(
						'Include a cancellation link in confirmation emails. You’ll get an email when a client cancels.',
						'solo-booking',
					) }
					checked={ values.allow_customer_cancel }
					onChange={ checked => set( 'allow_customer_cancel', checked ) }
				/>
				{ values.allow_customer_cancel && (
					<SelectField
						id={ fieldId( 'cancel_cutoff_hours' ) }
						label={ __( 'Cancellation deadline', 'solo-booking' ) }
						hint={ __( 'After this point, clients must contact you.', 'solo-booking' ) }
						value={ values.cancel_cutoff_hours }
						options={ withValue(
							cutoffOptions(),
							values.cancel_cutoff_hours,
							hoursBeforeLabel( Number( values.cancel_cutoff_hours ) || 0 ),
						) }
						onChange={ value => set( 'cancel_cutoff_hours', value ) }
					/>
				) }
			</Grouping>
		</>
	);
};

export default RulesSection;
