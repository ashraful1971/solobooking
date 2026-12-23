import { __ } from '@wordpress/i18n';
import Icon from '@/components/atoms/Icon';
import { previewUrl } from '@/lib/formDesigns';
import { useBookingPageDialogs, useSetup } from '@/shared/setup';
import DesignPicker from '../components/DesignPicker';
import Outcome, { defaultSuccessMessage } from '../components/Outcome';
import {
	ChoiceButtons,
	GroupTitle,
	Grouping,
	LinkRow,
	SelectField,
	TextField,
} from '../components/parts';
import { siteHost } from '../lib/validation';
import type { RedirectMode } from '../lib/draft';
import type { TimezoneMode } from '../lib/values';
import { fieldId, type SectionProps } from '../types';

const BookingFormSection = ( {
	values,
	set,
	dispatch,
	redirectMode,
	memory,
	blur,
	errors,
}: SectionProps ) => {
	const dialogs = useBookingPageDialogs();
	const page = useSetup().data?.booking_page ?? null;
	const host = siteHost( window.soloBooking?.site_url );

	const switchMode = ( mode: RedirectMode ) => {
		if ( mode === redirectMode ) {
			return;
		}
		if ( redirectMode === 'redirect' ) {
			memory.redirectUrl = values.redirect_url;
		}
		dispatch( { type: 'redirectMode', mode } );
		dispatch( { type: 'clearError', key: 'redirect_url' } );
		set( 'redirect_url', mode === 'redirect' ? memory.redirectUrl : '' );
	};

	return (
		<>
			<Grouping>
				<LinkRow
					icon="page"
					title={ __( 'Booking page', 'solo-booking' ) }
					hint={ __( 'Manage the page, copy the link or get the shortcode.', 'solo-booking' ) }
					onClick={ () => dialogs.open( 'manage' ) }
				/>
			</Grouping>
			<Grouping>
				<GroupTitle icon="layers">{ __( 'Form design', 'solo-booking' ) }</GroupTitle>
				<DesignPicker
					value={ values.form_design }
					onChange={ design => set( 'form_design', design ) }
				/>
				{ page ? (
					<a
						className="sb-settings-visitor-link"
						href={ previewUrl( page.url, values.form_design ) }
						target="_blank"
						rel="noopener noreferrer"
					>
						<Icon name="eye" size={ 16 } />
						{ __( 'Try this design in a new tab', 'solo-booking' ) }
						<Icon name="arrowRight" size={ 15 } />
					</a>
				) : (
					<p className="text-body text-muted">
						{ __( 'Publish your booking page to try a design.', 'solo-booking' ) }
					</p>
				) }
			</Grouping>
			<Grouping>
				<GroupTitle icon="form">{ __( 'After booking', 'solo-booking' ) }</GroupTitle>
				<ChoiceButtons< RedirectMode >
					label={ __( 'After booking', 'solo-booking' ) }
					value={ redirectMode }
					onChange={ switchMode }
					options={ [
						{ value: 'message', label: __( 'Show a message', 'solo-booking' ), id: 'use-message' },
						{
							value: 'redirect',
							label: __( 'Redirect to a page', 'solo-booking' ),
							id: 'use-redirect',
						},
					] }
				/>
				{ redirectMode === 'redirect' ? (
					<TextField
						id={ fieldId( 'redirect_url' ) }
						label={ __( 'Redirect URL', 'solo-booking' ) }
						hint={ __(
							'Use a full link to a page on this site. Clients will go there instead of seeing the success message.',
							'solo-booking',
						) }
						type="url"
						required
						placeholder={ `https://${ host }/thank-you/` }
						value={ values.redirect_url }
						onChange={ value => set( 'redirect_url', value ) }
						onBlur={ () => blur( 'redirect_url' ) }
						error={ errors.redirect_url }
					/>
				) : (
					<TextField
						id={ fieldId( 'success_message' ) }
						label={ __( 'Success message', 'solo-booking' ) }
						hint={ __( 'Clients see this message on the booking form.', 'solo-booking' ) }
						multiline
						placeholder={ defaultSuccessMessage() }
						value={ values.success_message }
						onChange={ value => set( 'success_message', value ) }
						error={ errors.success_message }
					/>
				) }
			</Grouping>
			<Grouping>
				<GroupTitle icon="globe">{ __( 'Time zone', 'solo-booking' ) }</GroupTitle>
				<SelectField
					id={ fieldId( 'timezone_mode' ) }
					label={ __( 'Times shown to clients', 'solo-booking' ) }
					hint={ __( 'When the two differ, the other time is shown too.', 'solo-booking' ) }
					value={ values.timezone_mode }
					options={ [
						{ value: 'business', label: __( 'Your business time zone', 'solo-booking' ) },
						{ value: 'customer', label: __( 'The client’s time zone', 'solo-booking' ) },
					] }
					onChange={ value => set( 'timezone_mode', value as TimezoneMode ) }
					error={ errors.timezone_mode }
				/>
			</Grouping>
			<Grouping>
				<GroupTitle icon="eye">{ __( 'Live preview', 'solo-booking' ) }</GroupTitle>
				<Outcome
					mode={ redirectMode }
					redirectUrl={ values.redirect_url }
					message={ values.success_message }
				/>
			</Grouping>
		</>
	);
};

export default BookingFormSection;
