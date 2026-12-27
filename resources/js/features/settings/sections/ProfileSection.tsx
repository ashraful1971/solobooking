import { __ } from '@wordpress/i18n';
import { useMemo } from '@wordpress/element';
import { FieldPair, GroupTitle, Grouping, SelectField, TextField } from '../components/parts';
import { timezoneOptions } from '../lib/timezones';
import { fieldId, type SectionProps } from '../types';

const ProfileSection = ( { values, set, blur, errors }: SectionProps ) => {
	const zones = useMemo(
		() => timezoneOptions( values.business_timezone ),
		[ values.business_timezone ],
	);

	return (
		<>
			<Grouping>
				<GroupTitle icon="person">{ __( 'Public details', 'solo-booking' ) }</GroupTitle>
				<FieldPair>
					<TextField
						id={ fieldId( 'name' ) }
						label={ __( 'Full name', 'solo-booking' ) }
						value={ values.name }
						required
						placeholder={ __( 'Your name', 'solo-booking' ) }
						onChange={ value => set( 'name', value ) }
						onBlur={ () => blur( 'name' ) }
						error={ errors.name }
					/>
					<TextField
						id={ fieldId( 'business_name' ) }
						label={ __( 'Business name', 'solo-booking' ) }
						value={ values.business_name }
						placeholder={ __( 'Your business or studio', 'solo-booking' ) }
						onChange={ value => set( 'business_name', value ) }
					/>
				</FieldPair>
				<TextField
					id={ fieldId( 'bio' ) }
					label={ __( 'Short bio', 'solo-booking' ) }
					hint={ __( 'Shown on your booking page.', 'solo-booking' ) }
					value={ values.bio }
					multiline
					placeholder={ __( 'Introduce yourself to clients', 'solo-booking' ) }
					onChange={ value => set( 'bio', value ) }
				/>
			</Grouping>
			<Grouping>
				<GroupTitle icon="globe">{ __( 'Contact & time zone', 'solo-booking' ) }</GroupTitle>
				<FieldPair>
					<TextField
						id={ fieldId( 'admin_email' ) }
						label={ __( 'Contact email', 'solo-booking' ) }
						hint={ __( 'Booking updates go to this address.', 'solo-booking' ) }
						type="email"
						required
						value={ values.admin_email }
						onChange={ value => set( 'admin_email', value ) }
						onBlur={ () => blur( 'admin_email' ) }
						error={ errors.admin_email }
					/>
					<SelectField
						id={ fieldId( 'business_timezone' ) }
						label={ __( 'Time zone', 'solo-booking' ) }
						hint={ __(
							'If you change it, upcoming bookings keep their actual time and time off keeps its dates.',
							'solo-booking',
						) }
						value={ values.business_timezone }
						options={ zones }
						onChange={ value => set( 'business_timezone', value ) }
					/>
				</FieldPair>
			</Grouping>
		</>
	);
};

export default ProfileSection;
