import { __ } from '@wordpress/i18n';
import FormField from '@/components/molecules/FormField';
import SectionHeading from '@/components/molecules/SectionHeading';
import SaveRow from '@/components/molecules/SaveRow';
import type { SettingsPanelProps } from '../types';

const FALLBACK_TIMEZONES = [
	'America/New_York',
	'America/Chicago',
	'America/Denver',
	'America/Los_Angeles',
	'America/Sao_Paulo',
	'Europe/London',
	'Europe/Paris',
	'Europe/Berlin',
	'Asia/Dubai',
	'Asia/Kolkata',
	'Asia/Singapore',
	'Asia/Tokyo',
	'Australia/Sydney',
	'Pacific/Auckland',
];

const timezoneOptions = (): string[] => {
	try {
		const intl = Intl as typeof Intl & { supportedValuesOf?: ( key: string ) => string[] };
		const zones = intl.supportedValuesOf?.( 'timeZone' );
		return zones && zones.length ? zones : FALLBACK_TIMEZONES;
	} catch {
		return FALLBACK_TIMEZONES;
	}
};

const OFFSET_PATTERN = /^[+-]\d{2}:\d{2}$/;

const timezoneLabel = ( tz: string ): string =>
	OFFSET_PATTERN.test( tz ) ? `UTC${ tz }` : tz.replace( /_/g, ' ' );

const withStoredZone = ( zones: string[], stored: string ): string[] => {
	const listed = zones.filter( tz => tz !== 'UTC' );
	const extra = stored && stored !== 'UTC' && ! listed.includes( stored ) ? [ stored ] : [];
	return [ 'UTC', ...extra, ...listed ];
};

const ProfilePanel = ( { settings, onChange, onSave, isLoading }: SettingsPanelProps ) => {
	const name = settings.name ?? '';
	const businessName = settings.business_name ?? '';
	const email = settings.admin_email ?? '';
	const timezone = settings.business_timezone ?? '';
	const bio = settings.bio ?? '';
	const zones = withStoredZone( timezoneOptions(), timezone );

	return (
		<div style={ { display: 'flex', flexDirection: 'column', gap: 22 } }>
			<SectionHeading title={ __( 'Your Profile', 'solo-booking' ) } />
			<p className="text-body text-muted">
				{ __( 'How clients see you on the booking page', 'solo-booking' ) }
			</p>

			<div className="sb-grid-2">
				<FormField label={ __( 'Full Name', 'solo-booking' ) }>
					<input
						className="sb-input"
						value={ name }
						onChange={ e => onChange( 'name', e.target.value ) }
						placeholder={ __( 'e.g. Alex Morgan', 'solo-booking' ) }
					/>
				</FormField>
				<FormField label={ __( 'Business Name', 'solo-booking' ) }>
					<input
						className="sb-input"
						value={ businessName }
						onChange={ e => onChange( 'business_name', e.target.value ) }
						placeholder={ __( 'e.g. Morgan Consulting', 'solo-booking' ) }
					/>
				</FormField>
				<FormField label={ __( 'Email', 'solo-booking' ) }>
					<input
						className="sb-input"
						type="email"
						value={ email }
						onChange={ e => onChange( 'admin_email', e.target.value ) }
						placeholder={ __( 'you@example.com', 'solo-booking' ) }
					/>
				</FormField>
				<FormField label={ __( 'Time Zone', 'solo-booking' ) }>
					<select
						className="sb-input"
						value={ timezone }
						onChange={ e => onChange( 'business_timezone', e.target.value ) }
					>
						<option value="">{ __( 'Select timezone…', 'solo-booking' ) }</option>
						{ zones.map( tz => (
							<option key={ tz } value={ tz }>
								{ timezoneLabel( tz ) }
							</option>
						) ) }
					</select>
				</FormField>
			</div>

			<FormField label={ __( 'Bio (shown on booking page)', 'solo-booking' ) }>
				<textarea
					className="sb-input"
					value={ bio }
					onChange={ e => onChange( 'bio', e.target.value ) }
					placeholder={ __( 'A short description for your clients…', 'solo-booking' ) }
					style={ { height: 90 } }
				/>
			</FormField>

			<SaveRow onSave={ onSave } isLoading={ isLoading } />
		</div>
	);
};

export default ProfilePanel;
