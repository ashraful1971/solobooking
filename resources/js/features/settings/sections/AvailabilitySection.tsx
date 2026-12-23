import { __ } from '@wordpress/i18n';
import FilterTabs from '@/components/molecules/FilterTabs';
import { useScheduleExceptions } from '../api';
import DateExceptions from '../components/DateExceptions';
import WeeklyHours from '../components/WeeklyHours';
import { Grouping } from '../components/parts';
import { visibleEntries } from '../lib/exceptions';
import { businessToday } from '../lib/preview';
import { availabilityTab, type AvailabilityTab } from '../lib/routes';
import { fieldId, type SectionProps } from '../types';

let nextTempId = 0;

const AvailabilitySection = ( {
	values,
	set,
	draft,
	dispatch,
	part,
	route,
	go,
	errors,
	weekOrder,
	memory,
}: SectionProps ) => {
	const tab = availabilityTab( part );
	const exceptions = useScheduleExceptions();
	const entries = visibleEntries( exceptions.data ?? [], draft );

	return (
		<Grouping className="sb-settings-workweek">
			<FilterTabs< AvailabilityTab >
				label={ __( 'Availability', 'solo-booking' ) }
				className="sb-settings-tabs"
				value={ tab }
				onChange={ value => route( value === 'time-off' ? 'time-off' : undefined ) }
				items={ [
					{ value: 'weekly', label: __( 'Weekly hours', 'solo-booking' ) },
					{ value: 'time-off', label: __( 'Time off & custom hours', 'solo-booking' ) },
				] }
			/>
			{ tab === 'weekly' && errors.availability && (
				<small role="alert" className="sb-settings-invalid">
					{ errors.availability }
				</small>
			) }
			{ tab === 'weekly' ? (
				<WeeklyHours
					week={ values.availability }
					memory={ memory.hours }
					order={ weekOrder }
					timezone={ values.business_timezone }
					onChange={ week => set( 'availability', week ) }
					onZone={ () => go( 'profile', 'business_timezone' ) }
				/>
			) : (
				<DateExceptions
					entries={ entries }
					today={ businessToday( values.business_timezone ) }
					isPending={ exceptions.isPending }
					error={ exceptions.error }
					onRetry={ () => void exceptions.refetch() }
					errors={ errors }
					onAdd={ entry => {
						nextTempId += 1;
						dispatch( { type: 'stageCreate', entry: { ...entry, tempId: `new-${ nextTempId }` } } );
					} }
					onRemove={ entry => {
						if ( entry.id !== undefined ) {
							dispatch( { type: 'stageDelete', id: entry.id } );
						} else if ( entry.tempId ) {
							dispatch( { type: 'removeCreate', tempId: entry.tempId } );
						}
						document.getElementById( fieldId( 'exceptions' ) )?.focus();
					} }
				/>
			) }
		</Grouping>
	);
};

export default AvailabilitySection;
