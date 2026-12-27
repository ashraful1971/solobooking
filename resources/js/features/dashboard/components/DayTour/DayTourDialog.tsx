import { useEffect, useRef } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import Button from '@/components/atoms/Button';
import Glints from '@/components/atoms/Glints';
import Icon from '@/components/atoms/Icon';
import IconButton from '@/components/atoms/IconButton';
import { overlayClasses } from '@/components/organisms/Dialog';
import { formatDate, formatDuration, formatTime } from '@/lib/format';
import { portalContainer } from '@/lib/portal';
import { useReducedMotion } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type { DashboardBooking } from '../../types';
import { move, slide } from '../../lib/animate';
import { buildStops, stopPosition } from '../../lib/tour';
import { noonOf } from '../../lib/time';
import { clockString } from '@/lib/clock';
import { useTourPlayer } from '../../hooks/useTourPlayer';
import type { BookingPrefill } from '../../seams';

interface DayTourDialogProps {
	open: boolean;
	onOpenChange: ( open: boolean ) => void;
	date: string;
	summary: string;
	bookings: DashboardBooking[];
	onView: ( booking: DashboardBooking ) => void;
	onNew: ( prefill: BookingPrefill ) => void;
}

const playLabel = ( playing: boolean, replay: boolean ): string => {
	if ( playing ) {
		return __( 'Pause', 'solo-booking' );
	}
	return replay ? __( 'Replay', 'solo-booking' ) : __( 'Play', 'solo-booking' );
};

const playIcon = ( playing: boolean, replay: boolean ): 'pause' | 'retry' | 'play' => {
	if ( playing ) {
		return 'pause';
	}
	return replay ? 'retry' : 'play';
};

const openLabel = ( minutes: number ): string =>
	sprintf(
		/* translators: %s: length of free time, e.g. "1h 30m" */
		__( '%s open', 'solo-booking' ),
		formatDuration( minutes ),
	);

const range = ( start: number, end: number ) =>
	`${ formatTime( clockString( start ) ) } – ${ formatTime( clockString( end ) ) }`;

// Reference: design-concepts/coast-v8/motion.css (#tour); motion.js (the day tour).
const DayTourDialog = ( {
	open,
	onOpenChange,
	date,
	summary,
	bookings,
	onView,
	onNew,
}: DayTourDialogProps ) => {
	const reduced = useReducedMotion();
	const stops = buildStops( bookings );
	const { current, last, playing, goTo, toggle, pause } = useTourPlayer(
		stops.length,
		open,
		reduced,
	);
	const story = useRef< HTMLDivElement >( null );
	const previous = useRef( 0 );
	const markers = useRef< Array< HTMLButtonElement | null > >( [] );
	const stop = stops[ current ];

	useEffect( () => {
		if ( current !== previous.current ) {
			move( story.current, slide( ( current > previous.current ? 1 : -1 ) * 12 ), 270, 0, reduced );
			previous.current = current;
		}
	}, [ current, reduced ] );

	if ( ! stop ) {
		return null;
	}

	const percent = stopPosition( current, last );
	const replay = current === last && ! playing;
	const toggleLabel = playLabel( playing, replay );
	const toggleIcon = playIcon( playing, replay );

	const onKeyDown = ( event: React.KeyboardEvent ) => {
		const next = {
			ArrowLeft: current - 1,
			ArrowRight: current + 1,
			Home: 0,
			End: last,
		}[ event.key ];
		if ( next === undefined ) {
			return;
		}
		event.preventDefault();
		if ( next < 0 || next > last ) {
			return;
		}
		goTo( next );
		if ( ( event.target as HTMLElement ).closest( '.sb-tour-stop' ) ) {
			markers.current[ next ]?.focus( { preventScroll: true } );
		}
	};

	return (
		<DialogPrimitive.Root open={ open } onOpenChange={ onOpenChange }>
			<DialogPrimitive.Portal container={ portalContainer() }>
				<DialogPrimitive.Overlay
					className={ cn(
						overlayClasses,
						'bg-[var(--sb-color-tour-backdrop)] backdrop-blur-[5px]',
					) }
				/>
				<DialogPrimitive.Content
					role="dialog"
					aria-describedby={ undefined }
					onKeyDown={ onKeyDown }
					onCloseAutoFocus={ event => {
						const trigger = document.querySelector< HTMLElement >( '[data-tour-trigger]' );
						if ( trigger ) {
							event.preventDefault();
							trigger.focus();
						}
					} }
					onOpenAutoFocus={ event => {
						if ( reduced ) {
							return;
						}
						event.preventDefault();
						( event.currentTarget as HTMLElement )
							.querySelector< HTMLElement >( '[data-tour-play]' )
							?.focus();
					} }
					className={ cn(
						'fixed start-1/2 top-1/2 z-[var(--sb-z-overlay)] max-h-[94vh] w-[min(884px,89vw)] -translate-x-1/2 -translate-y-1/2 overflow-auto rounded-[23px] border border-line-overlay bg-surface text-ink shadow-dialog animate-[sb-dialog-in_var(--sb-duration-medium)_var(--sb-ease-emphasis)] focus:outline-none rtl:translate-x-1/2',
						playing && 'sb-tour-playing',
					) }
				>
					<div className="flex items-center gap-[15px] py-[17px] ps-8 pe-[25px] max-wp:py-3 max-wp:ps-5 max-wp:pe-4">
						<DialogPrimitive.Title className="max-wp:text-base text-subtitle font-[630] tracking-[-0.028em]">
							{ formatDate( noonOf( date ), { weekday: 'long', month: 'long', day: 'numeric' } ) }
						</DialogPrimitive.Title>
						<span className="border-s border-line-heading ps-4 text-ui text-ink-soft max-wp:hidden">
							{ summary }
						</span>
						<DialogPrimitive.Close asChild>
							<IconButton
								icon="x"
								label={ __( 'Close day preview', 'solo-booking' ) }
								variant="ghost"
								size="sm"
								tooltip={ false }
								className="ms-auto rounded-full bg-surface-highlight"
							/>
						</DialogPrimitive.Close>
					</div>

					<div
						className="sb-tour-scene flex min-h-[274px] flex-col items-start justify-center px-[42px] py-[30px] max-tablet:px-5"
						// eslint-disable-next-line react/forbid-dom-props -- dynamic warmth
						style={ { '--warmth': String( ( percent / 100 ) ** 2 * 0.48 ) } as React.CSSProperties }
					>
						<Glints shining={ ! reduced } />
						<div ref={ story } aria-live="polite" aria-atomic="true">
							<div className="flex items-center gap-2 text-base font-[580] text-[var(--sb-color-tour-time)]">
								<Icon name="clock" size={ 16 } />
								{ range( stop.start, stop.end ) }
							</div>
							<h3 className="mt-[13px] mb-[5px] font-editorial text-[37px] leading-[1.26] font-[500] tracking-[-0.047em] text-[var(--sb-color-tour-title)] max-tablet:text-[32px] max-wp:text-[28px]">
								{ stop.booking ? stop.booking.name : openLabel( stop.end - stop.start ) }
							</h3>
							<p className="m-0 text-copy leading-[1.45] font-[440] text-[var(--sb-color-tour-copy)]">
								{ stop.booking?.service ?? __( 'Time available for a booking', 'solo-booking' ) }
							</p>
						</div>
						<Button
							className="mt-[25px] border-hero-button-border bg-hero-button text-[#23392e] enabled:hover:-translate-y-px enabled:hover:bg-hero-button"
							icon={ stop.booking ? undefined : 'plus' }
							trailingIcon={ stop.booking ? 'arrowRight' : undefined }
							onClick={ () => {
								pause();
								if ( stop.booking ) {
									onView( stop.booking );
								} else {
									onNew( { date, start_time: clockString( stop.start ) } );
								}
							} }
						>
							{ stop.booking
								? __( 'View booking', 'solo-booking' )
								: __( 'New booking', 'solo-booking' ) }
						</Button>
					</div>

					<div className="bg-[linear-gradient(#fcfcf9,#fff_85%)] px-[66px] pt-2 pb-0.5 max-tablet:px-10 max-wp:px-6">
						<div
							role="group"
							aria-label={ __( 'Jump to a time', 'solo-booking' ) }
							className="sb-tour-course"
						>
							<svg
								viewBox="0 0 720 34"
								preserveAspectRatio="none"
								aria-hidden="true"
								className="sb-tour-sea"
							>
								<path
									id="sb-tour-trail"
									pathLength="100"
									d="M0 19 Q30 15 60 19 T120 19 T180 19 T240 19 T300 19 T360 19 T420 19 T480 19 T540 19 T600 19 T660 19 T720 19"
								/>
								<use
									href="#sb-tour-trail"
									className="sb-tour-traveled"
									// eslint-disable-next-line react/forbid-dom-props -- dynamic progress
									style={ { strokeDashoffset: 100 - percent } }
								/>
							</svg>
							<div
								aria-hidden="true"
								className="sb-tour-vessel"
								// eslint-disable-next-line react/forbid-dom-props -- dynamic position
								style={ { left: `${ percent }%` } }
							>
								<svg viewBox="0 0 46 43" width="46" height="43" fill="none">
									<path d="M5 32 Q23 34 42 30L35 38H12Z" fill="#1c524a" />
									<path d="M22 3V33" stroke="#334b41" strokeWidth="1.55" strokeLinecap="round" />
									<path d="M19 8C16 15 11 22 4 28L19 29Z" fill="#f3b366" />
									<path d="M25 6Q38 19 39 27L25 29Z" fill="#e66843" />
									<path d="M25 6Q32 18 31 28L25 29Z" fill="#f68a5d" />
									<path
										d="M2 40q4-2 8 0t8 0t8 0t8 0t8 0"
										stroke="#68aa9c"
										strokeWidth="1.75"
										strokeLinecap="round"
									/>
								</svg>
							</div>
							{ stops.map( ( item, index ) => (
								<button
									key={ item.start }
									ref={ node => {
										markers.current[ index ] = node;
									} }
									type="button"
									aria-pressed={ index === current }
									aria-label={ `${ formatTime( clockString( item.start ) ) }, ${
										item.booking ? item.booking.name : openLabel( item.end - item.start )
									}` }
									onClick={ () => goTo( index ) }
									className={ cn(
										'sb-tour-stop',
										item.booking ? 'is-visit' : 'is-break',
										index < current && 'is-past',
									) }
									// eslint-disable-next-line react/forbid-dom-props -- dynamic position
									style={ { left: `${ stopPosition( index, last ) }%` } }
								>
									<span className="sb-tour-pin" />
									<span className="sb-tour-label">
										{ item.booking
											? formatTime( clockString( item.start ) )
											: openLabel( item.end - item.start ) }
									</span>
								</button>
							) ) }
						</div>
					</div>

					<div className="mx-[30px] grid grid-cols-[1fr_auto_1fr] items-center border-t border-[var(--sb-color-tour-line)] pt-4 pb-[19px] text-sm tabular-nums text-[var(--sb-color-tour-muted)]">
						<span>
							{ sprintf(
								/* translators: 1: current stop, 2: number of stops */
								__( '%1$d of %2$d', 'solo-booking' ),
								current + 1,
								stops.length,
							) }
						</span>
						<div className="flex items-center gap-[10px]">
							<IconButton
								icon="chevronLeft"
								label={ __( 'Previous stop', 'solo-booking' ) }
								size="sm"
								tooltip={ false }
								className="rounded-full"
								disabled={ current === 0 }
								onClick={ () => goTo( current - 1 ) }
							/>
							{ ! reduced && (
								<Button
									data-tour-play=""
									variant="primary"
									size="sm"
									className="w-[107px] rounded-[20px]"
									icon={ toggleIcon }
									aria-label={ `${ toggleLabel } ${ __( 'day preview', 'solo-booking' ) }` }
									onClick={ toggle }
								>
									{ toggleLabel }
								</Button>
							) }
							<IconButton
								icon="chevronRight"
								label={ __( 'Next stop', 'solo-booking' ) }
								size="sm"
								tooltip={ false }
								className="rounded-full"
								disabled={ current === last }
								onClick={ () => goTo( current + 1 ) }
							/>
						</div>
						<span className="flex items-center gap-[5px] justify-self-end text-xs max-wp:hidden">
							<kbd className="rounded-badge border border-line-strong px-[5px] shadow-key">←</kbd>
							<kbd className="rounded-badge border border-line-strong px-[5px] shadow-key">→</kbd>
							{ __( 'Navigate', 'solo-booking' ) }
						</span>
					</div>
				</DialogPrimitive.Content>
			</DialogPrimitive.Portal>
		</DialogPrimitive.Root>
	);
};

export default DayTourDialog;
