import { __ } from '@wordpress/i18n';
import { useLocale } from '../locale';
import { cityName, offsetLabel, zoneOptions } from '../../flow/zones';
import Icon from '../atoms/Icon';

interface Props {
	zone: string;
	businessTz: string;
	browserTz: string;
	at: number;
	onChange: ( zone: string ) => void;
}

export default function ZonePicker( { zone, businessTz, browserTz, at, onChange }: Props ) {
	const locale = useLocale();
	const options = zoneOptions( businessTz, browserTz );
	const offset = offsetLabel( zone, at, locale );
	return (
		<div className="zone">
			<Icon name="globe" />
			{ cityName( zone ) }
			{ offset && ! cityName( zone ).startsWith( 'UTC' ) ? ` (${ offset })` : '' }
			<Icon name="down" />
			<select
				aria-label={ __( 'Display time zone', 'solo-booking' ) }
				value={ zone }
				onChange={ event => onChange( event.target.value ) }
			>
				{ options.map( option => (
					<option key={ option.value } value={ option.value }>
						{ option.label }
					</option>
				) ) }
			</select>
		</div>
	);
}
