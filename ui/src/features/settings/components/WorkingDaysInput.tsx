import { __ } from '@wordpress/i18n';
import { PlusIcon, TrashIcon } from '@radix-ui/react-icons';
import Switch from '@/components/atoms/Switch';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select';
import { formatTime } from '@/lib/format';
import { compareTimeString, generateTimeSlots } from '@/lib/utils';
import { orderedDayKeys } from '@/lib/week';

interface TimeRange {
	start: string;
	end: string;
}

type Availability = Record< string, TimeRange[] >;

interface WorkingDaysInputProps {
	value?: string;
	onChange: ( value: string ) => void;
	minuteInterval?: number;
}

const END_OF_DAY = '23:59:59';

const getDayLabels = (): Record< string, string > => ( {
	saturday: __( 'Saturday', 'solo-booking' ),
	sunday: __( 'Sunday', 'solo-booking' ),
	monday: __( 'Monday', 'solo-booking' ),
	tuesday: __( 'Tuesday', 'solo-booking' ),
	wednesday: __( 'Wednesday', 'solo-booking' ),
	thursday: __( 'Thursday', 'solo-booking' ),
	friday: __( 'Friday', 'solo-booking' ),
} );

// Fresh objects every time: day rows must never share slot references.
const freshSlots = (): TimeRange[] => [ { start: '09:00:00', end: '21:00:00' } ];

const defaultAvailability = (): Availability =>
	Object.fromEntries( orderedDayKeys().map( day => [ day, freshSlots() ] ) );

const parseAvailability = ( value?: string ): Availability => {
	try {
		const parsed: unknown = JSON.parse( value ?? '' );
		return parsed && typeof parsed === 'object'
			? ( parsed as Availability )
			: defaultAvailability();
	} catch {
		return defaultAvailability();
	}
};

const WorkingDaysInput = ( { value, onChange, minuteInterval = 30 }: WorkingDaysInputProps ) => {
	const availability = parseAvailability( value );
	const labels = getDayLabels();
	const timeSlots = generateTimeSlots( '00:00:00', END_OF_DAY, minuteInterval );

	const update = ( next: Availability ) => onChange( JSON.stringify( next ) );

	const setDay = ( day: string, slots: TimeRange[] ) =>
		update( { ...availability, [ day ]: slots } );

	const editSlot = ( day: string, index: number, field: keyof TimeRange, time: string ) =>
		setDay(
			day,
			availability[ day ].map( ( slot, i ) =>
				i === index ? { ...slot, [ field ]: time } : slot,
			),
		);

	return (
		<div className="space-y-3">
			{ orderedDayKeys().map( day => {
				const slots = availability[ day ] ?? [];
				return (
					<div className="flex flex-col gap-2 md:flex-row md:gap-5" key={ day }>
						<div className="flex min-h-10 shrink-0 items-center gap-2 font-medium text-gray-800 md:mt-0 md:w-32">
							<Switch
								labelHidden
								checked={ slots.length > 0 }
								label={ labels[ day ] }
								onCheckedChange={ on => setDay( day, on ? freshSlots() : [] ) }
							/>
							{ labels[ day ] }
						</div>

						<div className="min-w-0 flex-1 space-y-2">
							{ slots.map( ( slot, i ) => (
								<div className="flex items-center gap-2 md:gap-4 md:px-4" key={ i }>
									<Select
										value={ slot.start }
										onValueChange={ time => editSlot( day, i, 'start', time ) }
									>
										<SelectTrigger
											className="h-10 min-w-0 flex-1 md:h-9 md:w-[110px] md:flex-none"
											aria-label={ __( 'Start', 'solo-booking' ) }
										>
											<SelectValue placeholder={ __( 'Start', 'solo-booking' ) } />
										</SelectTrigger>
										<SelectContent>
											{ timeSlots.map( time => (
												<SelectItem key={ time } value={ time }>
													{ formatTime( time ) }
												</SelectItem>
											) ) }
										</SelectContent>
									</Select>
									<div>-</div>
									<Select
										value={
											compareTimeString( slot.end, slot.start ).greater() ? slot.end : undefined
										}
										onValueChange={ time => editSlot( day, i, 'end', time ) }
									>
										<SelectTrigger
											className="h-10 min-w-0 flex-1 md:h-9 md:w-[110px] md:flex-none"
											aria-label={ __( 'End', 'solo-booking' ) }
										>
											<SelectValue placeholder={ __( 'End', 'solo-booking' ) } />
										</SelectTrigger>
										<SelectContent>
											{ timeSlots
												.filter( time => compareTimeString( time, slot.start ).greater() )
												.map( time => (
													<SelectItem key={ time } value={ time }>
														{ formatTime( time ) }
													</SelectItem>
												) ) }
											<SelectItem value={ END_OF_DAY }>{ formatTime( END_OF_DAY ) }</SelectItem>
										</SelectContent>
									</Select>
									{ i === 0 ? (
										<button
											type="button"
											aria-label={ __( 'Add hours', 'solo-booking' ) }
											className="flex items-center justify-center text-black size-10 shrink-0 md:size-9 rounded hover:bg-slate-100 transition-all"
											onClick={ () => setDay( day, [ ...slots, ...freshSlots() ] ) }
										>
											<PlusIcon />
										</button>
									) : (
										<button
											type="button"
											aria-label={ __( 'Remove hours', 'solo-booking' ) }
											className="flex items-center justify-center text-black size-10 shrink-0 md:size-9 rounded hover:bg-red-200 transition-all"
											onClick={ () =>
												setDay(
													day,
													slots.filter( ( _, index ) => index !== i ),
												)
											}
										>
											<TrashIcon />
										</button>
									) }
								</div>
							) ) }
						</div>
					</div>
				);
			} ) }
		</div>
	);
};

export default WorkingDaysInput;
