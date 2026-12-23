import { __ } from '@wordpress/i18n';
import type { DetailsFields, FieldErrors, FieldKey } from '../types';

export const FIELD_ORDER: FieldKey[] = [ 'name', 'email', 'phone' ];

export const isEmail = ( value: string ) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test( value.trim() );

export function validateDetails( fields: DetailsFields ): FieldErrors {
	const errors: FieldErrors = {};
	if ( ! fields.name.trim() ) {
		errors.name = __( 'Enter your name.', 'solo-booking' );
	}
	if ( ! fields.email.trim() ) {
		errors.email = __( 'Enter your email.', 'solo-booking' );
	} else if ( ! isEmail( fields.email ) ) {
		errors.email = __( 'Enter a valid email.', 'solo-booking' );
	}
	if ( ! fields.phone.trim() ) {
		errors.phone = __( 'Enter your phone number.', 'solo-booking' );
	}
	return errors;
}

export function firstInvalid( errors: FieldErrors ): FieldKey | undefined {
	return FIELD_ORDER.find( key => errors[ key ] );
}
