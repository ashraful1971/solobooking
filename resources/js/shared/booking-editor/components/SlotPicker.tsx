import { useEffect, useLayoutEffect, useRef, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import Icon from '@/components/atoms/Icon';
import { Input } from '@/components/atoms/Input';
import Skeleton from '@/components/atoms/Skeleton';
import FormField from '@/components/molecules/FormField';
import Notice from '@/components/molecules/Notice';
import { formatTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useNextAvailableDate, useSlots } from '../api';
import { monthOf, visibleChips, type SlotConflict } from '../lib/slots';

export interface SlotPickerProps {
	bookingTypeId: number;
	date: string;
	time: string | null;
	minDate: string;
	/** "60 min · $120" beside the "Available times" caption. */
	rate?: string;
	excludeBookingId?: number;
	/** The edited booking's own start ("HH:MM"), offered even when the server no longer lists it. */
	currentStart?: string;
	conflict: SlotConflict | null;
	onDateChange: ( date: string ) => void;
	onTimeChange: ( time: string | null ) => void;
}

const CHIP =
	'h-[34px] min-w-0 rounded-control border border-line-strong bg-surface px-1 text-small font-[550] text-ink shadow-control transition-colors duration-[140ms] enabled:hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-on-primary';

// Reference: design-concepts/coast-v8/booking-editor.js (updateSlots, #times, #next-open, #slot-issue).
const SlotPicker = ( {
	bookingTypeId,
	date,
	time,
	minDate,
	rate,
	excludeBookingId,
	currentStart,
	conflict,
	onDateChange,
	onTimeChange,
}: SlotPickerProps ) => {
	const slots = useSlots( bookingTypeId, date ? monthOf( date ) : '', excludeBookingId );
	const next = useNextAvailableDate();
	const [ windowEnded, setWindowEnded ] = useState( false );
	const grid = useRef< HTMLDivElement >( null );
	const loading = slots.isPending || ( slots.isPlaceholderData && slots.isFetching );
	const chips = visibleChips(
		slots.data?.[ date ] ?? [],
		date,
		bookingTypeId,
		currentStart ? { date, time: currentStart, bookingTypeId } : null,
		conflict,
	);
	const settled = ! loading && ! slots.isError && Boolean( date );
	const timeOffered = time !== null && chips.includes( time );

	// A preselected time (prefill or a just-taken slot) that is not offered is dropped.
	useEffect( () => {
		if ( settled && time !== null && ! timeOffered ) {
			onTimeChange( null );
		}
	}, [ settled, time, timeOffered ] ); // eslint-disable-line react-hooks/exhaustive-deps

	useEffect( () => setWindowEnded( false ), [ date, bookingTypeId ] );

	// Keep the chosen time in view inside the scrolling grid.
	useLayoutEffect( () => {
		const chosen = grid.current?.querySelector< HTMLElement >( '[aria-pressed="true"]' );
		if ( grid.current && chosen ) {
			grid.current.scrollTop = chosen.offsetTop - grid.current.offsetTop - 40;
		}
	}, [ settled, bookingTypeId, date ] );

	// After a conflict the owner continues from the first remaining time.
	useEffect( () => {
		if ( conflict && settled && ! slots.isFetching ) {
			grid.current?.querySelector< HTMLElement >( 'button' )?.focus( { preventScroll: true } );
		}
	}, [ conflict, settled, slots.isFetching ] );

	const findNext = () =>
		next.mutate(
			{ bookingTypeId, after: date || minDate, excludeId: excludeBookingId },
			{
				onSuccess: found => {
					if ( found ) {
						onDateChange( found );
					} else {
						setWindowEnded( true );
					}
				},
			},
		);

	const body = () => {
		if ( loading ) {
			return (
				<div
					className="contents"
					role="status"
					aria-label={ __( 'Loading times', 'solo-booking' ) }
				>
					{ [ 0, 1, 2, 3 ].map( item => (
						<Skeleton key={ item } height={ 34 } radius={ 9 } />
					) ) }
				</div>
			);
		}
		if ( slots.isError ) {
			return (
				<Notice
					tone="danger"
					live="assertive"
					className="col-span-full"
					action={
						<Button size="xs" icon="retry" onClick={ () => void slots.refetch() }>
							{ __( 'Try again', 'solo-booking' ) }
						</Button>
					}
				>
					{ __( "Couldn't load available times.", 'solo-booking' ) }
				</Notice>
			);
		}
		if ( chips.length === 0 ) {
			return (
				<div className="col-span-full grid justify-items-start gap-1 text-small text-quiet">
					<span role="status">
						{ windowEnded
							? __( 'No available days left in the booking window.', 'solo-booking' )
							: __( 'No open times on this date.', 'solo-booking' ) }
					</span>
					{ ! windowEnded && (
						<Button
							variant="plain"
							trailingIcon="arrowRight"
							loading={ next.isPending }
							onClick={ findNext }
						>
							{ __( 'Next available day', 'solo-booking' ) }
						</Button>
					) }
				</div>
			);
		}
		return chips.map( chip => (
			<button
				key={ chip }
				type="button"
				aria-pressed={ chip === time }
				onClick={ () => onTimeChange( chip ) }
				className={ CHIP }
			>
				{ formatTime( chip ) }
			</button>
		) );
	};

	return (
		<>
			<FormField label={ __( 'Date', 'solo-booking' ) }>
				<Input
					type="date"
					required
					value={ date }
					min={ minDate }
					onChange={ event => onDateChange( event.target.value ) }
				/>
			</FormField>
			<section aria-labelledby="sb-times-caption" className="col-span-full">
				<div className="flex items-baseline justify-between gap-3">
					<b id="sb-times-caption" className="text-[13px] font-[600]">
						{ __( 'Available times', 'solo-booking' ) }
					</b>
					{ rate && <span className="text-small text-quiet">{ rate }</span> }
				</div>
				{ conflict && (
					<Notice tone="warning" live="assertive" className="mt-[10px] px-[15px] py-[10px]">
						<span className="flex items-center gap-[10px]">
							<Icon name="alert" size={ 16 } className="flex-none" />
							{ sprintf(
								/* translators: %s: a time that was just booked, e.g. 11:45 AM */
								__(
									'%s is no longer available. Choose another time. Your details are still here.',
									'solo-booking',
								),
								formatTime( conflict.time ),
							) }
						</span>
					</Notice>
				) }
				<div
					ref={ grid }
					className={ cn(
						'mt-[10px] grid max-h-[122px] grid-cols-4 gap-[6px] overflow-y-auto p-1 max-[760px]:grid-cols-3',
					) }
				>
					{ body() }
				</div>
			</section>
		</>
	);
};

export default SlotPicker;
