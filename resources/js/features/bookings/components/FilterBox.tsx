import { __ } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import { Input, Select } from '@/components/atoms/Input';
import FormField from '@/components/molecules/FormField';
import type { BookingType } from '@/types/api';

export const statusOptions = (): Record< string, string > => ( {
	approved: __( 'Confirmed', 'solo-booking' ),
	pending: __( 'Pending', 'solo-booking' ),
	cancelled: __( 'Cancelled', 'solo-booking' ),
	rejected: __( 'Rejected', 'solo-booking' ),
	expired: __( 'Expired', 'solo-booking' ),
} );

interface FilterBoxProps {
	services: BookingType[];
	serviceId: number | null;
	status: string;
	date: string | null;
	onService: ( id: number | null ) => void;
	onStatus: ( status: string ) => void;
	onDate: ( date: string | null ) => void;
	onReset: () => void;
}

// Reference: design-concepts/coast-v8/bookings.html (#filter-box).
const FilterBox = ( {
	services,
	serviceId,
	status,
	date,
	onService,
	onStatus,
	onDate,
	onReset,
}: FilterBoxProps ) => (
	<div id="sb-filter-box" className="sb-bk-filter-box">
		<FormField label={ __( 'Service', 'solo-booking' ) }>
			<Select
				value={ serviceId ?? '' }
				onChange={ event => onService( event.target.value ? Number( event.target.value ) : null ) }
				className="min-w-0 text-[13px]"
			>
				<option value="">{ __( 'All services', 'solo-booking' ) }</option>
				{ services.map( service => (
					<option key={ service.id } value={ service.id }>
						{ service.name }
					</option>
				) ) }
			</Select>
		</FormField>
		<FormField label={ __( 'Status', 'solo-booking' ) }>
			<Select
				value={ status }
				onChange={ event => onStatus( event.target.value ) }
				className="min-w-0 text-[13px]"
			>
				<option value="">{ __( 'All statuses', 'solo-booking' ) }</option>
				{ Object.entries( statusOptions() ).map( ( [ value, label ] ) => (
					<option key={ value } value={ value }>
						{ label }
					</option>
				) ) }
			</Select>
		</FormField>
		<FormField label={ __( 'Date', 'solo-booking' ) }>
			<Input
				type="date"
				value={ date ?? '' }
				onChange={ event => onDate( event.target.value || null ) }
				className="min-w-0 text-[13px]"
			/>
		</FormField>
		<Button variant="plain" onClick={ onReset } className="mb-[5px]">
			{ __( 'Reset', 'solo-booking' ) }
		</Button>
	</div>
);

export default FilterBox;
