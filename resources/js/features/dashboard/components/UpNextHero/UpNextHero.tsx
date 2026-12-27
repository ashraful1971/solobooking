import { useEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import Button from '@/components/atoms/Button';
import Glints from '@/components/atoms/Glints';
import Icon from '@/components/atoms/Icon';
import Panel from '@/components/atoms/Panel';
import { formatTime } from '@/lib/format';
import { useReducedMotion } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type { DashboardBooking } from '../../types';
import { heroCountdown, heroLabel, type Hero } from '../../lib/hero';

const SHINE_MS = 3700;

// "9:30 – 10:30 AM": the first time drops its AM/PM when both share a period.
const timeSpan = ( booking: DashboardBooking ): string => {
	const start = formatTime( booking.start_local.slice( 11 ) );
	const end = formatTime( booking.end_local.slice( 11 ) );
	const samePeriod =
		booking.start_local.slice( 11, 13 ) < '12' === booking.end_local.slice( 11, 13 ) < '12';
	const trimmed = samePeriod ? start.replace( /\s*[AP]M$/i, '' ) : start;
	return `${ trimmed } – ${ end }`;
};

interface UpNextHeroProps {
	hero: Hero | null;
	canPlay: boolean;
	onView: ( booking: DashboardBooking ) => void;
	onPlay: () => void;
}

// Reference: design-concepts/coast-v8/style.css (.next, .eyebrow, .info, .hero-actions).
const UpNextHero = ( { hero, canPlay, onView, onPlay }: UpNextHeroProps ) => {
	const reduced = useReducedMotion();
	const [ shining, setShining ] = useState( ! reduced );

	useEffect( () => {
		if ( ! shining ) {
			return;
		}
		const timer = window.setTimeout( () => setShining( false ), SHINE_MS );
		return () => window.clearTimeout( timer );
	}, [ shining ] );

	const shine = () => ! reduced && setShining( true );
	const state = hero?.state ?? 'later';

	return (
		<Panel
			tone="warm"
			padded={ false }
			aria-label={ __( 'Next appointment', 'solo-booking' ) }
			onPointerEnter={ shine }
			onFocus={ shine }
			className="sb-coast-art sb-hero relative px-8 py-7 shadow-[0_2px_6px_#68583508] short:py-[21px] max-desktop:px-5 max-laptop:px-4 max-[1100px]:py-4"
		>
			<div aria-live="polite" aria-atomic="true">
				<div
					data-state={ state }
					className="group flex h-5 items-center gap-[9px] text-ui font-[650] text-hero-eyebrow data-[state=active]:text-live"
				>
					<i
						aria-hidden="true"
						className={ cn(
							'ms-1 size-2 rounded-full bg-beacon shadow-[0_0_0_4px_rgb(var(--sb-beacon-halo)/14%)] [--halo:var(--sb-beacon-halo)] group-data-[state=active]:bg-live group-data-[state=active]:[--halo:var(--sb-live-halo)]',
							'group-data-[state=soon]:animate-[sb-pulse_4s_ease-out_infinite] group-data-[state=active]:animate-[sb-pulse_4s_ease-out_infinite]',
							'group-data-[state=imminent]:animate-[sb-pulse_2.5s_ease-out_infinite] group-data-[state=imminent]:[--reach:8px] group-data-[state=imminent]:[--strength:32%]',
						) }
					/>
					<b className="font-[inherit]">
						{ hero ? heroLabel( hero ) : __( 'All caught up', 'solo-booking' ) }
					</b>
					{ hero && (
						<span
							aria-live="off"
							className="-ms-[5px] font-[490] tabular-nums group-data-[state=active]:before:me-[5px] group-data-[state=active]:before:ms-px group-data-[state=active]:before:content-['·']"
						>
							{ heroCountdown( hero ) }
						</span>
					) }
				</div>
				<h2 className="mt-[11px] mb-[9px] max-[1100px]:mb-[6px] font-editorial text-editorial leading-[1.3] font-[500] tracking-[-0.04em] text-hero-title">
					{ hero ? hero.booking.name : __( 'No upcoming sessions', 'solo-booking' ) }
				</h2>
			</div>
			{ hero && (
				<div className="flex items-center gap-2 text-base font-[470] text-hero-meta max-laptop:gap-[6px] max-laptop:text-sm max-laptop:whitespace-nowrap max-[1100px]:grid max-[1100px]:grid-cols-[16px_1fr] max-[1100px]:gap-x-[6px] max-[1100px]:gap-y-px max-[1100px]:leading-[1.4]">
					<Icon name="clock" size={ 16 } />
					<time>{ timeSpan( hero.booking ) }</time>
					{ hero.booking.service && (
						<>
							<span
								aria-hidden="true"
								className="mx-0.5 size-[3px] rounded-full bg-hero-dot max-[1100px]:hidden"
							/>
							<span className="max-[1100px]:col-start-2">{ hero.booking.service }</span>
						</>
					) }
				</div>
			) }
			<div className="relative z-[1] mt-6 flex items-center gap-[9px] short:mt-[18px] max-[1100px]:mt-[10px] max-wp:flex-wrap">
				{ hero && (
					<Button
						size="sm"
						trailingIcon="arrowRight"
						className="border-hero-button-border bg-hero-button text-ui shadow-[0_1px_2px_#633b1a0d] enabled:hover:bg-surface"
						onClick={ () => onView( hero.booking ) }
					>
						{ __( 'View booking', 'solo-booking' ) }
					</Button>
				) }
				{ canPlay && (
					<Button
						size="sm"
						icon="play"
						className="border-transparent bg-transparent px-[10px] font-[560] text-hero-ghost-text shadow-none enabled:hover:border-hero-ghost-border enabled:hover:bg-hero-ghost-hover"
						aria-haspopup="dialog"
						data-tour-trigger
						onClick={ onPlay }
					>
						{ reduced
							? __( 'Preview my day', 'solo-booking' )
							: __( 'Play my day', 'solo-booking' ) }
					</Button>
				) }
			</div>
			<Glints shining={ shining } />
		</Panel>
	);
};

export default UpNextHero;
